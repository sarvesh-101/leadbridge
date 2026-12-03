import { Worker } from "bullmq";
import { config } from "../config";
import { logger } from "../utils/logger";
import { NotificationJob } from "./queues";
import { getSharedRedisOptions } from "../utils/redis-health";
import { sendTextMessageWithResult } from "../services/whatsapp.service";
import { sendSms } from "../services/sms.service";
import { sendEmail } from "../services/email.service";
import { canSendToRecipient } from "../utils/whatsapp-rate-limiter";
import {
  bookingConfirmationCustomer,
  bookingConfirmedOwner,
  bookingReminderCustomer,
  bookingDayStatusOwner,
  noShowAlertOwner,
  followupD2WhatsAppCustomer,
  coldLeadOwner,
  followupResultOwner,
  conversionOwner,
} from "../utils/templates";
import { prisma } from "../utils/prisma-shared";

/**
 * NOTIFICATION Worker — selects the right message template based on type,
 * builds the message, and sends via WhatsApp Cloud API (or simulates in demo mode).
 *
 * In DEMO_MODE, notifications are logged + DB records created as "simulated"
 * but no external API calls are made. This allows the entire notification flow
 * to work end-to-end for investor demos.
 */
const notificationWorker = new Worker<NotificationJob>(
  "notification",
  async (job) => {
    const { recipient, leadId, clientId, type, bookingId, data } = job.data;

    // ─── DEMO MODE: Simulate notification, skip external APIs ─────
    if (config.DEMO_MODE) {
      // Owner notifications (ACCOUNT_SUSPENDED, dunning) carry no lead — they
      // are addressed to the broker, so only a lead-less job must not throw.
      const lead = leadId ? await prisma.lead.findUnique({ where: { id: leadId } }) : null;
      const client = await prisma.client.findUnique({ where: { id: clientId } });

      if (!client) {
        throw new Error(`Client not found for notification`);
      }
      if (recipient === "customer" && !lead) {
        throw new Error(`Lead not found for customer notification`);
      }

      const leadName = lead?.name || client.ownerName || "lead";
      const messageText = `[DEMO] ${type} notification for ${leadName} — ${recipient === "owner" ? "owner" : "customer"}`;
      const toNumber = recipient === "customer" ? (lead?.phone || "") : client.ownerWhatsapp;

      logger.info(
        { type, recipient, to: toNumber, leadName },
        `📨 [DEMO] Notification simulated: ${type}`
      );

      // Create notification records as "simulated"
      if (recipient === "customer") {
        await prisma.customerNotification.create({
          data: {
            leadId,
            type,
            channel: "simulated",
            message: messageText,
            status: "sent",
            sentAt: new Date(),
          },
        });
      } else {
        await prisma.ownerNotification.create({
          data: {
            clientId,
            bookingId: bookingId || undefined,
            leadId,
            type,
            message: messageText,
            status: "sent",
            sentAt: new Date(),
          },
        });
      }

      return { waMessageId: "demo-simulated", type, recipient, demoMode: true };
    }

    // ACCOUNT_SUSPENDED / dunning notifications are owner-addressed and pass
    // leadId: "" — a missing lead is only fatal when the message goes to the
    // customer, whose phone lives on the lead.
    const lead = leadId ? await prisma.lead.findUnique({ where: { id: leadId } }) : null;
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    const booking = bookingId
      ? await prisma.booking.findUnique({ where: { id: bookingId } })
      : null;

    if (!client) {
      throw new Error(`Client not found for notification`);
    }
    if (recipient === "customer" && !lead) {
      throw new Error(`Lead not found for customer notification`);
    }

    let messageText = "";
    let toNumber = "";
    let notificationType = "";
    let notificationChannel = "whatsapp";

    if (recipient === "customer") {
      toNumber = lead?.phone || "";

      switch (type) {
        case "BOOKING_CONFIRMATION":
          messageText = bookingConfirmationCustomer({
            customerName: data.customerName || lead?.name || "",
            propertyName: data.propertyName || booking?.propertyName || "",
            propertyAddress: data.propertyAddress || booking?.propertyAddress || "",
            visitDate: data.visitDate || booking?.visitDate?.toISOString().split("T")[0] || "",
            visitTime: data.visitTime || booking?.visitTime || "",
            brokerName: data.brokerName || client.ownerName,
            brokerPhone: data.brokerPhone || client.ownerWhatsapp,
            mapsLink: data.mapsLink || "",
            businessName: data.businessName || client.businessName,
          });
          notificationType = "BOOKING_CONFIRMATION";
          break;

        case "BOOKING_DAY_REMINDER":
          messageText = bookingReminderCustomer({
            customerName: lead?.name || "",
            visitTime: data.visitTime || booking?.visitTime || "",
            propertyAddress: data.propertyAddress || booking?.propertyAddress || "",
            mapsLink: data.mapsLink || "",
            brokerName: client.ownerName,
            businessName: client.businessName,
          });
          notificationType = "REMINDER";
          break;

        case "FOLLOWUP_D2_MESSAGE":
          messageText = followupD2WhatsAppCustomer({
            location: lead?.location || "your preferred area",
            businessName: client.businessName,
          });
          notificationType = "FOLLOWUP";
          break;

        default:
          messageText = data.message || "Thank you for your interest!";
          notificationType = type;
      }
    } else {
      // Owner notification
      toNumber = client.ownerWhatsapp;

      switch (type) {
        case "BOOKING_CONFIRMED":
          messageText = bookingConfirmedOwner({
            leadName: data.leadName || lead?.name || "",
            leadPhone: data.leadPhone || lead?.phone || "",
            source: data.source || lead?.source || "",
            budget: data.budget || "Not specified",
            bedrooms: data.bedrooms || "",
            propertyType: data.propertyType || "",
            location: data.location || "Not specified",
            timeline: data.timeline || "Not specified",
            visitDate: data.visitDate || "",
            visitTime: data.visitTime || "",
            sentiment: data.sentiment || "neutral",
            aiSummary: data.aiSummary || "",
            dashboardLink: data.dashboardLink || "#",
          });
          notificationType = "BOOKING_CONFIRMED";
          break;

        case "BOOKING_DAY_STATUS":
          messageText = bookingDayStatusOwner({
            leadName: data.leadName || lead?.name || "",
            visitTime: data.visitTime || "",
            reminderSentAt: data.reminderSentAt || new Date().toISOString(),
          });
          notificationType = "BOOKING_DAY_STATUS";
          break;

        case "NO_SHOW_ALERT":
          messageText = noShowAlertOwner({
            leadName: data.leadName || lead?.name || "",
            visitTime: data.visitTime || "",
            dashboardLink: data.dashboardLink || "#",
          });
          notificationType = "NO_SHOW_ALERT";
          break;

        case "FOLLOWUP_D1_SENT":
        case "FOLLOWUP_D2_SENT":
        case "FOLLOWUP_D3_SENT": {
          const day = type === "FOLLOWUP_D1_SENT" ? 1 : type === "FOLLOWUP_D2_SENT" ? 2 : 3;
          messageText = followupResultOwner({
            leadName: data.leadName || lead?.name || "",
            day,
            result: data.result || "Follow-up sent",
            dashboardLink: data.dashboardLink || "#",
          });
          notificationType = "FOLLOWUP_RESULT";
          break;
        }

        case "COLD_LEAD":
          messageText = coldLeadOwner({
            leadName: data.leadName || lead?.name || "",
            leadPhone: data.leadPhone || lead?.phone || "",
            source: data.source || lead?.source || "",
            budget: data.budget || "Not specified",
            lastContactAt: data.lastContactAt || new Date().toISOString(),
            dashboardLink: data.dashboardLink || "#",
          });
          notificationType = "COLD_LEAD";
          break;

        case "CONVERTED":
          messageText = conversionOwner({
            leadName: data.leadName || lead?.name || "",
            dealAmount: data.dealAmount,
            dashboardLink: data.dashboardLink || "#",
          });
          notificationType = "CONVERTED";
          break;

        default:
          messageText = data.message || JSON.stringify(data);
          notificationType = type;
      }
    }

    if (!messageText) {
      job.log(`No message template found for type: ${type}`);
      return { skipped: true, reason: "No template" };
    }

    // ─── Rate limiting: wait until allowed to send to this recipient ──
    await canSendToRecipient(toNumber);

    // ─── Primary: Send via WhatsApp ─────────────────────────────────
    const waResult = await sendTextMessageWithResult({
      to: toNumber,
      text: messageText,
      recipientType: recipient,
    });
    let waMessageId = waResult.messageId;

    // Meta rejecting the send is invisible otherwise: the job still completes and the fallbacks
    // run, so record which reason was given (and which code) before trying SMS.
    if (!waMessageId) {
      job.log(
        `WhatsApp failed for ${recipient}: ${waResult.error || "unknown error"}` +
          (waResult.code ? ` (code ${waResult.code})` : "")
      );
      await prisma.auditLog
        .create({
          data: {
            clientId,
            action: "WHATSAPP_SEND_FAILED",
            resourceType: recipient === "owner" ? "OWNER_NOTIFICATION" : "CUSTOMER_NOTIFICATION",
            resourceId: leadId || clientId,
            status: "failure",
            errorMessage: waResult.error || "Unknown WhatsApp failure",
            metadata: {
              to: toNumber,
              type,
              recipient,
              code: waResult.code,
            },
          },
        })
        .catch(() => undefined);
    }

    // ─── Fallback 1: Send via SMS if WhatsApp failed ───────────────
    if (!waMessageId && config.MESSAGEBIRD_API_KEY) {
      job.log(`WhatsApp failed for ${recipient} — falling back to SMS`);

      const smsText = messageText.length > 700
        ? messageText.substring(0, 697) + "..."
        : messageText;

      const smsSent = await sendSms(toNumber, smsText);
      if (smsSent) {
        waMessageId = "sms-fallback";
        notificationChannel = "sms";
        job.log(`SMS fallback sent to ${toNumber}`);
      } else {
        job.log(`SMS fallback also failed for ${toNumber}`);
      }
    }

    // ─── Fallback 2: Send via Email if WhatsApp + SMS both failed ──
    if (!waMessageId && recipient === "owner" && client?.email) {
      job.log(`WhatsApp+SMS failed for owner — falling back to email`);

      const emailSent = await sendEmail({
        to: client.email,
        subject: `[Converza] ${type.replace(/_/g, " ")}`,
        text: messageText,
      });
      if (emailSent) {
        waMessageId = "email-fallback";
        notificationChannel = "email";
        job.log(`Email fallback sent to ${client.email}`);
      }
    }

    // Create notification record
    if (recipient === "customer") {
      await prisma.customerNotification.create({
        data: {
          leadId,
          type: notificationType,
          channel: notificationChannel,
          message: messageText,
          status: waMessageId ? "sent" : "failed",
          waMessageId: waMessageId || undefined,
          sentAt: new Date(),
        },
      });

      // Mark call as customer notified
      await prisma.call.updateMany({
        where: { leadId, customerNotified: false },
        data: { customerNotified: true },
      });
    } else {
      await prisma.ownerNotification.create({
        data: {
          clientId,
          bookingId: bookingId || undefined,
          leadId: leadId || undefined,
          type: notificationType,
          message: messageText,
          status: waMessageId ? "sent" : "failed",
          waMessageId: waMessageId || undefined,
          sentAt: new Date(),
        },
      });

      // Mark call as owner notified
      await prisma.call.updateMany({
        where: { leadId, ownerNotified: false },
        data: { ownerNotified: true },
      });
    }

    return { waMessageId, type: notificationType, recipient };
  },
  {
    connection: { url: config.REDIS_URL, ...getSharedRedisOptions() },
    stalledInterval: 2 * 60 * 1000,
    concurrency: 5,
    lockDuration: 30000,
  }
);

notificationWorker.on("failed", (job, error) => {
  logger.error({ jobId: job?.id, err: error.message }, "Notification worker job failed");
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  await notificationWorker.close();
  process.exit(0);
});

process.on("SIGINT", async () => {
  await notificationWorker.close();
  process.exit(0);
});

export default notificationWorker;
