/**
 * Omnidim call webhook — regression test for the lost-post-call-data bug.
 *
 * Production failure this locks in (2026-12-07):
 *   - Dispatch returns a numeric `call_request_id`, so `Call.omnidimensionCallId`
 *     held "12196999" while the webhook arrived with only `call_sid`
 *     ("call_1796605024269_409eddcd"). Matching on call_sid alone never found the
 *     row, so the payload was queued for retry and the lead stayed CALLING.
 *   - Worse, the idempotency key had already been claimed before the lookup, so
 *     the retry that *did* know the call was rejected as a "duplicate" and the
 *     post-call pipeline never ran.
 *
 * Uses a mocked prisma client — no live DB, no network.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import Fastify from "fastify";

// ─── Mocks (everything the route touches) ────────────────────────
vi.mock("../workers/queues", () => ({
  enqueueCall: vi.fn(),
  enqueueExtraction: vi.fn(),
  enqueueNotification: vi.fn(),
  enqueueReminder: vi.fn(),
  enqueueFollowup: vi.fn(),
  enqueueWebhookRetry: vi.fn(),
}));
vi.mock("../services/websocket.service", () => ({
  emitStatusChange: vi.fn(),
  emitBookingCreated: vi.fn(),
  emitCallEnded: vi.fn(),
}));
vi.mock("../utils/webhook-idempotency", () => ({
  isDuplicate: vi.fn(),
  markProcessed: vi.fn(),
}));
vi.mock("../utils/retry-delay", () => ({
  shouldRetry: vi.fn(() => false),
  getRetryDelay: vi.fn(() => 1000),
}));
vi.mock("../services/credit-manager.service", () => ({
  recordCallCost: vi.fn(),
}));
vi.mock("../utils/lead-limits", () => ({
  recordAnsweredSeconds: vi.fn(async () => false),
}));
vi.mock("../config", () => ({
  config: { DEMO_MODE: true, FRONTEND_URL: "https://dashboard.test" },
}));

import omnidimensionWebhookRoutes from "../routes/webhooks/omnidimension";
import { enqueueWebhookRetry, enqueueNotification } from "../workers/queues";
import { isDuplicate, markProcessed } from "../utils/webhook-idempotency";

const prisma = {
  call: {
    findFirst: vi.fn(),
    update: vi.fn(async () => ({})),
  },
  lead: { update: vi.fn(async () => ({})) },
  booking: { create: vi.fn() },
  $transaction: vi.fn(),
} as any;

const DISPATCH_REQUEST_ID = "12196999";
const CALL_SID = "call_1796605024269_409eddcd";

const callRow = {
  id: "call-1",
  clientId: "client-1",
  leadId: "lead-1",
  type: "QUALIFICATION",
  omnidimensionCallId: DISPATCH_REQUEST_ID,
  client: { id: "client-1", city: "Mumbai", businessName: "GS TECHNO" },
  lead: {
    id: "lead-1",
    name: "Test Buyer",
    phone: "+919892265916",
    source: "Manual Test",
    status: "CALLING",
    callAttempts: 1,
    maxAttempts: 3,
    bookingId: null,
    budget: null,
    location: null,
    timeline: null,
    propertyType: null,
    bedrooms: null,
    sentiment: null,
    callLanguage: null,
    firstCalledAt: null,
  },
};

/**
 * The shape Omnidim actually posts (verified against a stored production
 * payload): call_sid / call_id / call_request_id all present, and the
 * extracted variables live under call_report.
 */
function completedPayload(overrides: Record<string, unknown> = {}) {
  return {
    call_id: 12772396,
    call_sid: CALL_SID,
    call_request_id: Number(DISPATCH_REQUEST_ID),
    call_status: "completed",
    call_duration: 176,
    call_context: { call_type: "QUALIFICATION" },
    call_report: {
      summary: "Buyer wants a 1 BHK in New Bombay, callback next Monday.",
      sentiment: "neutral",
      full_conversation: "Agent: Hello… Buyer: I want a 1 BHK…",
      extracted_variables: {
        budget: "35 to 45 lakhs",
        bedrooms: "1BHK",
        property_type: "flat",
        location: "New Bombay",
        qualified: "true",
        booking_requested: "false",
        call_outcome: "callback-requested",
      },
    },
    ...overrides,
  };
}

async function buildApp() {
  const app = Fastify({ logger: false });
  app.decorate("prisma", prisma);
  await app.register(omnidimensionWebhookRoutes, { prefix: "/api/v1" });
  await app.ready();
  return app;
}

describe("Omnidim call webhook", () => {
  let app: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    (isDuplicate as any).mockResolvedValue(false);
    app = await buildApp();
  });

  afterEach(async () => {
    await app?.close();
  });

  it("matches a row keyed by the dispatch request id, not just by call_sid", async () => {
    prisma.call.findFirst.mockResolvedValueOnce(callRow);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/webhooks/omnidimension/call-events",
      payload: completedPayload(),
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ received: true });
    expect(enqueueWebhookRetry).not.toHaveBeenCalled();

    // The row holds the requestId, so it must be among the lookup candidates.
    const where = prisma.call.findFirst.mock.calls[0][0].where;
    expect(where.omnidimensionCallId.in).toContain(DISPATCH_REQUEST_ID);
    expect(where.omnidimensionCallId.in).toContain(CALL_SID);
  });

  it("still queues (without poisoning idempotency) when only call_sid is sent", async () => {
    prisma.call.findFirst.mockResolvedValueOnce(null);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/webhooks/omnidimension/call-events",
      payload: completedPayload({ call_id: undefined, call_request_id: undefined }),
    });

    expect(res.json()).toEqual({ queued: true });
    expect(isDuplicate).not.toHaveBeenCalled();
  });

  it("does not poison the idempotency key when no Call row matches yet", async () => {
    prisma.call.findFirst.mockResolvedValueOnce(null);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/webhooks/omnidimension/call-events",
      payload: completedPayload(),
    });

    expect(res.json()).toEqual({ queued: true });
    expect(enqueueWebhookRetry).toHaveBeenCalledTimes(1);
    // The bug: the key was claimed before the lookup, so the retry was
    // discarded as a duplicate and the payload was lost for good.
    expect(isDuplicate).not.toHaveBeenCalled();
    expect(markProcessed).not.toHaveBeenCalled();
  });

  it("persists post-call data and re-keys the call to the canonical call_sid", async () => {
    prisma.call.findFirst.mockResolvedValueOnce(callRow);

    await app.inject({
      method: "POST",
      url: "/api/v1/webhooks/omnidimension/call-events",
      payload: completedPayload(),
    });

    // Call row: status, transcript, summary, extracted data.
    const callUpdate = prisma.call.update.mock.calls.find(
      (c: any[]) => c[0].data.status === "COMPLETED",
    );
    expect(callUpdate).toBeTruthy();
    expect(callUpdate[0].data.duration).toBe(176);
    expect(callUpdate[0].data.transcript).toContain("1 BHK");
    expect(callUpdate[0].data.summary).toContain("callback next Monday");

    // Re-keyed to call_sid so later events resolve on one identifier.
    const rekey = prisma.call.update.mock.calls.find(
      (c: any[]) => c[0].data.omnidimensionCallId === CALL_SID,
    );
    expect(rekey).toBeTruthy();

    // Lead qualification fields landed from extracted_variables.
    const leadUpdates = prisma.lead.update.mock.calls.map((c: any[]) => c[0].data);
    const qualFields = leadUpdates.find((d: any) => d.budget !== undefined);
    expect(qualFields.budget).toBe("35 to 45 lakhs");
    expect(qualFields.bedrooms).toBe("1BHK");
    expect(qualFields.location).toBe("New Bombay");

    // …and the qualification outcome moved the lead to FAQ_ONLY.
    expect(leadUpdates.some((d: any) => d.status === "FAQ_ONLY")).toBe(true);

    // Owner is told, exactly once.
    expect(enqueueNotification).toHaveBeenCalledTimes(1);
    expect(enqueueNotification.mock.calls[0][0].type).toBe("FAQ_ONLY");
    expect(markProcessed).toHaveBeenCalled();
  });

  it("drops a genuine duplicate after the payload was processed", async () => {
    prisma.call.findFirst.mockResolvedValueOnce(callRow);
    (isDuplicate as any).mockResolvedValueOnce(true);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/webhooks/omnidimension/call-events",
      payload: completedPayload(),
    });

    expect(res.json()).toEqual({ received: true, duplicate: true });
    expect(prisma.lead.update).not.toHaveBeenCalled();
    expect(enqueueNotification).not.toHaveBeenCalled();
  });
});
