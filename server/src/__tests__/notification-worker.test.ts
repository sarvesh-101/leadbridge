import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * The notification worker used to require BOTH a lead and a client before it
 * would send anything. Owner-addressed jobs such as ACCOUNT_SUSPENDED are
 * enqueued with `leadId: ""` (cron/dunning.ts, cron/unpaid-activation.ts), so
 * every suspension / unpaid-activation notice failed with "Lead or Client not
 * found for notification" and was never delivered — while the job still landed
 * in the `notification` failed set.
 */
const captured = vi.hoisted(() => ({ processor: null as null | ((job: any) => Promise<any>) }));

vi.mock("bullmq", () => ({
  Worker: class {
    constructor(_name: string, processor: (job: any) => Promise<any>) {
      captured.processor = processor;
    }
    on() {
      return this;
    }
    async close() {}
  },
}));

vi.mock("../config", () => ({
  config: { DEMO_MODE: false, REDIS_URL: "redis://127.0.0.1:6379" },
}));

vi.mock("../utils/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

const prismaMock = vi.hoisted(() => ({
  lead: { findUnique: vi.fn() },
  client: { findUnique: vi.fn() },
  booking: { findUnique: vi.fn() },
  ownerNotification: { create: vi.fn() },
  customerNotification: { create: vi.fn() },
  call: { updateMany: vi.fn() },
  auditLog: { create: vi.fn() },
}));
vi.mock("../utils/prisma-shared", () => ({ prisma: prismaMock }));

vi.mock("../utils/redis-health", () => ({ getSharedRedisOptions: () => ({}) }));
vi.mock("../services/whatsapp.service", () => ({
  // The worker uses the result-returning variant so a Meta rejection is recorded as an
  // audit row instead of vanishing into the SMS/email fallbacks.
  sendTextMessageWithResult: vi.fn().mockResolvedValue({
    messageId: "wamid.TEST",
    error: null,
    code: null,
  }),
  sendTextMessage: vi.fn().mockResolvedValue("wamid.TEST"),
}));
vi.mock("../services/sms.service", () => ({ sendSms: vi.fn().mockResolvedValue(false) }));
vi.mock("../services/email.service", () => ({ sendEmail: vi.fn().mockResolvedValue(false) }));
vi.mock("../utils/whatsapp-rate-limiter", () => ({
  canSendToRecipient: vi.fn().mockResolvedValue(true),
}));

await import("../workers/notification.worker");

const CLIENT = {
  id: "client_1",
  businessName: "Sandbox Realty",
  ownerName: "Owner Name",
  ownerWhatsapp: "+919000000001",
  email: "owner@example.com",
};

function makeJob(data: Record<string, unknown>) {
  return { data, log: vi.fn() };
}

describe("notification worker recipient requirements", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.client.findUnique.mockResolvedValue(CLIENT);
    prismaMock.lead.findUnique.mockResolvedValue(null);
    prismaMock.ownerNotification.create.mockResolvedValue({ id: "notif_1" });
    prismaMock.customerNotification.create.mockResolvedValue({ id: "notif_2" });
    prismaMock.call.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.auditLog.create.mockResolvedValue({ id: "audit_1" });
  });

  it("delivers an owner notification that has no lead (ACCOUNT_SUSPENDED)", async () => {
    const job = makeJob({
      recipient: "owner",
      leadId: "",
      clientId: CLIENT.id,
      type: "ACCOUNT_SUSPENDED",
      data: {
        message: "Sandbox Realty — Account suspended due to non-payment.",
        reactivateUrl: "https://leadbridge-seven.vercel.app/dashboard/billing",
      },
    });

    const result = await captured.processor!(job);

    expect(result).toMatchObject({ recipient: "owner", type: "ACCOUNT_SUSPENDED" });
    expect(prismaMock.lead.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.ownerNotification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        clientId: CLIENT.id,
        leadId: undefined,
        type: "ACCOUNT_SUSPENDED",
        message: "Sandbox Realty — Account suspended due to non-payment.",
        status: "sent",
      }),
    });
  });

  it("still refuses a customer notification when the lead is missing", async () => {
    const job = makeJob({
      recipient: "customer",
      leadId: "lead_that_was_deleted",
      clientId: CLIENT.id,
      type: "BOOKING_CONFIRMATION",
      data: {},
    });

    await expect(captured.processor!(job)).rejects.toThrow(/Lead not found for customer notification/);
    expect(prismaMock.customerNotification.create).not.toHaveBeenCalled();
  });

  it("still refuses an owner notification when the client is missing", async () => {
    prismaMock.client.findUnique.mockResolvedValue(null);
    const job = makeJob({ recipient: "owner", leadId: "", clientId: "gone", type: "ACCOUNT_SUSPENDED", data: { message: "x" } });

    await expect(captured.processor!(job)).rejects.toThrow(/Client not found for notification/);
    expect(prismaMock.ownerNotification.create).not.toHaveBeenCalled();
  });

  it("keeps using the lead's details when the owner job does carry a lead", async () => {
    prismaMock.lead.findUnique.mockResolvedValue({
      id: "lead_1",
      name: "Test Lead",
      phone: "+919000000002",
      source: "manual",
      location: "Pune",
    });
    const job = makeJob({ recipient: "owner", leadId: "lead_1", clientId: CLIENT.id, type: "COLD_LEAD", data: {} });

    await captured.processor!(job);

    expect(prismaMock.ownerNotification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ type: "COLD_LEAD", status: "sent" }),
    });
    const message = prismaMock.ownerNotification.create.mock.calls[0][0].data.message as string;
    expect(message).toContain("Test Lead");
    expect(message).toContain("+919000000002");
  });
});
