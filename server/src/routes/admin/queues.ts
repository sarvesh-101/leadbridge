/**
 * Admin Queue Monitoring Routes
 *
 * Exposes BullMQ queue depths, job counts, and worker status
 * by reading directly from Redis via the shared connection.
 *
 * Queue *mutations* (retry / flush) go through the BullMQ Queue API rather
 * than editing Redis list keys by hand: BullMQ keeps a job hash alongside each
 * list entry, so a raw LPUSH into `:wait` leaves the failed reason and attempt
 * count behind, and deleting `:completed` orphans one hash per job forever.
 */
import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { Queue } from "bullmq";

const QUEUE_NAMES = [
  "call",
  "notification",
  "followup",
  "reminder",
  "extraction",
  "webhook-retry",
  "email-campaign",
] as const;

type QueueName = (typeof QUEUE_NAMES)[number];

function isKnownQueue(name: string): name is QueueName {
  return (QUEUE_NAMES as readonly string[]).includes(name);
}

/**
 * Run `fn` with a Queue handle bound to the existing shared ioredis client.
 * BullMQ marks a passed-in client as shared, so `close()` releases its own
 * listeners without quitting the connection the rest of the server uses.
 */
async function withQueue<T>(
  fastify: FastifyInstance,
  name: QueueName,
  fn: (queue: Queue) => Promise<T>
): Promise<T | null> {
  const redis = fastify.redis;
  if (!redis) return null;

  const queue = new Queue(name, { connection: redis as any });
  try {
    return await fn(queue);
  } finally {
    await queue.close().catch(() => {});
  }
}

export default async function adminQueueRoutes(fastify: FastifyInstance) {
  fastify.addHook("preHandler", fastify.authenticateAdmin);

  // ─── Queue Statistics ─────────────────────────────────────────
  fastify.get("/admin/queues/stats", async (_request: FastifyRequest) => {
    const redis = fastify.redis;

    if (!redis) {
      return {
        available: false,
        message: "Redis not connected — queue metrics unavailable",
        queues: [],
      };
    }

    const results = await Promise.allSettled(
      QUEUE_NAMES.map(async (name) => {
        const prefix = `bull:${name}`;

        // Key naming convention for BullMQ v5 (see `commandByType` in
        // bullmq/queue-getters): `wait` and `active` are LISTS, while
        // `delayed`, `failed` and `completed` are SORTED SETS. Using `llen` on a
        // zset throws WRONGTYPE, which made this endpoint return an error object
        // for any queue that had ever completed or failed a job.
        //   bull:<name>:wait             — list of waiting jobs
        //   bull:<name>:active           — list of active jobs
        //   bull:<name>:delayed          — sorted set of delayed jobs
        //   bull:<name>:failed           — sorted set of failed job IDs
        //   bull:<name>:completed        — sorted set of completed job IDs
        //   bull:<name>:<jobId>           — hash; carries `failedReason`
        //   bull:<name>:meta             — hash; field `paused` = "1" when paused
        const [waiting, active, delayed, failed, completed, pausedFlag] = await Promise.all([
          redis.llen(`${prefix}:wait`),
          redis.llen(`${prefix}:active`),
          redis.zcard(`${prefix}:delayed`),
          redis.zcard(`${prefix}:failed`),
          redis.zcard(`${prefix}:completed`),
          redis.hget(`${prefix}:meta`, "paused"),
        ]);

        // Get the most recent failed job for error insights. The set holds job
        // IDs, not job JSON — the reason lives on the job hash. Zset scores are
        // timestamps, so the newest entry is the last one, not index 0.
        let latestError: string | null = null;
        if (failed > 0) {
          try {
            const recentFailed = await redis.zrange(`${prefix}:failed`, -1, -1);
            if (recentFailed.length > 0) {
              const reason = await redis.hget(`${prefix}:${recentFailed[0]}`, "failedReason");
              latestError = reason ? reason.slice(0, 200) : null;
            }
          } catch {
            // best-effort
          }
        }

        return {
          name,
          waiting,
          active,
          delayed,
          failed,
          completed,
          paused: pausedFlag === "1",
          total: waiting + active + delayed + failed,
          latestError,
        };
      })
    );

    const queues = results.map((r, i) =>
      r.status === "fulfilled"
        ? r.value
        : { name: QUEUE_NAMES[i], error: r.reason?.message || "Unknown error" }
    );

    const totals = queues.reduce(
      (acc, q) => {
        if ("waiting" in q) {
          acc.waiting += q.waiting as number;
          acc.active += q.active as number;
          acc.delayed += q.delayed as number;
          acc.failed += q.failed as number;
          acc.total += q.total as number;
        }
        return acc;
      },
      { waiting: 0, active: 0, delayed: 0, failed: 0, total: 0 }
    );

    return {
      available: true,
      totalJobs: totals.total,
      activeJobs: totals.active,
      waitingJobs: totals.waiting,
      failedJobs: totals.failed,
      delayedJobs: totals.delayed,
      queues,
    };
  });

  // ─── Queue Action: retry all failed jobs for a queue ──────────
  fastify.post("/admin/queues/:name/retry", async (
    request: FastifyRequest<{ Params: { name: string } }>,
    reply: FastifyReply
  ) => {
    const { name } = request.params;
    if (!isKnownQueue(name)) {
      return reply.status(400).send({ error: `Unknown queue '${name}'` });
    }

    const redis = fastify.redis;
    if (!redis) {
      return reply.status(503).send({ error: "Redis unavailable" });
    }

    const prefix = `bull:${name}`;
    const before = await redis.zcard(`${prefix}:failed`);

    if (before > 0) {
      // BullMQ moves the jobs back to `wait`, clears failedReason and keeps
      // the job hashes consistent — a raw RPUSH onto `:wait` does none of that.
      await withQueue(fastify, name, (queue) =>
        queue.retryJobs({ state: "failed", count: 1000 })
      );
    }

    const after = await redis.zcard(`${prefix}:failed`);
    const retried = Math.max(0, before - after);

    fastify.log.info({ queue: name, retried }, "Retried failed queue jobs");

    return {
      message: `Retried ${retried} jobs in '${name}' queue`,
      retried,
    };
  });

  // ─── Queue Action: flush completed jobs for a queue ──────────
  fastify.post("/admin/queues/:name/flush-completed", async (
    request: FastifyRequest<{ Params: { name: string } }>,
    reply: FastifyReply
  ) => {
    const { name } = request.params;
    if (!isKnownQueue(name)) {
      return reply.status(400).send({ error: `Unknown queue '${name}'` });
    }

    const redis = fastify.redis;
    if (!redis) {
      return reply.status(503).send({ error: "Redis unavailable" });
    }

    const prefix = `bull:${name}`;
    const before = await redis.zcard(`${prefix}:completed`);

    await withQueue(fastify, name, async (queue) => {
      // clean() removes the job hashes too; deleting the zset alone leaks
      // one hash per completed job. Batch until the set stops shrinking.
      for (;;) {
        const removed = await queue.clean(0, 1000, "completed");
        if (removed.length < 1000) break;
      }
    });

    const after = await redis.zcard(`${prefix}:completed`);
    const flushed = Math.max(0, before - after);

    fastify.log.info({ queue: name, flushed }, "Flushed completed queue jobs");

    return {
      message: `Flushed ${flushed} completed jobs from '${name}' queue`,
      flushed,
    };
  });
}
