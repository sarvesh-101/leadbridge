import axios from "axios";
import { config } from "../config";
import { logger } from "../utils/logger";

/**
 * WhatsApp Cloud API service — sends messages to customers and owners.
 * Uses Meta's WhatsApp Business Cloud API.
 */

interface SendMessageParams {
  to: string;
  text: string;
  recipientType: "customer" | "owner";
}

interface WhatsAppResponse {
  messaging_product: string;
  contacts: Array<{ input: string; wa_id: string }>;
  messages: Array<{ id: string }>;
}

const whatsappApi = axios.create({
  baseURL: `https://graph.facebook.com/v19.0/${config.WHATSAPP_PHONE_ID}`,
  headers: {
    Authorization: `Bearer ${config.WHATSAPP_TOKEN}`,
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

export interface WhatsAppSendResult {
  messageId: string | null;
  /** Meta's human-readable reason when the send was rejected. */
  error: string | null;
  /** Meta error code (131047 = outside 24h window, 131030 = recipient not allowed, …). */
  code: number | null;
}

/**
 * Send a plain text WhatsApp message.
 * Uses the text body directly — no template approval needed for under-1024-char messages
 * *inside* a 24-hour customer service window; business-initiated messages outside it need a template.
 *
 * Accepting a message is not delivering it: Meta answers with a message id and reports the real
 * delivery outcome later, on the webhook (see `routes/webhooks/whatsapp.ts`).
 */
export async function sendTextMessageWithResult(params: SendMessageParams): Promise<WhatsAppSendResult> {
  try {
    const response = await whatsappApi.post<WhatsAppResponse>("/messages", {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: params.to.replace(/\D/g, ""),
      type: "text",
      text: { body: params.text },
    });

    const messageId = response.data.messages?.[0]?.id || null;
    logger.info(
      { to: params.to, messageId, recipientType: params.recipientType },
      "WhatsApp message accepted by Meta"
    );

    return { messageId, error: null, code: null };
  } catch (error: any) {
    const metaError = error.response?.data?.error;
    const message = metaError?.message || error.message;
    logger.error(
      {
        err: message,
        code: metaError?.code ?? null,
        subcode: metaError?.error_subcode ?? null,
        fbtraceId: metaError?.fbtrace_id ?? null,
        to: params.to,
      },
      "WhatsApp send failed"
    );
    return { messageId: null, error: message, code: metaError?.code ?? null };
  }
}

/**
 * Send a plain text WhatsApp message.
 * Returns the message id, or null when Meta rejected the send — callers use null to fall back to
 * SMS or email. Use `sendTextMessageWithResult` when the failure reason matters.
 */
export async function sendTextMessage(params: SendMessageParams): Promise<string | null> {
  return (await sendTextMessageWithResult(params)).messageId;
}

/**
 * Verify WhatsApp webhook subscription.
 */
export function verifyWebhook(mode: string, token: string, challenge: string): string | null {
  if (mode === "subscribe" && token === config.WHATSAPP_VERIFY_TOKEN) {
    return challenge;
  }
  return null;
}

/**
 * Mark a message as read.
 */
export async function markAsRead(messageId: string): Promise<void> {
  try {
    await whatsappApi.post("/messages", {
      messaging_product: "whatsapp",
      status: "read",
      message_id: messageId,
    });
  } catch (error: any) {
    logger.error({ messageId, err: error.message }, "Failed to mark message as read");
  }
}
