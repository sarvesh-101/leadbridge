import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { verifyWebhook } from "../../services/whatsapp.service";
import { handleIncomingMessage } from "../../services/whatsapp-chatbot.service";
import { logger } from "../../utils/logger";

interface WhatsAppStatus {
  id: string;
  status: string;
  recipient_id?: string;
  errors?: Array<{ code?: number; title?: string; message?: string; error_data?: { details?: string } }>;
}

/**
 * Persist Meta's delivery receipts. Before this, a receipt was acknowledged and thrown away, so a
 * message Meta accepted and then failed to deliver stayed "sent" in the database forever — which is
 * exactly how a broken WhatsApp number stays invisible.
 */
async function recordDeliveryStatuses(
  fastify: FastifyInstance,
  statuses: WhatsAppStatus[]
): Promise<void> {
  for (const update of statuses) {
    if (!update?.id) continue;

    const firstError = update.errors?.[0];
    const reason =
      update.status === "failed"
        ? firstError?.title || firstError?.message || "Message failed"
        : null;

    logger.info(
      { waMessageId: update.id, status: update.status, code: firstError?.code, reason },
      "WhatsApp delivery status"
    );

    if (update.status === "read") {
      await fastify.prisma.ownerNotification.updateMany({
        where: { waMessageId: update.id },
        data: { status: "read", readAt: new Date() },
      });
      await fastify.prisma.customerNotification.updateMany({
        where: { waMessageId: update.id },
        data: { status: "read" },
      });
    } else if (update.status === "delivered" || update.status === "failed") {
      await fastify.prisma.ownerNotification.updateMany({
        where: { waMessageId: update.id },
        data: { status: update.status },
      });
      await fastify.prisma.customerNotification.updateMany({
        where: { waMessageId: update.id },
        data: { status: update.status },
      });

      if (reason) {
        await fastify.prisma.auditLog
          .create({
            data: {
              action: "WHATSAPP_DELIVERY_FAILED",
              resourceType: "WHATSAPP_MESSAGE",
              resourceId: update.id,
              status: "failure",
              errorMessage: reason,
              metadata: {
                code: firstError?.code ?? null,
                details: firstError?.error_data?.details ?? null,
                recipient: update.recipient_id ?? null,
              },
            },
          })
          .catch(() => undefined);
      }
    }
  }
}

/**
 * WhatsApp Cloud API Webhook.
 *
 * Two functions:
 * 1. GET /webhooks/whatsapp — Webhook verification (Meta requires this)
 * 2. POST /webhooks/whatsapp — Incoming messages from leads
 */
export default async function whatsappWebhookRoutes(fastify: FastifyInstance) {
  // ─── Webhook Verification (Meta's required challenge) ────────
  fastify.get("/webhooks/whatsapp", async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as Record<string, string>;
    const mode = query["hub.mode"];
    const token = query["hub.verify_token"];
    const challenge = query["hub.challenge"];

    const result = verifyWebhook(mode, token, challenge);
    if (result) {
      return reply.status(200).send(result);
    }

    return reply.status(403).send({ error: "Webhook verification failed" });
  });

  // ─── Incoming Messages ───────────────────────────────────────
  fastify.post("/webhooks/whatsapp", async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as Record<string, any>;

    // Delivery / read / failure receipts for messages we sent (sent, delivered, read, failed).
    // These are the only place Meta reports that an accepted message never reached the handset.
    const statuses = body.entry?.[0]?.changes?.[0]?.value?.statuses;
    if (statuses) {
      setImmediate(() => {
        recordDeliveryStatuses(fastify, statuses).catch((err) => {
          logger.error({ err: err.message }, "WhatsApp status handling error");
        });
      });
      return reply.status(200).send({ status: "ok" });
    }

    try {
      // Extract the incoming message
      const entry = body.entry?.[0];
      const change = entry?.changes?.[0];
      const value = change?.value;
      const messages = value?.messages;

      if (!messages || messages.length === 0) {
        return reply.status(200).send({ status: "ok" });
      }

      for (const msg of messages) {
        if (msg.type === "text" && msg.from && msg.text?.body) {
          const fromNumber = msg.from;
          const messageBody = msg.text.body;
          const waMessageId = msg.id;

          // Process asynchronously — don't block the webhook response
          setImmediate(() => {
            handleIncomingMessage(fromNumber, messageBody, waMessageId).catch((err) => {
              logger.error({ err: err.message, fromNumber }, "Chatbot handler error");
            });
          });
        }
      }

      // Always respond 200 OK quickly to avoid Meta timeouts
      return reply.status(200).send({ status: "ok" });
    } catch (error: any) {
      logger.error({ err: error.message }, "WhatsApp webhook processing error");
      return reply.status(200).send({ status: "ok" }); // Always 200 to Meta
    }
  });
}
