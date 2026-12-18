import { z } from "zod";
import dotenv from "dotenv";
dotenv.config();

const envSchema = z.object({
  // App
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  FRONTEND_URL: z.string().default("http://localhost:3001"),
  // Public base URL for inbound webhooks (e.g. ngrok https://xxxx.ngrok-free.app).
  // Used to build the Omnidimension call-events webhook URL that gets registered
  // on AI agents. When empty, the request's own protocol/hostname is used (which
  // is unreliable behind a proxy, so ALWAYS set this for real call cost tracking).
  WEBHOOK_URL: z.string().optional(),

  // Demo Mode — run without external APIs for investor demos
  DEMO_MODE: z.string().transform((v) => v === "true").default("false"),
  // V2 (T6): public "call me now" demo funnel.
  DEMO_DAILY_CAP: z.coerce.number().int().default(50),
  DEMO_CLIENT_ID: z.string().optional(),   // client record whose agent receives demo calls
  DEMO_OTP_REQUIRED: z.string().transform((v) => v === "true").default("true"),
  // Dedicated demo agent (T6). When empty the demo falls back to the platform
  // client's agent — never a broker's configured script.
  DEMO_AGENT_ID: z.string().optional(),
  // Captcha (T6). Cloudflare Turnstile or hCaptcha. When neither is set the
  // endpoint requires the honeypot field instead and logs a loud boot warning.
  TURNSTILE_SECRET_KEY: z.string().optional(),
  HCAPTCHA_SECRET_KEY: z.string().optional(),

  // V2 (T5): approved after-hours acknowledgement template. When unset, no
  // business-initiated free-form message is sent (never allowed by WhatsApp).
  WHATSAPP_TEMPLATE_AFTER_HOURS_ACK: z.string().optional(),
  // V2 (T11): approved weekly-report template. Email fallback when unset.
  WHATSAPP_TEMPLATE_WEEKLY_REPORT: z.string().optional(),

  // V2 (T7): founder alert destinations for platform credit events.
  FOUNDER_ALERT_EMAIL: z.string().optional(),
  FOUNDER_ALERT_WHATSAPP: z.string().optional(),
  // V2 (T11): alert when trailing-7-day average platform cost/lead exceeds this.
  COST_PER_LEAD_ALERT_RUPEES: z.coerce.number().default(40),

  // V2 (T14): recording retention. UNSET = never auto-delete (default).
  RECORDING_RETENTION_DAYS: z.coerce.number().int().optional(),

  // V2 (T13): territory auto-release is OFF unless a human enables it.
  TERRITORY_AUTO_RELEASE_ENABLED: z.string().transform((v) => v === "true").default("false"),
  TERRITORY_MIN_MONTHLY_LEADS: z.coerce.number().int().default(30),

  // Customer-facing URLs/emails (never hardcode these in copy).
  SUPPORT_EMAIL: z.string().default("support@converza.tech"),
  SITE_URL: z.string().default("https://converza.tech"),

  // JWT
  JWT_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_EXPIRY: z.string().default("15m"),
  JWT_REFRESH_EXPIRY: z.string().default("30d"),

  // Database
  DATABASE_URL: z.string(),
  DATABASE_URL_PRISMA: z.string().optional(),
  DIRECT_URL: z.string().optional(),

  // Redis
  REDIS_URL: z.string().default("redis://localhost:6379"),

  // ─── Provider Selection ─────────────────────────────────
  PHONE_PROVIDER: z.enum(["twilio", "omnidimension"]).default("omnidimension"),
  VOICE_AI_PROVIDER: z.enum(["omnidimension"]).default("omnidimension"),

  // Omnidimension — AI Voice Agent Platform
  // Required ONLY when DEMO_MODE=false
  OMNIDIM_API_KEY: z.string().default(""),
  // V2 (T7): platform low-credit auto-pause thresholds (minutes).
  // 0 disables auto-pause entirely (call workers then hard-stop per call).
  PLATFORM_PAUSE_MINUTES: z.coerce.number().int().default(0),
  PLATFORM_PAUSE_RESUME_MINUTES: z.coerce.number().int().default(30),
  OMNIDIM_BASE_URL: z.string().default("https://backend.omnidim.io/api/v1"),

  // Default ElevenLabs voice ID for AI agents (Rachel)
  DEFAULT_ELEVENLABS_VOICE_ID: z.string().default("21m00Tcm4TlvDq8ikWAM"),

  // Default Omnidim voice: our org rejects eleven_labs; cartesia is the allowed TTS.
  // "Riya - College Roommate" — the voice of the working production agent 215996.
  DEFAULT_OMNIDIM_VOICE_ID: z.string().default("faf0731e-dfb9-4cfc-8119-259a79b27e12"),

  // Twilio — Direct phone number purchasing (alternative to Omnidimension)
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_VOICE_URL: z.string().optional(),
  TWILIO_SMS_URL: z.string().optional(),


  // LLM Provider (OpenAI-compatible API — works with DeepSeek, OpenRouter, etc.)
  // Used for post-call transcript extraction, WhatsApp chatbot, and script generation.
  // OpenRouter key takes precedence when set (hosts DeepSeek/Qwen/Llama models with one key).
  // Default: deepseek-chat via DeepSeek's official API
  DEEPSEEK_API_KEY: z.string().optional(),
  DEEPSEEK_BASE_URL: z.string().default("https://api.deepseek.com"),
  DEEPSEEK_MODEL: z.string().default("deepseek-chat"),
  OPENROUTER_API_KEY: z.string().optional(),

  // WhatsApp Cloud API — optional in demo mode
  WHATSAPP_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_ID: z.string().optional(),
  WHATSAPP_VERIFY_TOKEN: z.string().optional(),
  WHATSAPP_BUSINESS_ACCOUNT_ID: z.string().optional(),

  // Razorpay
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  RAZORPAY_PLAN_LAUNCH: z.string().optional(),
  RAZORPAY_PLAN_STARTER: z.string().optional(),
  RAZORPAY_PLAN_GROWTH: z.string().optional(),
  RAZORPAY_PLAN_PRO: z.string().optional(),

  // Supabase
  SUPABASE_URL: z.string().optional(),
  SUPABASE_SERVICE_KEY: z.string().optional(),
  SUPABASE_RECORDINGS_BUCKET: z.string().default("call-recordings"),

  // Email (SMTP — works with AWS SES, SendGrid, Gmail, Mailgun, any SMTP provider)
  // Uses Nodemailer. Free tiers: AWS SES (62K/mo), Brevo (300/day), SMTP2GO (1K/mo)
  SMTP_HOST: z.string().default("email-smtp.ap-south-1.amazonaws.com"),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_SECURE: z.coerce.boolean().default(false),
  FROM_EMAIL: z.string().default("noreply@converza.tech"),
  FROM_NAME: z.string().default("Converza"),

  // Seller identity on GST invoices. Legal entity (Meta-verified + Razorpay KYC): GS TECHNO.
  // GSTIN 27AEGPH7840P1ZX (issued; supplied + checksum-verified 2026-09-25): proprietorship,
  // Maharashtra (state code 27) — one GSTIN per state covers all business lines of the same
  // proprietor, incl. SaaS (SAC 9983). Format-validated below; invalid value fails boot fast.
  SELLER_LEGAL_NAME: z.string().default("GS TECHNO"),
  SELLER_ADDRESS: z.string().default(""),
  SELLER_GSTIN: z.string().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, "SELLER_GSTIN must be a 15-character GSTIN (e.g. 27AEGPH7840P1ZX)").optional(),

  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),

  // Facebook Lead Ads (Meta Graph API + leadgen webhook)
  FACEBOOK_APP_ID: z.string().optional(),
  FACEBOOK_APP_SECRET: z.string().optional(),
  FACEBOOK_VERIFY_TOKEN: z.string().optional(),
  FACEBOOK_GRAPH_VERSION: z.string().default("v19.0"),

  // Cron
  CRON_SECRET: z.string().default("change-me-cron-secret"),

  // MessageBird (SMS fallback for WhatsApp)
  MESSAGEBIRD_API_KEY: z.string().optional(),
  SMS_SENDER_ID: z.string().default("CONVERZ"),

  // Encryption (for credential storage at rest)
  // Optional in development; defaults to JWT_SECRET-based derivation if not set
  ENCRYPTION_KEY: z.string().optional(),

  // Error reporting — optional Sentry DSN (https://<publicKey>@<host>/<projectId>)
  // When set, errors are reported to Sentry via the HTTP envelope API.
  SENTRY_DSN: z.string().optional(),

  // ─── Cost Tracking ───────────────────────────────────────
  // How much does the platform pay per minute for OmniDimension calls
  OMNIDIM_COST_PER_MINUTE: z.coerce.number().default(4.6),  // ₹4.6/min (Growth plan pricing)
  // Phone number monthly rental cost — Omnidim +91 number = $5.06/mo (confirmed
  // 2026-09-30 by their support; purchased directly from their platform).
  PHONE_NUMBER_MONTHLY_COST: z.coerce.number().default(430), // ≈₹430/month ($5.06)
  // Platform credit low balance warning threshold (percentage of minutes remaining)
  CREDIT_WARN_THRESHOLD_PERCENT: z.coerce.number().default(20),
  // Average duration per call for cost estimation
  AVG_CALL_DURATION_MINUTES: z.coerce.number().default(2),   // 2 minutes avg

  // Broker credit conversion: how many calls per rupee for offline payments
  BROKER_CALL_PRICE: z.coerce.number().default(70),  // ~₹70/call = ₹35K/500 calls (Growth plan)

  // FIX Round-2 #4: hard monthly call cap for PRO. PLAN_DEFINITIONS.PRO.calls is
  // 999999 ("unlimited"), but the platform pays per-minute while PRO is flat
  // ₹60K/mo — unbounded cost risk. 0 = no cap (dangerous).
  // 2026-08-15 (Phase 2.2 margin analysis, docs/plan-margins.md): lowered from 5000
  // to 2000 — at the old cap, 4-min avg calls (realistic for sales calls) made PRO
  // loss-making (−₹32K/mo). At 2000, worst case (6-min avg) is still ~8% margin.
  // Re-tune after Phase 4.2 real call-duration data.
  PRO_MONTHLY_CALL_CAP: z.coerce.number().default(2000),

  // ─── SMS & Email Forwarding ─────────────────────────────
  // The Twilio number that brokers forward portal SMS to
  FORWARDING_SMS_NUMBER: z.string().optional(),
  // The email address that brokers forward portal emails to
  FORWARDING_EMAIL: z.string().optional(),
  // Catch-all domain for per-broker addresses (leads+<token>@<domain>). Defaults
  // to the domain of FORWARDING_EMAIL, i.e. plus-addressing on the shared
  // mailbox. Set this when the domain has a catch-all (forward.converza.tech).
  FORWARDING_DOMAIN: z.string().optional(),

  // ─── IMAP email ingestion (alternative to an inbound-email webhook) ──
  // Polls a mailbox (e.g. forward@converza.tech or any Gmail with an app
  // password) and runs the same email-forwarding pipeline. Set all of these
  // to enable; the cron is skipped when unset.
  IMAP_HOST: z.string().optional(),
  IMAP_PORT: z.coerce.number().default(993),
  IMAP_USER: z.string().optional(),
  IMAP_PASS: z.string().optional(),
  IMAP_FOLDER: z.string().default("INBOX"),
  IMAP_TLS: z.coerce.boolean().default(true),

  // Free-trial length in days for new signups. One knob for BOTH trial sources:
  // signup trial (auth.ts trialEndsAt) and the STARTER checkout trial
  // (subscription.service.ts trialDays). Outreach promises 30 days — keep code
  // in sync with marketing via this value. Cost exposure is capped regardless:
  // call.worker.ts enforces TRIAL_MAX_CALLS = 50 (~₹460/platform at ₹9.2/call).
  TRIAL_DAYS: z.coerce.number().default(30),

});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = parsed.data;
export type Config = typeof config;

// DPDP Phase 1.3 — the Privacy Policy version that signup consent refers to.
// Bump when the policy at /legal/privacy changes meaningfully (then re-consent
// existing brokers in Settings → Privacy & Data).
export const PRIVACY_POLICY_VERSION = "1.0";
