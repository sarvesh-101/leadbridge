# Converza / LeadBridge — working state (do not treat as permanent)

This file is a scratch reference for what needs to survive a laptop crash or be resumed
across sessions. For the dated log and the official 6-step go-live sequence, see
`DAILY-WORK.md`.

## Current step (as of this session)

Step 3 is the live acceptance test: one lead goes end-to-end in production.
Status: queued and partially verified — the queue lifecycle (delayed → completed, and
the out-of-window re-queue) is proven, but the actual dial at 09:00-09:30 IST is still
pending (that's on you answering the phone, not on code).

## What's done

- Admin fixes shipped (9 defects, regression tests, deploy verified live).
- Redis live on Render Key Value (`REDIS_URL`); health checks green; `/admin/queues/stats` available.
- Notification-worker bug fixed (owner notifications without a lead used to be undeliverable).
- One lead queued end-to-end in production: `Gs Techno` sandbox, lead `cmx85yalh00047suvjmji1eyt`
  (phone +919892265916, status PENDING, source "Manual Test", no dedupe).
- Call queue proved the 10-minute first-call gate, then the out-of-window re-queue
  (completed:1 + delayed:1 confirms the deferral worked — no 5 am dial).
- WhatsApp visibility fix landed and pushed (so the next failure is visible in the DB,
  not lost): `sendTextMessageWithResult()`, AuditLog rows for send failures and
  delivery-failed statuses, delivery-status persistence in the webhook.

## What's blocked / on hold

- WhatsApp message delivery: stalled on the Meta side + on your side.
  - Business number `+91 72088 55916` ("LeadBridge"): `code_verification_status: EXPIRED`,
    `name_status: PENDING_REVIEW`, `quality_rating: UNKNOWN`, `is_official_business_account: false`.
    Until code_verification_status becomes VERIFIED and the name is approved, outbound sends are
    accepted-then-dropped (wamid returned, no delivery). This is Meta/Business-Manager work.
    You (or whoever has BM access) finish phone verification in WhatsApp Manager and get the
    display name approved. Until then, automated WhatsApp from the app will keep failing silently.
  - Receiving number `+917045525531` (yours): not re-charged in 60-90 days, so its WhatsApp
    connectivity is unconfirmed. Re-charge that first, then come back for the delivery proof.
  - The clean test of this leg (after re-charge + verification): retry the queued ACCOUNT_SUSPENDED
    owner notification so the owner actually receives "To finish activating your PRO subscription,
    complete your payment…" on +917045525531, then read ownerNotification (sent→delivered/read)
    and any WHATSAPP_DELIVERY_FAILED AuditLog row for the reason.
  - The fix just shipped does NOT fix this — it only makes failures visible. The Meta-side fix is
    still on you.

- Step 3 dial (09:00-09:30 IST): queued to `+919892265916`. You answer the phone. If that number
  isn't one you'll answer, tell me before 09:00 and I'll re-queue to a number unused in the last
  30 days. (All 12 historical leads on this account are NO_ANSWER — not yet one ever connected.)

## What comes next (after the dial, in order)

1. Revert Gs Techno from TRIAL back to PAST_DUE with original trialEndsAt (so a sandbox account
   never counts as live MRR).
2. Step 4: clear test accounts by explicit ids (skip the stale `scripts/cleanup-test-clients.ts`
   — it matches none of the 12 real accounts). Keep one sandbox account.
3. Step 5: first real Razorpay customer through the live checkout (trial → mandate → first charge →
   webhook → invoice). Budget for the first checkout breaking.
4. Step 6: rotate credentials and do the browser visual pass.
   - Rotate admin password, Supabase password, EMAIL_WEBHOOK_SECRET.
   - Revoke the live GitHub PAT that's sitting in this chat (the one used to push).
   - Browser visual pass over admin pages.

## What a next session should start from

Re-read `DAILY-WORK.md` for the dated log and the ⏭ NEXT UP plan. This file is only a
handoff scratch — drop it when the real log catches up.

## Tl;dr of the remaining WhatsApp item (for when you come back)

Pending:
- Re-charge +917045525531.
- In Meta Business Manager → WhatsApp Manager, finish verifying +91 72088 55916 (get
  code_verification_status → VERIFIED) and approve the display name (name_status → APPROVED).
- Then retry the queued ACCOUNT_SUSSED owner notification and read the DB state to confirm
  delivery (or read the WHATSAPP_DELIVERY_FAILED AuditLog row with the Meta code).
- The code is already in place to read that — it's just not deployed to a point where it can
  actually prove a successful delivery, because the business number is still unverified.
