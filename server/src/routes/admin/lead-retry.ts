import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { enqueueCall } from "../../workers/queues";
import { LeadStatus } from "@prisma/client";

/**
 * Admin re-dial route — places a fresh QUALIFICATION attempt on an existing
 * lead without re-ingesting it (which would dedupe-suppress within 30 days).
 *
 * Gating mirrors the call worker's pre-dispatch checks at enqueue time so we
 * never queue a call that the worker will immediately skip:
 *   - lead must be in a callable status (PENDING / NO_ANSWER / CALL_FAILED)
 *   - maxAttempts must not already be exhausted
 *   - client must be TRIAL or ACTIVE
 *   - client must have an AI agent and a caller ID — Omnidim rejects a
 *     dispatch without either, and the worker only discovers that after
 *     flipping the lead to CALLING and spending an attempt
 *   - trial lead cap must not be full (50 leads-with-calls for TRIAL)
 *
 * Attempt number: `lead.callAttempts + 1` — the same counter the call worker
 * increments atomically before each dispatch and gates on, so the route and the
 * worker can never disagree about how many attempts are left.
 *
 * Does NOT create a Call record here — the call worker does that when it picks
 * the job. This route only pushes the job into the call queue (Redis) or the
 * DB pending-jobs table if Redis is unavailable.
 *
 * Re-dial is idempotent: if a matching pending job already exists for this
 * lead+type+attempt, we return it rather than enqueueing a duplicate.
 */

const CALLABLE_STATUSES: LeadStatus[] = ["PENDING", "NO_ANSWER", "CALL_FAILED"];

export default async function adminLeadRetryRoutes(fastify: FastifyInstance) {
  fastify.addHook("preHandler", fastify.authenticateAdmin);

  fastify.post("/admin/leads/:id/re-dial", async (
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) => {
    const leadId = request.params.id;

    const lead = await fastify.prisma.lead.findUnique({
      where: { id: leadId },
      include: {
        client: {
          select: {
            id: true,
            businessName: true,
            planStatus: true,
            plan: true,
            omniAgentId: true,
            omnidimensionAgentId: true,
            omniPhoneNumberId: true,
          },
        },
      },
    });

    if (!lead) {
      return reply.status(404).send({ error: "Lead not found" });
    }

    const client = lead.client;

    // ─── Status gate ────────────────────────────────────────────
    if (!CALLABLE_STATUSES.includes(lead.status as LeadStatus)) {
      return reply.status(409).send({
        error: `Lead status '${lead.status}' is not callable. Re-dial only works for PENDING / NO_ANSWER / CALL_FAILED.`,
        currentStatus: lead.status,
      });
    }

    // ─── Max attempts gate ──────────────────────────────────────
    // `callAttempts` is the source of truth: the call worker increments it
    // atomically on every dispatch and refuses to dial once it reaches
    // maxAttempts. Counting Call rows instead would drift (a call can be
    // created and then fail dispatch, and non-QUALIFICATION rows exist).
    const newAttempt = lead.callAttempts + 1;
    if (lead.callAttempts >= lead.maxAttempts) {
      return reply.status(409).send({
        error: `Max attempts (${lead.maxAttempts}) already reached. This lead cannot be re-dialed.`,
        callAttempts: lead.callAttempts,
        maxAttempts: lead.maxAttempts,
      });
    }

    // ─── Account status gate ────────────────────────────────────
    if (client.planStatus !== "TRIAL" && client.planStatus !== "ACTIVE") {
      return reply.status(403).send({
        error: `Client account is ${client.planStatus} — calls are blocked. Activate the account to re-dial.`,
        planStatus: client.planStatus,
      });
    }

    // ─── Dial configuration gate ────────────────────────────────
    // The call worker needs an agent id and a caller ID to dispatch; Omnidim
    // rejects the request without them. Checking here means a misconfigured
    // sandbox fails immediately with a fixable message instead of queuing a
    // call that will burn an attempt and end as FAILED tomorrow.
    const hasAgent = Boolean(client.omniAgentId || client.omnidimensionAgentId);
    const hasCallerId = Boolean(client.omniPhoneNumberId);
    if (!hasAgent || !hasCallerId) {
      const missing: string[] = [];
      if (!hasAgent) missing.push("AI agent");
      if (!hasCallerId) missing.push("caller ID (phone number)");
      return reply.status(409).send({
        error: `Client ${client.businessName} has no ${missing.join(" or ")} configured — the AI call cannot be placed. Configure it under Dashboard → Voice, then re-dial.`,
        missing,
        clientId: client.id,
      });
    }

    // ─── Trial lead cap gate (only for TRIAL accounts) ──────────
    if (client.planStatus === "TRIAL") {
      const { TRIAL } = await import("../../config/plans");
      const TRIAL_MAX_LEADS = TRIAL.maxLeads;
      const trialLeadsHandled = await fastify.prisma.lead.count({
        where: { clientId: client.id, calls: { some: {} } },
      });
      if (trialLeadsHandled >= TRIAL_MAX_LEADS) {
        return reply.status(403).send({
          error: `Trial lead limit reached (${trialLeadsHandled}/${TRIAL_MAX_LEADS}). Subscribe to a plan to re-dial.`,
          trialLeadsHandled,
          trialMaxLeads: TRIAL_MAX_LEADS,
        });
      }
    }

    // ─── Idempotency check: is there already a pending call job for this attempt? ─
    const existingJobId = `call:${leadId}:QUALIFICATION:${newAttempt}`;
    const existingJob = await fastify.prisma.pendingJob.findFirst({
      where: { jobId: existingJobId, status: "PENDING" },
    });
    if (existingJob) {
      return {
        queued: false,
        reason: "A re-dial job for this attempt is already pending.",
        jobId: existingJobId,
        attempt: newAttempt,
        leadStatus: lead.status,
        leadCallAttempts: lead.callAttempts,
      };
    }

    // ─── Enqueue ────────────────────────────────────────────────
    const withinWindow = await import("../../utils/call-window").then(
      ({ isWithinCallingWindow }) => isWithinCallingWindow()
    );
    const delayMs = withinWindow ? 0 : await import("../../utils/call-window").then(
      ({ nextWindowStart }) => Math.max(0, nextWindowStart().getTime() - Date.now())
    );

    const ok = await enqueueCall(
      {
        leadId: lead.id,
        clientId: client.id,
        callType: "QUALIFICATION",
        attempt: newAttempt,
      },
      delayMs
    );

    if (!ok) {
      // Redis unavailable — the enqueueCall function stores the job in the DB
      // pending-jobs table automatically. Verify it landed there.
      const pjob = await fastify.prisma.pendingJob.findFirst({
        where: { jobId: existingJobId },
        orderBy: { createdAt: "desc" },
      });
      if (pjob) {
        return {
          queued: true,
          via: "db-pending-job",
          reason: "Redis unavailable — job stored in DB for replay when Redis recovers.",
          jobId: existingJobId,
          attempt: newAttempt,
          leadStatus: lead.status,
          leadCallAttempts: lead.callAttempts,
          scheduledAt: pjob.processAt?.toISOString() || null,
        };
      }
      return reply.status(503).send({
        error: "Could not enqueue re-dial: Redis unavailable and DB fallback also failed.",
        attemptedJobId: existingJobId,
        attempt: newAttempt,
      });
    }

    return {
      queued: true,
      via: "redis",
      jobId: existingJobId,
      attempt: newAttempt,
      leadStatus: lead.status,
      leadCallAttempts: lead.callAttempts,
      note: "The call worker will pick this up during the 09:00–21:00 IST window. The lead will transition to CALLING and a new Call record will be created.",
    };
  });
}
