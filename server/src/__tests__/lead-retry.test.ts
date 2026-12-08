import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import Fastify from "fastify";
import type { FastifyInstance } from "fastify";

// The route must never touch Redis or the calling-window clock directly in a test.
vi.mock("../workers/queues", () => ({ enqueueCall: vi.fn() }));
vi.mock("../utils/call-window", () => ({
  isWithinCallingWindow: vi.fn(() => true),
  nextWindowStart: vi.fn(() => new Date("2026-12-09T03:30:00.000Z")), // 09:00 IST
}));

import adminLeadRetryRoutes from "../routes/admin/lead-retry";
import { enqueueCall } from "../workers/queues";
import { isWithinCallingWindow, nextWindowStart } from "../utils/call-window";

const mockEnqueueCall = enqueueCall as ReturnType<typeof vi.fn>;
const mockWithinWindow = isWithinCallingWindow as ReturnType<typeof vi.fn>;
const mockNextWindowStart = nextWindowStart as ReturnType<typeof vi.fn>;

type Captured = { handler: (request: any, reply: any) => Promise<unknown> };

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

async function buildApp(prisma: any) {
  const fastify = Fastify({ logger: false }) as unknown as FastifyInstance & { prisma: any };
  const handlers = new Map<string, Captured>();

  (fastify as any).authenticateAdmin = vi.fn(async () => {});
  fastify.prisma = prisma;

  vi.spyOn(fastify, "addHook").mockImplementation((() => fastify) as any);
  vi.spyOn(fastify, "post").mockImplementation(((path: string, handler: any) => {
    handlers.set(`POST ${path}`, { handler });
    return fastify;
  }) as any);

  await adminLeadRetryRoutes(fastify);
  return handlers.get("POST /admin/leads/:id/re-dial")!;
}

/** A lead + client row shaped like the route's `include` query. */
function makeLead(overrides: { lead?: any; client?: any } = {}) {
  return {
    id: "lead_1",
    name: "Priya Sharma",
    phone: "+919876512340",
    status: "NO_ANSWER",
    callAttempts: 1,
    maxAttempts: 3,
    ...overrides.lead,
    client: {
      id: "client_1",
      businessName: "Gs Techno",
      planStatus: "ACTIVE",
      plan: "GROWTH",
      omniAgentId: "215996",
      omnidimensionAgentId: 215996,
      omniPhoneNumberId: "2860",
      ...overrides.client,
    },
  };
}

function makePrisma(lead: any, overrides: Record<string, any> = {}) {
  return {
    lead: {
      findUnique: vi.fn().mockResolvedValue(lead),
      count: vi.fn().mockResolvedValue(0),
      ...overrides.lead,
    },
    pendingJob: {
      findFirst: vi.fn().mockResolvedValue(null),
      ...overrides.pendingJob,
    },
  };
}

/** Runs the handler and returns what the client would actually see. */
async function call(handler: Captured, prisma: any) {
  const reply = makeReply();
  const returned = await handler.handler({ params: { id: "lead_1" }, userId: "admin_1" }, reply);
  return reply.__sent ? { status: reply._status, body: reply.__sentBody } : { status: 200, body: returned };
}

beforeEach(() => {
  mockEnqueueCall.mockReset().mockResolvedValue(true);
  mockWithinWindow.mockReset().mockReturnValue(true);
  mockNextWindowStart.mockReset().mockReturnValue(new Date("2026-12-09T03:30:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("POST /admin/leads/:id/re-dial", () => {
  it("404s when the lead does not exist", async () => {
    const res = await call(await buildApp(makePrisma(null)), makePrisma(null));
    expect(res.status).toBe(404);
    expect(mockEnqueueCall).not.toHaveBeenCalled();
  });

  it("409s for a lead that is not in a callable status", async () => {
    const prisma = makePrisma(makeLead({ lead: { status: "BOOKED" } }));
    const res = await call(await buildApp(prisma), prisma);
    expect(res.status).toBe(409);
    expect(mockEnqueueCall).not.toHaveBeenCalled();
  });

  it("409s once callAttempts has reached maxAttempts", async () => {
    const prisma = makePrisma(makeLead({ lead: { callAttempts: 3, maxAttempts: 3 } }));
    const res = await call(await buildApp(prisma), prisma);
    expect(res.status).toBe(409);
    expect(mockEnqueueCall).not.toHaveBeenCalled();
  });

  it("403s when the account is not TRIAL/ACTIVE", async () => {
    const prisma = makePrisma(makeLead({ client: { planStatus: "PAST_DUE" } }));
    const res = await call(await buildApp(prisma), prisma);
    expect(res.status).toBe(403);
    expect(mockEnqueueCall).not.toHaveBeenCalled();
  });

  it("409s when the client has no AI agent configured", async () => {
    const prisma = makePrisma(makeLead({ client: { omniAgentId: null, omnidimensionAgentId: null } }));
    const res = await call(await buildApp(prisma), prisma);

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ missing: ["AI agent"] });
    expect(mockEnqueueCall).not.toHaveBeenCalled();
  });

  it("409s when the client has no caller ID — Omnidim would reject the dispatch", async () => {
    const prisma = makePrisma(makeLead({ client: { omniPhoneNumberId: null } }));
    const res = await call(await buildApp(prisma), prisma);

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ missing: ["caller ID (phone number)"] });
    expect(mockEnqueueCall).not.toHaveBeenCalled();
  });

  it("403s when a TRIAL account has hit its handled-lead cap", async () => {
    const prisma = makePrisma(makeLead({ client: { planStatus: "TRIAL" } }), {
      lead: { count: vi.fn().mockResolvedValue(50) },
    });
    const res = await call(await buildApp(prisma), prisma);
    expect(res.status).toBe(403);
    expect(mockEnqueueCall).not.toHaveBeenCalled();
  });

  it("enqueues attempt = callAttempts + 1 with no delay inside the window", async () => {
    const prisma = makePrisma(makeLead({ lead: { callAttempts: 1 } }));
    const res = await call(await buildApp(prisma), prisma);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ queued: true, via: "redis", attempt: 2 });
    expect(mockEnqueueCall).toHaveBeenCalledWith(
      { leadId: "lead_1", clientId: "client_1", callType: "QUALIFICATION", attempt: 2 },
      0
    );
  });

  it("delays to the next window start when called outside 09:00–21:00 IST", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-08T22:00:00.000Z"));
    mockWithinWindow.mockReturnValue(false);
    mockNextWindowStart.mockReturnValue(new Date("2026-12-09T03:30:00.000Z"));

    const prisma = makePrisma(makeLead());
    const res = await call(await buildApp(prisma), prisma);

    expect(res.body).toMatchObject({ queued: true, attempt: 2 });
    const expectedDelay = new Date("2026-12-09T03:30:00.000Z").getTime() - Date.now();
    expect(mockEnqueueCall).toHaveBeenCalledWith(expect.anything(), expectedDelay);
  });

  it("does not enqueue a duplicate when the same attempt is already pending", async () => {
    const prisma = makePrisma(makeLead(), {
      pendingJob: {
        findFirst: vi.fn().mockResolvedValue({ id: "pj_1", jobId: "call:lead_1:QUALIFICATION:2", status: "PENDING" }),
      },
    });
    const res = await call(await buildApp(prisma), prisma);

    expect(res.body).toMatchObject({ queued: false, attempt: 2 });
    expect(mockEnqueueCall).not.toHaveBeenCalled();
  });

  it("reports the DB spool when Redis is down but the job was stored", async () => {
    mockEnqueueCall.mockResolvedValue(false);
    const pendingJob = {
      findFirst: vi
        .fn()
        .mockResolvedValueOnce(null) // idempotency check: nothing pending yet
        .mockResolvedValueOnce({ jobId: "call:lead_1:QUALIFICATION:2", processAt: new Date("2026-12-09T03:30:00.000Z") }),
    };
    const prisma = makePrisma(makeLead(), { pendingJob });
    const res = await call(await buildApp(prisma), prisma);

    expect(res.body).toMatchObject({ queued: true, via: "db-pending-job" });
  });

  it("503s when Redis is down and the DB spool also has nothing", async () => {
    mockEnqueueCall.mockResolvedValue(false);
    const prisma = makePrisma(makeLead());
    const res = await call(await buildApp(prisma), prisma);

    expect(res.status).toBe(503);
  });
});
