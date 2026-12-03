import { describe, it, expect, vi, beforeEach } from "vitest";
import Fastify from "fastify";
import type { FastifyInstance } from "fastify";

// Never hit Razorpay or the phone/agent cleanup service from a unit test.
vi.mock("../services/razorpay.service", () => ({
  createSubscription: vi.fn(),
  getPlanIds: vi.fn(),
  cancelSubscription: vi.fn(),
  refundPayment: vi.fn(),
  verifyWebhookSignature: vi.fn(),
  getInvoice: vi.fn(),
}));
vi.mock("../services/account-cleanup.service", () => ({
  cleanupBrokerResources: vi.fn().mockResolvedValue(undefined),
}));

import adminClientRoutes from "../routes/admin/clients";
import adminAnalyticsRoutes from "../routes/admin/analytics";
import adminPaymentRoutes from "../routes/admin/payments";
import adminQueueRoutes from "../routes/admin/queues";
import { cancelSubscription } from "../services/razorpay.service";
import { cleanupBrokerResources } from "../services/account-cleanup.service";

const mockCancelSubscription = cancelSubscription as ReturnType<typeof vi.fn>;
const mockCleanup = cleanupBrokerResources as ReturnType<typeof vi.fn>;

type Captured = { handler: (request: any, reply: any) => Promise<unknown>; options: any };

/**
 * Register an admin route module on a bare Fastify instance and capture the
 * handlers it installs, keyed by "METHOD /path". The real auth plugin is not
 * registered; authenticateAdmin is stubbed because every admin module only
 * adds it as a preHandler hook.
 */
async function buildApp(
  routes: (fastify: FastifyInstance) => Promise<unknown> | unknown,
  prisma: any,
  extras: Record<string, unknown> = {}
) {
  const fastify = Fastify({ logger: false }) as unknown as FastifyInstance & {
    prisma: any;
    redis: any;
  };
  const handlers = new Map<string, Captured>();

  (fastify as any).authenticateAdmin = vi.fn(async () => {});
  fastify.prisma = prisma;
  Object.assign(fastify, extras);

  vi.spyOn(fastify, "addHook").mockImplementation((() => fastify) as any);
  for (const method of ["get", "post", "patch", "delete"] as const) {
    vi.spyOn(fastify, method as any).mockImplementation(((path: string, a: any, b?: any) => {
      handlers.set(`${method.toUpperCase()} ${path}`, {
        handler: typeof a === "function" ? a : b,
        options: typeof a === "function" ? undefined : a,
      });
      return fastify;
    }) as any);
  }

  await routes(fastify);
  return { fastify, handlers };
}

function makeReply() {
  let statusVal = 200;
  const reply: any = {
    status(code: number) {
      statusVal = code;
      return reply;
    },
    code(code: number) {
      statusVal = code;
      return reply;
    },
    send(body?: unknown) {
      reply.__sent = true;
      reply.__sentBody = body;
      return reply;
    },
  };
  Object.defineProperty(reply, "_status", { get: () => statusVal });
  return reply;
}

function makePrisma(overrides: Record<string, any> = {}) {
  const prisma: any = {
    client: {
      findUnique: vi.fn().mockResolvedValue({
        id: "client-1",
        businessName: "Acme Realty",
        planStatus: "ACTIVE",
      }),
      update: vi.fn().mockResolvedValue({
        id: "client-1",
        businessName: "Acme Realty",
        planStatus: "CANCELLED",
        plan: "STARTER",
      }),
    },
    subscription: {
      // Serves two queries: provider-cancel ids (select) and the refund lookup
      // (include invoices). No paid invoice → no credit note.
      findMany: vi.fn(async (args: any) => {
        if (args?.select?.providerSubscriptionId) {
          return [{ id: "sub-1", providerSubscriptionId: "sub_live_1" }];
        }
        return [
          { id: "sub-1", startDate: new Date(), endDate: new Date(), invoices: [] },
        ];
      }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    territory: {
      findFirst: vi.fn().mockResolvedValue(null),
      update: vi.fn(),
    },
    invoice: { create: vi.fn() },
    $queryRaw: vi.fn().mockResolvedValue([{ "?column?": 1 }]),
  };

  for (const [key, value] of Object.entries(overrides)) {
    prisma[key] = { ...(prisma[key] || {}), ...value };
  }
  return prisma;
}

describe("admin deactivation cancels the provider subscription", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  async function cancelViaStatusRoute(prisma: any) {
    const { handlers } = await buildApp(adminClientRoutes, prisma);
    const entry = handlers.get("PATCH /admin/clients/:id/status");
    expect(entry).toBeDefined();

    const reply = makeReply();
    await entry!.handler(
      {
        params: { id: "client-1" },
        body: { status: "CANCELLED" },
        userId: "admin-1",
      } as any,
      reply
    );
    return reply;
  }

  it("cancels at Razorpay before marking the client CANCELLED", async () => {
    mockCancelSubscription.mockResolvedValue({ ok: true });
    const prisma = makePrisma();

    const reply = await cancelViaStatusRoute(prisma);

    expect(mockCancelSubscription).toHaveBeenCalledTimes(1);
    expect(mockCancelSubscription).toHaveBeenCalledWith("sub_live_1");
    expect(prisma.subscription.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ clientId: "client-1" }),
        data: expect.objectContaining({ status: "CANCELLED" }),
      })
    );
    expect(prisma.client.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "client-1" },
        data: expect.objectContaining({ planStatus: "CANCELLED" }),
      })
    );
    expect(mockCleanup).toHaveBeenCalledWith("client-1");
    expect(reply._status).toBe(200);
  });

  it("aborts with 502 and leaves the client active when Razorpay refuses", async () => {
    mockCancelSubscription.mockResolvedValue({ ok: false, error: "network" });
    const prisma = makePrisma();

    const reply = await cancelViaStatusRoute(prisma);

    expect(mockCancelSubscription).toHaveBeenCalledWith("sub_live_1");
    // Nothing local may claim cancellation while Razorpay keeps charging.
    expect(prisma.subscription.updateMany).not.toHaveBeenCalled();
    expect(prisma.client.update).not.toHaveBeenCalled();
    expect(mockCleanup).not.toHaveBeenCalled();
    expect(reply._status).toBe(502);
    expect(reply.__sentBody).toEqual(
      expect.objectContaining({ error: expect.stringContaining("NOT deactivated") })
    );
  });

  it("skips the Razorpay call for subscriptions without a provider id", async () => {
    mockCancelSubscription.mockResolvedValue({ ok: true });
    const prisma = makePrisma({
      subscription: {
        findMany: vi.fn(async (args: any) => {
          if (args?.select?.providerSubscriptionId) {
            return [{ id: "sub-local", providerSubscriptionId: null }];
          }
          return [
            { id: "sub-local", startDate: new Date(), endDate: new Date(), invoices: [] },
          ];
        }),
      },
    });

    const reply = await cancelViaStatusRoute(prisma);

    expect(mockCancelSubscription).not.toHaveBeenCalled();
    expect(prisma.client.update).toHaveBeenCalled();
    expect(reply._status).toBe(200);
  });
});

describe("admin health reporting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  async function health(extras: Record<string, unknown>) {
    const { handlers } = await buildApp(adminAnalyticsRoutes, makePrisma(), extras);
    const entry = handlers.get("GET /admin/system/health");
    expect(entry).toBeDefined();
    return (await entry!.handler({} as any, makeReply())) as any;
  }

  it("reports Redis as not_configured (and the platform degraded) when it is absent", async () => {
    const result = await health({ redis: null });

    expect(result.checks.redis).toBe("not_configured");
    expect(result.checks.postgres).toBe("healthy");
    expect(result.status).toBe("degraded");
  });

  it("reports Redis unhealthy when the client exists but the ping fails", async () => {
    const result = await health({
      redis: { ping: vi.fn().mockRejectedValue(new Error("connection refused")) },
    });

    expect(result.checks.redis).toBe("unhealthy");
    expect(result.status).toBe("degraded");
  });

  it("reports healthy only when Postgres and Redis both answer", async () => {
    const result = await health({ redis: { ping: vi.fn().mockResolvedValue("PONG") } });

    expect(result.checks).toEqual({ postgres: "healthy", redis: "healthy" });
    expect(result.status).toBe("healthy");
  });
});

/**
 * Redis mock that reproduces BullMQ v5 typing: `wait`/`active` are lists,
 * `delayed`/`failed`/`completed` are sorted sets. Calling a list command on a
 * zset throws WRONGTYPE, exactly like real Redis — which is how the production
 * notification queue (the first ever to complete a job) broke this endpoint.
 */
function makeQueueRedis(spec: {
  queue: string;
  completed?: string[];
  failed?: { id: string; reason?: string }[];
}) {
  const zsets = new Map<string, string[]>();
  const hashes = new Map<string, Record<string, string>>();

  if (spec.completed?.length) zsets.set(`bull:${spec.queue}:completed`, spec.completed);
  if (spec.failed?.length) {
    zsets.set(`bull:${spec.queue}:failed`, spec.failed.map((f) => f.id));
    for (const f of spec.failed) {
      hashes.set(`bull:${spec.queue}:${f.id}`, { failedReason: f.reason ?? "" });
    }
  }

  const wrongType = (cmd: string, key: string) =>
    new Error(`WRONGTYPE Operation against a key holding the wrong kind of value (${cmd} ${key})`);

  return {
    llen: vi.fn(async (key: string) => {
      if (zsets.has(key)) throw wrongType("llen", key);
      return 0;
    }),
    lrange: vi.fn(async (key: string) => {
      if (zsets.has(key)) throw wrongType("lrange", key);
      return [];
    }),
    zcard: vi.fn(async (key: string) => zsets.get(key)?.length ?? 0),
    zrange: vi.fn(async (key: string, start: number, stop: number) => {
      const members = zsets.get(key);
      if (!members) return [];
      // The newest member has the highest score, i.e. a negative index.
      return stop < 0 ? [members[members.length - 1]] : [members[start]];
    }),
    hget: vi.fn(async (key: string, field: string) => hashes.get(key)?.[field] ?? null),
  };
}

describe("admin queue stats read the key types BullMQ actually uses", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  async function stats(redis: any) {
    const { handlers } = await buildApp(adminQueueRoutes, makePrisma(), { redis });
    const entry = handlers.get("GET /admin/queues/stats");
    expect(entry).toBeDefined();
    return (await entry!.handler({} as any, makeReply())) as any;
  }

  it("counts completed jobs with zcard instead of throwing WRONGTYPE", async () => {
    const redis = makeQueueRedis({
      queue: "notification",
      completed: ["notify:CALL_COMPLETED:lead-1"],
    });

    const body = await stats(redis);
    const notification = body.queues.find((q: any) => q.name === "notification");

    expect(body.available).toBe(true);
    expect(notification.error).toBeUndefined();
    expect(notification.completed).toBe(1);
    expect(redis.llen).not.toHaveBeenCalledWith("bull:notification:completed");
  });

  it("reads latestError from the newest job hash — the failed set only holds ids", async () => {
    const redis = makeQueueRedis({
      queue: "call",
      failed: [
        { id: "call:lead-1:QUALIFICATION:1", reason: "Lead not found" },
        { id: "call:lead-2:QUALIFICATION:1", reason: "Agent unavailable" },
      ],
    });

    const body = await stats(redis);
    const call = body.queues.find((q: any) => q.name === "call");

    expect(call.failed).toBe(2);
    expect(call.latestError).toBe("Agent unavailable");
    expect(body.failedJobs).toBe(2);
    // The set member is an id, not job JSON — parsing it used to throw.
    expect(redis.lrange).not.toHaveBeenCalled();
  });
});

describe("admin payment schemas", () => {
  it("lets /admin/payments/manual auto-calculate calls when callsToAdd is omitted", async () => {
    const { handlers } = await buildApp(adminPaymentRoutes, makePrisma());
    const entry = handlers.get("POST /admin/payments/manual");

    expect(entry?.options?.schema?.body?.required).not.toContain("callsToAdd");
    expect(entry?.options?.schema?.body?.properties?.callsToAdd?.minimum).toBe(1);
  });

  it("validates the `calls` field that /admin/broker/add-credits actually reads", async () => {
    const { handlers } = await buildApp(adminPaymentRoutes, makePrisma());
    const entry = handlers.get("POST /admin/broker/add-credits");
    const body = entry?.options?.schema?.body;

    expect(body.required).toContain("calls");
    expect(body.properties.calls).toEqual({ type: "integer", minimum: 1 });
  });
});
