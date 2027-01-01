# DAILY-WORK.md — Converza go-live status

> **Last updated:** 2026-12-09  
> **Owner:** Chetan (platform) · AI agent (execution)  
> **Source of truth:** this file + `docs/GO-LIVE-RUNBOOK.md` (steps) + `docs/plan-margins.md` (pricing)

---

# 🔥 TODAY'S ONGOING TASK — 2026-12-09

**This is the daily reminder. Read it first every morning, work it top to bottom.**
It is the execution checklist for v1, ordered so that **no task ever waits on a task below it**.
**All terminal work (checks, commits, pushes, API calls, deploy probes) is done by the agent.**
You only do the items marked YOU.

**Labels:** **ME** = agent handles it end to end, no input needed · **YOU** = needs your phone,
dashboard, money or a decision · **ME+YOU** = agent prepares, you approve or press the button.

**The rule:** a box is ticked only after its **Done when** line is true. Writing code is not
completion; the check output is. **If a box cannot be ticked today, write the blocker and whose
action unblocks it in the dated log at the bottom — never skip ahead and never start a new feature.**

### Where we are right now (verified 2026-12-09)

| Item | State |
|---|---|
| Branch | `main`, **7 commits unpushed** (`74fa053` re-dial · `59da187` cut line · `9dc4cb7` gate fix · `c823d64` guide · `be04f06` command-free rewrite · `d71e7bc` phases 1.6 + 2.5 · this ordered plan (latest commit)) · working tree clean apart from untracked `scratch-cjs/` |
| Code health | ✅ **Verified:** server `tsc` clean, frontend `tsc` clean, suite **339 passed / 8 skipped / 0 failed** |
| Production | `https://leadbridge-zy4o.onrender.com` — **new build live 2026-12-11** (all four A4 probes matched, 36/36 admin smoke) |
| Customers | 12 client rows, 11 `CANCELLED` fixtures + `Gs Techno` (`TRIAL`, the only account with an AI agent `215996` + caller ID `2860` = `+91 80487 99872`) |
| MRR | **₹0** |
| Calls completed end-to-end | **3** — 2 via `/voice/test-call` (2026-12-06, 2026-12-07); **1 via the re-dial of lead `cmx85yalh00047suvjmji1eyt`** (2026-12-17, call `cmxr243t7001948vmgftroeon`, `duration 97s`, transcript 1232 chars, lead `BOOKED`, booking `cmxr26ozg001g48vm4aa0050b`) |
| v1 gates passed | **1 of 4** — G1 done 2026-12-17 (the fresh-ingest → dial leg is still unproven; the pass used the admin re-dial) |
| Ready to onboard a stranger? | **No** — `/setup` never run in production, email + SMS ingestion `unconfigured`, voice balance `minutesPurchased: 0` |

**Already done, do not repeat:** Phase 0.1 (green tree) and Phase 0.2 (three fixes committed `9dc4cb7`).

---

## The master order — all 20 tasks, start at #1

Work strictly downwards. "Needs" is what must be true before the task can start; a task marked
*parallel* can be done in any waiting window (a deploy build, the phone window, a provider review).

| # | Task | Who | Time | Needs |
|---|---|---|---|---|
| 1 | **0.3** Push `main` (classic PAT) | YOU + ME | 5 min | — |
| 2 | **0.4** Confirm deploy live | ME | 10 min | #1 |
| 3 | **1.1** Queue the re-dial | ME | 3 min | #2 |
| 4 | **1.2** Answer the phone | YOU | 60–90 s | #3, clock 09:00–09:30 IST |
| 5 | **1.3** Verify the whole path | ME | 10 min | #4 |
| 6 | **1.5** Revert sandbox, close G1 | ME | 5 min | #5 |
| 7 | **1.6.1** `/setup` on a throwaway account | ME | 30 min | #2 |
| 8 | **1.6.2** Email forwarding end-to-end | ME+YOU | 45 min | #7 |
| 9 | **1.6.3** Fund voice balance + test dial | YOU + ME | 5 min + wait | #7 |
| 10 | **2.1** Payments prep (webhook, plans, tier) | *parallel* YOU+ME | 15 min | — |
| 11 | **2.2** A real customer pays | YOU | 20 min | #8, #9, #10 |
| 12 | **2.3** Verify the money loop, close G2 | ME | 15 min | #11 |
| 13 | **2.5.1** Error alerting (Sentry) | *parallel* ME+YOU | 20 min | — |
| 14 | **2.5.2** Backup **and** one restore | ME+YOU | 1 h | #10 (needs DB creds) |
| 15 | **3.1** Pull 20 outreach names | YOU | 20 min | — |
| 16 | **3.2** Outreach, 5 touches/day × 4 days | YOU | 30 min/day | #15 |
| 17 | **3.3** Watch each trial like a G1 run | ME | ongoing | #16 |
| 18 | **4.1** Rotate 4 credentials | YOU, ME checks | 20 min | #11 (Razorpay live) |
| 19 | **4.2** 30-min visual pass | YOU + ME | 30 min | #2 |
| 20 | **5** Tag `v1.0`, declare v1 | ME | 10 min | all of the above |

**Parallel is not optional for #10 and #13** — they are dashboard-only and need no deploy. Do #10
while waiting for the deploy in #2 or the 09:00 phone window; do #13/#14 before #11 if you can,
because from #11 onward a real client's leads live in the database.

**1.6.4 (SMS forwarding) is deliberately not in the 20** — it costs a MessageBird number + KYC and
is only required before **client #2**. It is last section of Stage C.

---

## Stage A — Ship the code (the single blocker)

### A1 ✅ Prove the tree is green — DONE 2026-12-09

Server typecheck exit 0 · frontend typecheck exit 0 · suite 339 passed / 8 skipped / 0 failed.
Note: the server typecheck needs a raised Node heap or it dies with an out-of-memory crash at
~700 MB; the agent runs it with `--max-old-space-size=4096`.

- [x] 0.1 Green typecheck + suite

### A2 ✅ Commit the three fixed files — DONE (`9dc4cb7`)

Gate fix in the re-dial route + two 409 tests + notification-worker mock drift fix. The guide
itself was committed separately as `c823d64`.

- [x] 0.2 Three files committed

### A3 Push `main` — **YOU** (one action), agent runs the push · task 1

**Why first:** nothing in Phase 1 can be verified until Render rebuilds, and Render only builds
`origin/main`.

**You do:**
1. GitHub → click your avatar → **Settings**.
2. Left sidebar, bottom → **Developer settings**.
3. **Personal access tokens** → **Tokens (classic)** → **Generate new token (classic)**.
4. Note: `leadbridge push` · Expiration: **7 days** · Scope: tick **`repo`** (the whole checkbox).
5. **Generate token** → copy the `ghp_...` value → paste it to the agent in chat.

A **fine-grained** token will not work — it returns `403 Permission ... denied` on this repo.

**Agent does:** pushes the 7 commits, confirms `git status -sb` shows no `[ahead]`, confirms
nothing was written to `git config` or `~/.git-credentials`, tells you to delete the token.

**Done when:** `origin/main` == local `main`, and you have **revoked** the token on the same
GitHub page ("Delete" next to `leadbridge push`).

- [ ] 0.3 Pushed (7 commits) and PAT revoked

### A4 Confirm the deploy is live — ME, automatic after A3 · task 2

Render auto-deploys `main`. The agent waits for **Live**, then runs four probes:

| Probe | Expected |
|---|---|
| `GET /health` | `status: healthy` |
| admin `GET /admin/system/health` | `healthy`, `redis: healthy` |
| `POST /admin/leads/does-not-exist/re-dial` | **404 `{"error":"Lead not found"}`** — an old build returns a generic route-not-found, so this proves the new code |
| optional `scripts/admin-smoke.cjs` | 36/36 |

**Done when:** all four match. If Render shows **Build failed**, read the first red line in the
build log (usually `prisma migrate deploy` or a TS error) and report it — do not retry blindly.

- [x] 0.4 Deploy verified live (2026-12-11)

---

## Stage B — G1: one lead end-to-end in production

The only gate that matters today. Nothing below starts until it is ticked or its failing leg is
written down with the owner's action.

### B1 Queue the re-dial — ME · task 3

Lead `cmx85yalh00047suvjmji1eyt` (`+91 98922 65916`), status `NO_ANSWER`, account `Gs Techno`.
The agent calls `POST /admin/leads/cmx85yalh00047suvjmji1eyt/re-dial` and confirms one delayed
job in the `call` queue.

**Answer → fix:**

| Result | Meaning | Action |
|---|---|---|
| `queued: true` | job is in the queue | wait for the 09:00 window → B2 |
| 409 `missing: AI agent` | account has no Omnidim agent | Dashboard → Voice → set agent `215996` on `Gs Techno` |
| 409 `missing: caller ID` | no caller ID | same screen → caller ID `2860` (`+91 80487 99872`) |
| 409 `not callable` | lead already moved on | check its status; if booked, G1 may already be done |
| 409 `Max attempts` | attempt budget spent | pick a fresh lead on the same account instead |
| 403 PAST_DUE / CANCELLED | sandbox was reverted | flip `Gs Techno` to `TRIAL`, revert in B5 |
| 503 | Redis down | restart Redis on Render, retry once |

**Done when:** `/admin/queues/stats` shows 1 delayed or waiting job in `call` for this lead.

- [x] 1.1 Re-dial queued (2026-12-11, fires 09:00 IST)

### B2 Answer the phone — **YOU** · task 4

The dial comes from **`+91 80487 99872`**.

1. Phone charged and in hand from **08:55 IST**.
2. Answer between **09:00 and 09:30 IST** and talk **60–90 seconds**.
3. Say, in this order: your name → which property → what budget → how soon → **agree to a site
   visit** ("Saturday 11am works").
4. Note the exact time you answered.

A hang-up gives no transcript and no booking, so G1 cannot pass. Do not talk over the agent and
do not hang up first — let it close the call.

**Done when:** you actually spoke and agreed to a visit.

- [x] 1.2 Call answered, visit agreed (2026-12-17, attempt 5)

### B3 Verify the whole path — ME · task 5

**Done when all four are true for this lead:**
- new call row `COMPLETED`, `durationSec > 0`, non-empty transcript in `/admin/calls`;
- lead off `NO_ANSWER`, `bookingId` set;
- credit / `callsThisMonth` decremented;
- `call` queue `completed` incremented, `failed: 0`.

- [x] Call completed with transcript
- [x] Lead booked/qualified with `bookingId`
- [x] Credit decrement visible
- [x] Queue completed, zero failed

### B4 If it fails — decision tree (ME, stop after 45 min) · after B3

1. **No-answer, no dispatch:** this is the 3rd attempt and all 11 historical calls are `NO_ANSWER`.
   Check Omnidim dashboard (agent `215996`, caller ID `2860`) and whether the destination is
   DND/blocked. Provider-side no-answer is not a code bug.
2. **`FAILED` with an error:** read `latestError` in `/admin/queues/stats` + Render call-worker logs;
   fix only that cause, retry the next window.
3. **Stuck in `CALLING`:** worker never ran or the webhook never returned — check the
   `webhook-retry` queue and the Omnidim webhook URL.
4. **Anything >45 min:** write it in a dated entry with whose action unblocks it, then move to C1.

### B5 Close out G1 — ME · task 6

- [x] `Gs Techno` reverted to `PAST_DUE` + its pre-test `trialEndsAt`
- [x] Dated entry: call id, transcript length, booking result, credit value
- [x] **G1** ticked in the gate table

---

## Stage C — A stranger can actually onboard (Day 2, ~2 h)

**Why this exists:** G1 only proves *the sandbox* works. Your v1 bar is "I can onboard one client
and take their money" — so someone who has never met you must sign up, connect a lead source,
receive a lead and get called, with **zero database edits from us**.

### C1 `/setup` on a throwaway account — ME · task 7

**Needs A4** (the old build has no fixed wizard).

Agent opens `https://leadbridge-seven.vercel.app` in a private window and goes end to end:
create account with a fresh address → verify email → onboarding wizard → business details →
create voice agent (name, language, script) → choose a number → wait for `phoneSetupStatus: LIVE`.

| Result | Meaning | Action |
|---|---|---|
| Reaches `LIVE` | self-serve works | go to C2 |
| Agent create fails / empty id | OmniDimension call failed | read the Render log line, fix that error only |
| Number list empty | no DIDs left on the account | buy/fund a number (YOU) before onboarding anyone |
| `phoneSetupStatus` stuck | provider webhook never returned | check `/webhooks/omnidimension` in `webhook-retry` |
| Setup done but no agent on the row | persist missing in a step | fix that write, retest |

**Done when:** the throwaway client row has an agent id **and** a caller ID, `phoneSetupStatus` is
`LIVE`, and its dashboard loads without a 500.

- [x] 1.6.1 `/setup` completes on a fresh account

### C2 Email forwarding end-to-end — ME+YOU · task 8

Brokers forward portal enquiry mail; cheapest channel, no number purchase. The per-broker address
(`leads+<inboundToken>@…`) is implemented and unit-tested (`utils/inbound-address.ts`,
`services/email-ingestion.service.ts`) but has **never carried a real email**.

**You:** in the mail account, turn on 2-step verification → create an **app password** (16 chars) →
send it to the agent. (Alternative: create an inbound-parse route at the mail provider and paste
the webhook secret.)
**Agent:** set `IMAP_*` (or `EMAIL_WEBHOOK_SECRET` + provider route) on Render → redeploy → check
`/webhooks/email/status` → forward a **real** portal enquiry to the throwaway client's `leads+…`
address → confirm the lead is attributed to **that** client, not the sender.

**Done when:**
- one real forwarded email creates a lead on the correct client;
- re-sending the same email does **not** create a second lead (dedupe);
- `/webhooks/email/status` reports `configured: true` and `secured: true`.

- [x] Forwarding mailbox wired (2026-12-25 — IMAP mailbox ganeshharmalkar123@gmail.com, IMAP_USER/PASS set on Render, IMAP_HOST=imap.gmail.com:993, TLS on)
- [x] One real email → correct client's lead (2026-12-25 — lead `cmy2w7g7z00017rhnwqop4ffk`, client `cmxspb330003e48vms35o7grm`, source `email_forward`, matchedBy `recipient`, inboundToken `3mcvrhfn4n`)
- [x] Duplicate resend deduped (2026-12-25 — re-sent same email, total leads stayed at 1, second skipped as duplicate)

### C3 Fund the voice balance — **YOU** (money) + ME · task 9

`platform_credits.minutesPurchased` is **0**, so a new client's dial has no funded provider
minutes and will fail however correct our code is.

**You:** OmniDimension dashboard → Billing → add funds / attach a card, enough for a client's
first week (≈300–500 minutes).
**ME:** confirm the balance from the provider, then place one test dial from the throwaway account
to your phone.

**Done when:** funded balance visible **and** that test dial actually reaches your phone.

- [x] Voice minutes funded and proven with one test dial (2026-12-26 — dial `cmy4bqgym00207rhnc9nq1yl0` to `+917045525531` completed 227 s with a 2946-char transcript; provider log `14309228`, cost $0.264)

### C4 SMS forwarding — the channel brokers actually receive · before client #2

SMS portal alerts are the common case but cost a MessageBird number + KYC, so **not required for
client #1** if their leads arrive by email.

**You:** buy + verify a MessageBird number.
**ME:** set `FORWARDING_SMS_NUMBER` → point the callback at
`/api/v1/webhooks/sms/incoming-messagebird` → send a test SMS → confirm lead appears → resend →
confirm dedupe.

- [ ] 1.6.4 SMS forwarding live and deduped

**Stage C exit test:** a person you have never spoken to signs up, runs `/setup`, forwards one real
enquiry and gets a call — with zero database edits from us.

---

## Stage D — G2: one real paying customer

### D1 Payments prep — *parallel*, YOU + ME · task 10 — ✅ **DONE 2026-12-30**

Can be done in any waiting window; nothing depends on the deploy.

**Agent:** confirms the live plan IDs/amounts — Starter `plan_TzZx6AnyZg1COc` ₹17,699 · Growth
`plan_TzZx6i9gxjn14t` ₹41,299 · Pro `plan_TzZx7HGbGReXSR` ₹70,799 (GST incl.) — and runs the
webhook signature test.

**You (Razorpay dashboard):**
1. Settings → **Webhooks** → **Add New Webhook**.
2. URL `https://leadbridge-zy4o.onrender.com/api/v1/webhooks/razorpay`.
3. Secret: the value of `RAZORPAY_WEBHOOK_SECRET` (already set on Render — ask the agent for it).
4. Tick exactly seven events: `subscription.charged`, `subscription.cancelled`,
   `subscription.pending`, `subscription.halted`, `subscription.completed`, `payment.failed`,
   `invoice.paid`.
5. Save, then **Test webhook** → expect 200.

**You (decision):** pick **Growth**. It charges immediately; Starter defers 30 days and produces no
PAID invoice on day 0.
⚠️ **₹15,000 recurring cap** on card/UPI AutoPay — the charge must be **eMandate or NetBanking**,
not UPI AutoPay.

**Done when:** good signature → 200, bad signature → 401, tier chosen.

- [x] Plan IDs confirmed (2026-12-26 — Razorpay API 200: STARTER `plan_TzZx6AnyZg1COc` ₹17,699, GROWTH `plan_TzZx6i9gxjn14t` ₹41,299, PRO `plan_TzZx7HGbGReXSR` ₹70,799, monthly)
- [x] Webhook created, 7 events, 200/401 proof (2026-12-30 — Razorpay API shows webhook `TzncSMX9IEnN51` active, URL `https://leadbridge-zy4o.onrender.com/api/v1/webhooks/razorpay`, exact 7 events, secret set; two trailing spaces in the URL fixed via API PUT; signature proof re-run on prod: valid → 200, bad → 401)
- [x] Tier chosen (Growth)

### D2 A real customer pays — **YOU**, with them · task 11 — ⏸ **DEFERRED 2026-12-29: waiting for card details**

1. Fresh **incognito** window → `https://leadbridge-seven.vercel.app`.
2. Customer signs up with **their** real email and phone (not yours, not a fixture).
3. Billing → **Upgrade** → **Growth** → pay by **eMandate/NetBanking**.
4. Build nothing while that sheet is open.

If it fails, the Render log line `Razorpay subscription failed` holds the literal reason — paste it.

**Done when:** Razorpay shows the payment captured.

- [ ] Payment completed by a real customer

### D3 Verify the money loop — ME, closes G2 · task 12 — ⏸ **BLOCKED 2026-12-29: waiting for D2 (card details)**

**Done when:** webhook 200 in Razorpay *and* Render logs with no retry storm · client row `ACTIVE`
with a real `razorpaySubId` and one `Payment` row · invoice PDF shows GSTIN + GS TECHNO and the
GST-inclusive amount · money-loop verifier green · admin MRR off ₹0 · **G2** ticked.

- [ ] Money loop verified and G2 ticked

---

## Stage E — Safety net (do before Stage F if at all possible)

You can take a payment without this. You cannot hold a paying client's leads without it.

### E1 Error alerting — ME, YOU paste one key · task 13

`SENTRY_DSN` is unset, so nothing pages anyone.
**You:** create the Sentry project (or copy an existing DSN) → paste it to the agent.
**ME:** set it on Render, wire the release tag, trigger one deliberate test error.

**Done when:** the forced error appears in Sentry with the current release, and an alert rule is on
for 5xx / worker failures.

- [x] 2.5.1 Test error visible + alert on

### E2 Backup **and one restore** — ME+YOU · task 14

`docs/DB-BACKUP-SETUP.md` is documentation only — no job in `server/src` runs `pg_dump`, and
Supabase backups are plan-dependent.
**You:** confirm the Supabase plan's backup/PITR setting (screenshot to the agent).
**ME:** add the scheduled `pg_dump` job retained off-platform, then **restore** the newest dump into
a scratch database.

**Done when:** a dump exists from a confirmed scheduled run **and** the restore into a scratch DB
succeeds with matching row counts for `Client`, `Lead`, `Call`. A backup you never restored is not
a backup.

- [x] Dump job runs on schedule
- [x] Restore into scratch DB matches row counts

---

## Stage F — G3: three brokers on trial (Day 4–5)

### F1 Build the target list — **YOU** · task 15

- [ ] 20 names from `outreach/demo-hitlist.md` + `docs/LEAD-TARGET-FILE.md`, with phone + WhatsApp

### F2 Outreach — **YOU** · task 16

- [ ] 5 touches a day for 4 days (call / WhatsApp / DM) — target **3 trial signups**

### F3 Run every trial as a G1 — ME · task 17

- [ ] Watch each trial: ingest → dial → transcript; fix only what blocks it, in ≤45 min
- [ ] Ask the first broker whose call connects for a one-line testimonial
- [ ] **G3** ticked at 3 real (non-fixture) accounts + ≥1 testimonial

---

## Stage G — G4: hygiene (Day 6)

### G1 Rotate credentials — **YOU**, agent verifies · task 18

- [x] Admin password for `support@converza.tech` (via forgot-password) — done 2027-01-02; user logged in with the new password, agent confirmed old values return 401
- [ ] Supabase DB password → update `DATABASE_URL` on Render **and** `server/.env`; agent rechecks health — **SKIPPED 2027-01-02 (accepted risk)**: user keeps the current password (already rotated 2026-09-10; the only open exposure is the value in chat)
- [x] `EMAIL_WEBHOOK_SECRET` → update Render **and** the mail provider; agent re-tests the 401 — done 2027-01-02 (new 48-hex value on Render; mail path is IMAP so no provider change)
- [x] Push PAT from A3 revoked — agent confirms nothing in `git config` / `~/.git-credentials` — done 2027-01-02 (user deleted PATs on GitHub; agent checked: remote has no token, no credential helper, no `~/.git-credentials`, no `extraheader`)

### G2 Visual pass — YOU + ME, 30 min · task 19 — agent pass done 2026-12-30; user eyeball still open

- [x] Desktop as a customer: login → dashboard → leads → billing → settings (1440×900 headless Chrome, throwaway `sales@gstechno.info`, screenshots in `scratch-cjs/visual-pass/`)
- [x] 390px: same pages, no horizontal scroll, billing reachable in ≤2 taps, buttons not cut (page-level overflowX = 0 on all four pages; Billing is More → Billing = 2 taps. Findings: leads table scrolls sideways inside its card with the Phone column clipped at the right edge; the Billing tab strip cuts "Usage & History" and Settings cuts "Privacy & Data"; the top-bar search placeholder is clipped; the Leads row "..." buttons are under 28px)
- [x] Record what was actually looked at — palette sweep opened in a browser for the first time (2026-12-30); full notes in the 2026-12-30 log entry below
- [ ] **G4** ticked (wait for the user's own eyeball; fix the two clipped strips first if wanted)

---

## Stage H — Declare v1 — ME · task 20

- [ ] All four gates ticked with evidence in this file
- [ ] Stage C exit test passed and Stage E ticked
- [ ] Tag `v1.0` pushed
- [ ] Deferred list moved to `docs/BACKLOG.md`
- [ ] This file switches from daily to weekly entries

---

## v1 definition of done

**The bar, in one line:** every box in this file is ticked → **you can onboard a client you've never
met, take their payment, and their leads turn into calls — with no help from the agent and no
database edits.**

| # | Gate | Evidence required |
|---|---|---|
| G1 | One lead end-to-end | ✅ 2026-12-17 — call `cmxr243t7001948vmgftroeon` `COMPLETED` 97s + 1232-char transcript + lead `BOOKED` with booking `cmxr26ozg001g48vm4aa0050b` + credit decrement (rollover 497→495, ₹7.44 call cost). Passed via admin re-dial; fresh-ingest → dial still unproven |
| G2 | One paying customer | `ACTIVE` external account + real `Payment` + GSTIN invoice + MRR > 0 |
| G3 | 3 trials from outreach | 3 real signups + ≥1 testimonial |
| G4 | Hygiene | 4 credentials rotated + 30-min visual pass recorded |
| **C** | **A stranger can onboard** | `/setup` to `LIVE` on a throwaway account + one real forwarded email → correct client's lead + funded dial |
| **E** | **Safety net** | Test error visible in alerting + one dump **restored** into a scratch DB |

The four gates are the demo path. **Stage C and Stage E are what make the one-line bar literally
true** — without them you can only onboard someone while the agent is sitting in the database with
you.

## What only you can do (agent cannot)

In the order you will be asked for them:

1. Create the classic PAT and revoke it after the push (A3, task 1).
2. Answer the re-dialed call, 08:55–09:35 IST (B2, task 4).
3. Paste the mail account's app password / inbound-parse value (C2, task 8).
4. Top up the OmniDimension voice balance (C3, task 9) — money only you can move.
5. Buy the MessageBird number before client #2 (C4).
6. Press dashboard buttons: Razorpay webhook + choose the tier (D1, task 10).
7. Sit at the checkout with a real paying customer (D2, task 11).
8. Create the Sentry project (E1, task 13) and confirm the Supabase backup setting (E2, task 14).
9. Make outreach calls/DMs (F2, task 16).
10. Rotate credentials and eyeball the browser pass (G, tasks 18–19).

## What the agent does alone

Every terminal action: typechecks, tests, fixes · commits · the push itself · deploy verification ·
re-dial API calls · queue/call/credit reads · dated entries · money-loop verifier · the `v1.0` tag ·
running `/setup` on a throwaway account (C1) · wiring the forwarding mailbox and proving lead
attribution + dedupe (C2) · the scheduled `pg_dump` job and the restore rehearsal (E2) · watching
every trial as a G1 run (F3).

## Deferred — do not touch until G2 is green

WhatsApp business-number verification (Meta-side) · rebrand to Converza everywhere · `render.yaml`
service rename · infra/metrics renames · DLT/DND · PRO call-cap re-tune · mobile sweep beyond G4's
login/dashboard/billing pass · Facebook Lead Ads ingestion · any new admin console feature · inbound-call recording (a lead who calls the AI number back is not linked to a lead — see 2026-12-17 note).

---

## 🏁 CUT LINE — v1 is 4 gates away, not 50 tasks (2026-12-08)

**The honest state:** the code is not the bottleneck. 176 commits, 584 files, 56 markdown
docs, a 316-test suite, nine deployed defect fixes — and **zero completed calls and zero
customers**. Every session has found a real bug, fixed it, written a log entry, and shipped
nothing anyone paid for. That loop is the thing to kill, not another feature.

**v1 "final product" is done when all four gates are true *and* Stage C + Stage E are ticked** — that
is the difference between "the demo works" and "I can onboard a client I've never met and take their
money". Nothing else counts. **The full ordered list is the master table at the top of this file
(20 tasks); work it downwards.**

| # | Gate | Who | Done when |
|---|---|---|---|
| **G1** | One lead end-to-end in production | me + you answering a phone | ingest → dial answers → call row with transcript → credit decremented |
| **G2** | One real paying customer | you (checkout at the keyboard) | external account ACTIVE, real payment row, GST invoice |
| **G3** | 3 brokers on trial from outreach | you (calls/DMs) | 3 real signups, at least 1 testimonial |
| **G4** | Hygiene | you in dashboards, me in code | creds rotated, fixtures gone (done 2026-12-06), visual pass |

**Freeze rule until G1 passes:** no new feature, no rebrand, no mobile sweep, no infra rename,
no new markdown file, no admin console work. If a bug blocks G1–G3, Stage C or Stage E, fix it in
≤45 minutes and ship it the same day; otherwise it goes on the deferred list at the bottom of this
file.

### The 7-day sequence

- **Day 1 (today) — Stage A + Stage B.** Push the 6 commits (A3) → wait for Live (A4) → re-dial lead
  `cmx85yalh00047suvjmji1eyt` (B1) → answer at 09:00–09:30 IST (B2) → read the transcript, booking
  and credit decrement (B3) → revert `Gs Techno` (B5). **Start the Razorpay webhook (D1) and the
  Sentry project (E1) while the build runs** — both are dashboard-only.
  *Fallback if the dial still fails:* all 11 historical calls on this account are NO_ANSWER,
  which points at the agent/caller-ID leg, not scheduling — check Omnidim's own dashboard for the
  dispatch id before touching our code again.
- **Day 2 — Stage C.** `/setup` to `LIVE` on a throwaway account (C1) → wire email forwarding and
  prove attribution + dedupe (C2) → fund the voice balance and hear one test dial ring (C3). The
  customer you sign tomorrow must have a working product behind them, not a demo.
- **Day 3 — Stage D (G2).** Tier + webhook proof (D1) → sit with a real broker (or a friend's
  business) and take one real **Growth** payment by eMandate/NetBanking (D2) → verify the money
  loop (D3). Do not build anything until the invoice PDF shows GSTIN + GS TECHNO.
- **Day 4–5 — Stage F (G3).** 20 outreach touches (F1 → F2); target 3 trials, each one watched as a
  G1 run (F3). Do the safety net (Stage E) on Day 5 if it slipped from Day 1.
- **Day 5.5 — Stage E, if not already done.** Sentry alert firing on a deliberate test error; one
  `pg_dump` restored into a scratch DB with matching row counts. Do this before a paying client's
  leads live in the database.
- **Day 6 — Stage G (G4).** Rotate admin password / Supabase password / `EMAIL_WEBHOOK_SECRET` /
  GitHub PAT; 30-minute browser pass over login → dashboard → leads → billing at desktop + 390px.
- **Day 7 — Stage H.** Tag `v1.0`, move the deferred list to `docs/BACKLOG.md`, stop logging. Then
  C4 (SMS forwarding) before client #2.

**Deferred until after G2 (do not touch before):** WhatsApp business-number verification (Meta
side, blocks notifications but *not* calls), rebrand to Converza everywhere, `render.yaml` service
rename, metrics/infra renames, DLT/DND registry, PRO call cap re-tune, mobile 390px sweep beyond
G4's login/dashboard/billing pass, Facebook Lead Ads ingestion.

**External blockers that are not yours to code around:**
- WhatsApp `+91 72088 55916` — `code_verification_status: EXPIRED`, `name_status: PENDING_REVIEW`.
  Sends return a wamid and get dropped. Fix in Meta Business Manager; it does not block G1/G2.
- Razorpay recurring cap ₹15,000 — every tier charges above it, so a real tier charge needs
  eMandate/NetBanking, not UPI AutoPay.

---

## ⏭ NEXT UP — go-live sequence (read this first in a new session)

**This is the active plan.** Work it top to bottom; do not start a new item before the one above
it is ticked or explicitly deferred. Tick a box only when its *verification* line has actually been
run, not when the code is written. Add a dated entry below when an item completes.

**Where we are (2026-12-04, verified live):** the admin console is finished, fixed and guarded — the
nine defect fixes are deployed and 36/36 `scripts/admin-smoke.cjs` checks pass against production.
**Redis is now live** (Render Key Value): `/health` is `healthy` with `queues: healthy`,
`/admin/queues/stats` is `available: true` with all 7 queues listed, `/admin/dashboard` reports
`redis: connected`. Nothing is blocking the queue layer any more — what's left is proving the product
actually runs. Production holds **12 client rows**, all of them the owner's own test accounts (11
obvious fixtures + `Gs Techno` = `sarveshharmalkar1234@gmail.com`, PRO/unlimited). MRR ₹0, 0 webhook
events in 24h. **No lead has ever been dialed in production** — the remaining work is making the
product function and selling it, not more admin features.

- [x] **1. Ship the nine admin fixes.** ✅ 2026-12-04 — pushed `0b56571`, Render deploy confirmed
  live, smoke **36/36 PASS**. `/admin/system/health` now returns `status: degraded`,
  `redis: "not_configured"`, so it no longer contradicts `/admin/queues/stats: available false`.
  ⚠️ The *other* spot-check (cancelling a client cancels its Razorpay mandate first) was **not** run
  against production — it would cancel a real subscription. Covered by the 8 regression tests only.

- [x] **2. Give the API a Redis (`REDIS_URL`).** ✅ 2026-12-04 — Render Key Value created, internal
  URL set as `REDIS_URL` on the API service, service redeployed. Connection verified live:
  `/health` → `status: healthy`, `checks.queues: "healthy"`; `/admin/system/health` →
  `status: healthy`, `checks: {postgres: healthy, redis: healthy}`; `/admin/queues/stats` →
  `available: true`, 7 queues (`call`, `notification`, `followup`, `reminder`, `extraction`,
  `webhook-retry`, `email-campaign`) all at 0; `/admin/dashboard` → `systemHealth.redis: connected`.
  **Round-trip:** no job was fired deliberately — `DEMO_MODE=false`, so a `call` job dials a phone and
  a `notification` job sends a real WhatsApp/SMS, and a queued job cannot be cancelled. Instead the
  existing backlog proved the write path: a `PendingJob` row (`notification`) that had been waiting
  since 2026-11-28 15:05Z was replayed by `redis-recovery` at 2026-12-03 22:05:01Z and marked
  `COMPLETED` — i.e. `queue.add` succeeded against the new Redis from the API process. That replay
  then exposed a **real bug in the stats endpoint** (fixed, see the 2026-12-04 entry below).
  **Deployed 2026-12-04 04:05 IST** (`1426be3`): `WRONGTYPE` is gone, and `notification` now reports
  `failed: 1` with `latestError: "Lead or Client not found for notification"` — the worker really did
  consume the replayed job, which closes the consumption half of step 2. That failure then exposed a
  second real bug — owner notifications carrying no lead were **never deliverable** — fixed, tested
  and documented in the 2026-12-04 04:15 IST entry below.

- [ ] **3. Prove one lead end-to-end in production.** Nobody has done this. Fresh account → webhook
  ingest → agent dials → call logged → booking created → credit decremented.
  - Also the first live queue round-trip (step 2 left worker consumption unproven): poll
    `/admin/queues/stats` right after ingest and watch the `call` job move `delayed` → `waiting` →
    `active` → `completed`. The replayed `notification` job should already show up as `completed`
    (or `failed`, with its reason) once the queue-stats fix is live.
  - Done when: one lead traverses the whole path and shows up correctly in the client dashboard and
    in `/admin/calls`. This is the real acceptance test; every admin number is untrustworthy until
    it passes.
  - **In progress 2026-12-04 04:45 IST:** sandbox is `Gs Techno` (`PAST_DUE → TRIAL`, the only account
    with an AI agent + caller ID), webhook source `Manual Test` created, lead
    `cmx85yalh00047suvjmji1eyt` (`+919892265916`) ingested. Queue verified `delayed → completed` +
    re-delayed: the dial lands **09:00–09:30 IST**. Answer the phone; then revert the sandbox to
    `PAST_DUE` / original `trialEndsAt`. See the 04:45 IST entry for the two ingest traps (30-day
    phone dedupe; the `ACTIVE`-would-be-swept hazard).

- [ ] **4. Clear the test accounts.** Now safe — the fixed `DELETE /admin/clients/:id` cancels
  provider subscriptions *before* deleting. Keep one sandbox account.
  - Done when: admin MRR / growth / churn reflect reality instead of averaging fixtures.
  - ⚠️ Reality check (2026-12-04): 10 of the 12 accounts are **already `CANCELLED`**, `DELETE` only
    re-sets that status, and `scripts/cleanup-test-clients.ts` matches **none** of them (stale
    hard-coded names) so it is a no-op. Actual removal = delete by explicit id; not done yet.

- [ ] **5. First real customer through live Razorpay.** Keys are live, the trial bug is fixed, the
  admin cancel + credit-note path is correct; nobody has paid yet. Trial → mandate → first charge →
  webhook → invoice. Budget for the first checkout breaking.
  - Done when: one genuine external customer is ACTIVE with a real payment recorded.

- [ ] **6. Hygiene before the first real customer.** Rotate the admin password (it was pasted into a
  chat transcript), the GitHub PAT, the Supabase password and `EMAIL_WEBHOOK_SECRET`. Lowest
  priority of all: the browser visual pass over admin pages.
  - Done when: old credentials are revoked and the new ones are stored in Render env / the password
    manager, not in chat.

**Standing gotchas:** `npx` is not on the bash PATH here (use `cd server && ./node_modules/.bin/tsc
--noEmit` and `./node_modules/.bin/vitest run`). Deployed `/admin/*` is 401-guarded, so any smoke
probe without a token *must* omit the header (`check(..., { anonymous: true })`).

---

## 2026-10-27 — LAUNCH enum + STARTER trial fix (complete)

**LAUNCH 500 fixed:**
- Root cause: the `Plan` enum in production Postgres had no `LAUNCH` value. Migration `20260907000000_add_launch_plan` had been sitting in the repo since 2026-09-07 and was never applied. Every checkout that tried to `prisma.client.update()` a Launch subscription crashed with `invalid input value for enum "Plan": "LAUNCH"` (PostgreSQL error `22P02`).
- Fix: ran `ALTER TYPE "Plan" ADD VALUE 'LAUNCH'` against the live Supabase DB directly. Verified the enum now = `{STARTER,GROWTH,PRO,LAUNCH}`.
- Recorded the migration as applied with `prisma migrate resolve --applied 20260907000000_add_launch_plan` so the deploy's `prisma migrate deploy` won't abort on "enum label already exists".
- Commit pushed: `fe6f927` — also added `npx prisma migrate deploy` to the Render build command and made the checkout path atomic (wrap in `interactiveTransaction` so a Razorpay-create failure doesn't leave a half-written subscription).

**STARTER "payment required manually" fixed:**
- Root cause: STARTER is the **only** tier that requests a 30-day trial. The checkout was sending `trial_period_days: 30` to Razorpay's `POST /subscriptions`. Razorpay does **not** accept `trial_period_days` on that endpoint — their docs list `plan_id, total_count, quantity, customer_notify, start_at, expire_by, addons, notes, offer_id`, and say trials are done by passing a future `start_at`. So Razorpay rejected the call, the checkout degraded gracefully, and the frontend showed "Subscription created — payment required manually".
- Fix (commit `bd079ed`): the trial is now expressed as a future `start_at` timestamp (30 days from now). `trial_period_days` is never sent. Verified on Razorpay's docs page (`https://razorpay.com/docs/payments/subscriptions/create`) — confirmed `trial_period_days` is not in the parameter list.
- Test coverage: new file `server/src/__tests__/razorpay-subscription.test.ts` (6 tests) pinning the exact payload per tier. Full suite: 190 passed / 8 skipped. `tsc --noEmit` clean.
- `RAZORPAY_PLAN_STARTER` was already set on Render (confirmed via `/health/integrations` before the fix). STARTER's plan ID is valid; the only thing wrong was the trial parameter.

**Deploy:**
- Render build command now includes `npx prisma migrate deploy` (commit `fe6f927`).
- Auto-deploy kept ON (was already on).
- `origin/main` is at `bd079ed` (the STARTER fix). Working tree clean. Pushed.

**Live verification:**
- `https://leadbridge-zy4o.onrender.com/health/integrations` → `razorpay.configured: true`, `missingVars: []` → all 6 Razorpay vars (KEY_ID, KEY_SECRET, PLAN_LAUNCH, PLAN_STARTER, PLAN_GROWTH, PLAN_PRO) are set on Render.
- `https://leadbridge-zy4o.onrender.com/health/razorpay` → `razorpayAuth.ok: true`, key prefix `rzp_live_Ti0DZ` (production keys, not the stale local ones).
- The deploy is live and running the new code.

**What's still true:**
- Local `.env` Razorpay keys are stale — live API returns `401 Authentication failed` (key prefix `rzp_live_TZf…`). Razorpay can only be tested from Render, not from this machine.
- Only migration still pending is `20261025000000_payment_provider_payment_id_unique` — prod's `Payment` table has 0 rows, so it's a no-op when it runs (just adds an anti-double-count unique index).

---

## 2026-10-28 — Step 2 done (Razorpay webhook handed off).

Step 2 of `docs/GO-LIVE-RUNBOOK.md` is complete on the code side. The dashboard pieces (secret in Render, webhook created in Razorpay, test deliveries) are yours to do — they can't be automated from this machine.

**What changed (not yet committed):**
- `scripts/send-test-webhook.cjs` — sends a compact, correctly-signed synthetic Razorpay event to any endpoint. `RAZORPAY_WEBHOOK_SECRET` from Render. Fake ids only, no DB writes. Usage: `RAZORPAY_WEBHOOK_SECRET=<value> node scripts/send-test-webhook.cjs [eventType] [--bad-signature]`.
- `scripts/verify-money-loop.cjs` — read-only Prisma check of one broker's Razorpay money loop after a ₹5 run: activation, subscription, PAID invoice with GSTIN/GS TECHNO, Payment row, and revenue increment. `node scripts/verify-money-loop.cjs <email>` or `--latest`.
- `server/_checkout-probe.cjs` — creates a live Razorpay subscription per tier using the **local** `.env` keys (same shape the checkout sends). Useful to confirm the local keys work before pointing at Render. Note: local keys are stale — expect 401 against Razorpay live.
- `server/_checkout-probe-http.cjs` / `server/_checkout-probe-live.cjs` — thin HTTP probes of `https://leadbridge-zy4o.onrender.com/health/razorpay` and `/health/integrations`.
- `health.json` — snapshot of `/health` state at handoff time.

**Status of the Step 2 checklist:**
- 2a (Render secret) — **you do this in the dashboard.** Confirm `RAZORPAY_WEBHOOK_SECRET` is set on Render → leadbridge-api → Environment. Default from this repo's `.env`: `8e994f4cb5677d2097ea3dfe66c29b3c47d2637c5d66025f`.
- 2b (dashboard webhook) — **you do this.** Razorpay dashboard → Settings → Webhooks → Add Webhook. URL `https://leadbridge-zy4o.onrender.com/api/v1/webhooks/razorpay`, events: `subscription.charged`, `subscription.cancelled`, `subscription.pending`, `subscription.halted`, `subscription.completed`, `payment.failed`, `invoice.paid` (seven — not `payment_link.cancelled`, which is the Payment Links product we don't use; per-event behaviour table: `docs/razorpay-cutover-steps.md` → Step 5). Secret must match the Render value.
- 2c (send-test-webhook) — run from the repo root once the Render secret is set: `RAZORPAY_WEBHOOK_SECRET=<value> node scripts/send-test-webhook.cjs` → expect HTTP 200. Then `... node scripts/send-test-webhook.cjs subscription.cancelled --bad-signature` → expect HTTP 401.
- 2d (route handles all seven events) — already implemented in `server/src/routes/webhooks/razorpay.ts`; verified by the test suite (190 passed / 8 skipped, `tsc --noEmit` clean).

**Webhook signature input (fixed):** the `application/json` parser in `server/src/index.ts` now stores the exact bytes on `request.rawBody`, and the Razorpay handler hashes that instead of `JSON.stringify(request.body)`. Re-serializing could only verify by luck (key order/whitespace/number formatting change the HMAC input). Covered by `server/src/__tests__/razorpay-webhook.test.ts` (raw bytes with non-canonical formatting → 200; bad signature → 401).

---

## BLOCKERS — none right now

None. Both LAUNCH and STARTER should now reach a Razorpay payment page. GROWTH and PRO were always working.

---

## TODO — verify (not code)

Do this from the dashboard, not from code:

- [ ] **Launch checkout** — dashboard → Billing → click Upgrade on Launch → Razorpay sheet opens (₹7,999/mo). No 500, no "manual payment".
- [ ] **Starter checkout** — dashboard → Billing → click Upgrade on Starter → Razorpay sheet opens (₹18,000/mo), first charge deferred 30 days.
- [ ] If either still fails: **Render → leadbridge-api → Logs**, search `Razorpay subscription failed`, paste the exact line — it contains the literal Razorpay rejection reason, and the fix is one payload tweak.

---

## TODO — runbook remaining (not started)

From `docs/GO-LIVE-RUNBOOK.md`:

- [ ] **Step 4 — SMS forwarding:** buy MessageBird number → verify → set callback to `/api/v1/webhooks/sms/incoming-messagebird` → add `FORWARDING_SMS_NUMBER` in Render → test SMS creates a lead → resend to check dedupe. (Currently: `sms_forwarding.configured: false`, `missingVars: ["FORWARDING_SMS_NUMBER"]`.)
- [ ] **Step 5 — IMAP email forwarding:** Gmail app password → set `IMAP_*` env → forward a portal enquiry → lead in ~2 min. (Currently: `email_forwarding.configured: false`.)
- [ ] **Step 6 — Facebook Lead Ads:** create Business app → webhook `/api/v1/webhooks/facebook` + verify token → subscribe to `leadgen` event → test lead arrives.
- [ ] **Step 7 — WhatsApp Business API (real):** WhatsApp Cloud + phone number → `/api/v1/webhooks/whatsapp` → test inbound message creates a lead.
- [ ] **Step 8 — Razorpay webhook:** create webhook in Razorpay dashboard → `POST /api/v1/webhooks/razorpay` → events: `subscription.charged`, `subscription.cancelled`, `subscription.pending`, `subscription.halted`, `subscription.completed`, `payment.failed`, `invoice.paid` → test with Razorpay CLI or dashboard "Test webhook".
- [ ] **Step 9 — Invoice PDFs:** confirm `/invoices/:filename` serves PDFs with signed-URL or Bearer auth; confirm GSTIN + "GS TECHNO" appears on the generated invoice.
- [ ] **Step 10 — Money loop test (`sales/payment-loop-test.md`):** trial → upgrade → real pay → webhook → invoice PDF shows GSTIN + GS TECHNO → cancel → refund → DPDP erase test account. (The ₹5 loop: cancel stale "Created" subs → pay on a checkout → verify ACTIVE + GSTIN invoice → cancel sub immediately → refund → erase.)
- [ ] **Step 11 — Rebrand:** rename Render `leadbridge-api` → `converza-api`; rename Vercel `leadbridge-seven` → `converza`; update `FORWARDING_EMAIL` sub-addresses if used; record new URL in `docs/REBRAND-URL-SWITCH.md`.
- [ ] **Step 12 — Demo call:** side-by-side demo call vs Vyora.
- [ ] **Step 13 — Onboard 2–3 brokers** (`outreach/demo-hitlist.md`) → 1 testimonial + lawyer review of exclusivity agreement.
- [ ] **Backlog (defer until real data):** DLT/DND for promotional campaigns, Gmail SMTP → transactional email, PRO cap re-tune after real call-duration data.

---

## 2026-11-07 — V2 branch typecheck recovery (working tree only)

**Branch:** `converza-v2` at `3b5a273` + uncommitted T9–T17 work. Nothing pushed; production still runs the committed T8 stack on the old Razorpay account.

- Fixed the blockers that kept the uncommitted V2 work from typechecking:
  - regenerated the Prisma client for the T5/T11/T13/T15 schema additions (the stale client caused most errors);
  - `Territory` gained `updatedAt` (schema + additive migration) — the T13 release cron uses it as the idle clock;
  - corrected the relative import depth in `routes/admin/proof.ts` and `routes/client/proof.ts`;
  - weekly proof snapshots store `costPerCompletedVisit = null` when the API metric is `"n/a"`, and WhatsApp sends pass `recipientType`;
  - DPDP lead erasure now uses the real schema (`Client.adminId` ownership gate, `AuditLog.resourceType/resourceId`); the non-existent `Admin.enabled` gate became a deleted-admin check, and tests were aligned.
- Verified: server `tsc --noEmit` clean; frontend `tsc --noEmit` clean; full server suite **278 passed / 8 skipped**; claims-lint **0** banned phrases.
- Known gaps (recorded, not claimed done): RERA/phone duplicate-account detection is not wired; the admin onboarding median is not exposed; the T12 agent prompt is built/tested but not yet consumed by the call provider; `Client.inboundToken` and `frontend/src/lib/feature-flags.ts` have no consumers.
- Still human-only: Step 3 Razorpay account migration (A1–D6) and the Render/Vercel env + DNS actions. Do not deploy this branch before the T4 plan-sync human gate.

---

## 2026-11-07 — Razorpay account under review (2–4 days) — REMINDER

**Razorpay status:** new account is in review; integration expected in **2–4 days**. Until it clears:

- Do NOT touch live Razorpay keys, plan sync (`--live`), or payment-loop tests. T4 stays gated.
- Spend the window on product/UX fixes that do not depend on payments:
  - **Mobile billing/dashboard** — observed on a phone: the left sidebar is hidden (desktop-only), so the
    plan badge and Billing entry were unreachable. Fix: mobile drawer now has a pinned "Your plan" card
    (`DashboardLayout` → `MobileSidebarOverlay`) linking to `/dashboard/billing`; PWA manifest renamed to Converza.
  - Sweep the rest of the dashboard on a 390px viewport (billing cards, tabs, tables, modals).
  - **Rebranding leftovers** (see `docs/V2-100-PERCENT.md` §D): `render.yaml` `leadbridge-api`, Vercel project
    `leadbridge-seven`, CSP API origin, CI image tags, nginx/prometheus/Grafana names, outreach + sales docs
    (still say LeadBridge and old ₹8K/18K/35K/60K prices), Razorpay/WhatsApp display names (human).
- **Closed independently (2026-11-07):** T12 prompt wired into `POST /voice/agents`; RERA one-account-per-number enforced on register + admin create (optional signup field); `GET /admin/analytics/onboarding` median; Sidebar consumes the campaigns flag (default-on); team seat cap enforced server-side + shown in the UI. Also fixed the T5 jitter cap (old formula produced 1–31 min).
- Full ordered checklist: **`docs/V2-100-PERCENT.md`**.

---

## 2026-11-10 — V2 work committed (T9–T16 + docs)

- **Razorpay:** the new business account is **active with the new company bank account** — Phase 6 is unblocked on the KYC side. The remaining steps are still human gates (A1–A6: keys, plans, ₹5 loop); this machine cannot call the live Razorpay API (401).
- **Committed** the entire V2 working tree as 10 task-scoped commits on `converza-v2`: `74f4d6b` (T9 claims lint) · `207c7fe` (T10 landing) · `63b0c58` (T12 prompt + registry) · `12d1eed` (T11 proof engine) · `5930c5c` (T13 territory/RERA) · `8b8d3ef` (T14 compliance) · `06394c1` (T15 onboarding) · `aa640a3` (mobile/team/flags) · `e69833a` (shared wiring) · `18ced89` (docs), plus the two stragglers `T11` WhatsApp template sender and `T6` captcha helper. Working tree is clean.
- **Verified on this tree:** server `tsc --noEmit` clean · `vitest run` **285 passed / 8 skipped** · claims-lint **0 banned phrases** · frontend `tsc --noEmit` clean.
- **Nothing pushed.** Production still runs `3b5a273` (T8) on the old Razorpay account; the branch is not deployable before Phase 6.
- **Still open (unchanged):** phone-duplicate policy decision, `Client.inboundToken` decision, 390px mobile sweep, mechanical LeadBridge→Converza rebrand pass.

---

## 2026-11-13 — New Razorpay account: keys + plans VERIFIED live

- The new account's live keys authenticate from this machine (the old `rzp_live_Ti0DZ…` pair 401s). `cd server && npx tsx scripts/sync-razorpay-plans.ts --verify` printed all six plans and `All plan amounts verified ✓` (exit 0).

  | Tier | Monthly incl. GST | Plan ID | Annual incl. GST | Plan ID |
  |---|---|---|---|---|
  | Starter | ₹17,699 | `plan_TzZx6AnyZg1COc` | ₹1,76,988 | `plan_TzZx6S5zR1aDI8` |
  | Growth | ₹41,299 | `plan_TzZx6i9gxjn14t` | ₹4,12,988 | `plan_TzZx74cmsBPy79` |
  | Pro | ₹70,799 | `plan_TzZx7HGbGReXSR` | ₹7,07,988 | `plan_TzZx7U919rjaVt` |

  Map recorded in `server/razorpay.plan-map.json`. **A3 + A4 done.** No LAUNCH plan exists on the new account by design, so `RAZORPAY_PLAN_LAUNCH` stays unset.
- **Code fix:** `/health/integrations` no longer counts `RAZORPAY_PLAN_LAUNCH` as missing. It did, so `missingVars` could never reach `[]` after the migration — the C2 go-live check was unpassable, and that permanent noise would have masked a real gap on STARTER/GROWTH/PRO. A legacy LAUNCH checkout still fails loudly (400 "plan not configured") rather than degrading to "manual payment".
- **Production is not affected yet:** it runs `3b5a273` (T8), which already has the canonical prices (14,999/34,999/59,999 ex-GST) and the shared checkout — the new plan IDs bill the right amounts even before this branch deploys.
- **Still human (Render + dashboard):** A2 (confirm UPI AutoPay enabled), A5 (webhook, all seven events), B1–B8 (four Razorpay vars + webhook secret → Manual Deploy), then C1–C8 (health, signed webhook 200 / bad signature 401, real UPI AutoPay charge, `verify-money-loop.cjs`, cancel + refund).

---

## 2026-11-14 — Payment integration: code side CLOSED, Render cutover is the only gate

**Re-verified against the live new account from this machine:**
- `cd server && npx tsx --env-file=.env scripts/sync-razorpay-plans.ts --verify` → all six plans match `config/plans.ts`, exit 0. The new keys in `server/.env` (`rzp_live_TzZts…`) still authenticate.
- Production is still on the OLD account: `GET /health/razorpay` → `keyIdPrefix: "rzp_live_Ti0DZ"`.
- **`/health/integrations` is NOT a cutover signal.** It reported `razorpay.missingVars: []` while production still bills on the old account, because the running T8 build only checks that the vars are *present* — and they are, pointing at `plan_TLa2…` old-account plans. Only the key prefix on `/health/razorpay` proves which account is live.

**Code state — checked, nothing left to write:**
- Billing UI is three tiers (Starter/Growth/Pro) derived from `lib/plans.autogen.ts`; no Launch card; prices shown ex-GST with "+ GST".
- `/health/integrations` no longer requires the retired `RAZORPAY_PLAN_LAUNCH` (was uncommitted — committed today).
- `send-test-webhook.cjs` now exits non-zero unless the result matches the intent (200 good signature, 401 for `--bad-signature`), so the check that guards real money can't read as PASS.
- `setup-razorpay.cjs` refuses to run (it held the retired price list); `render.yaml` has no old-account plan IDs (`sync: false` on all four).
- `server/razorpay.plan-map.json` committed (new-account IDs, no secrets).
- Server `tsc --noEmit` clean · `razorpay-subscription.test.ts` + `razorpay-webhook.test.ts` = **11 passed**.

**Two sequencing facts found today (both change how C1–C8 are run):**
- **Prod DB is 5 migrations behind this branch.** `npx prisma migrate status` lists `20261025000000_payment_provider_payment_id_unique`, `20261104000000_v2_leads_metering`, `20261104100000_v2_platform_pause`, `20261104120000_v2_demo_requests`, `20261106000000_v2_t9_t17` as unapplied. Consequence: `node scripts/verify-money-loop.cjs --latest` currently dies with `The column Client.prepaidLeads does not exist in the current database` — schema drift, not a broken verifier. C7 can only run once the V2 migrations are applied (after `converza-v2` deploys). Until then, prove the ₹ loop from the Razorpay dashboard + Render logs.
- **The env-only cutover runs T8 code.** Render tracks `main`, which is still the T8 stack, so its `prisma migrate deploy` finds nothing pending and the five V2 migrations stay queued. After B1–B8 expect `/health/integrations` to list exactly `RAZORPAY_PLAN_LAUNCH` (T8 code requires it) until `converza-v2` ships — that one entry is not a cutover failure. The key prefix on `/health/razorpay` is the real signal.

**Remaining work is dashboard-only** (Razorpay has no merchant-webhook API; there is no Render API key on this machine):
1. **A2** Razorpay → Settings → Recurring Charges → confirm UPI AutoPay is **enabled**.
2. **B1–B7** Render → `leadbridge-api` → Environment: change all six Razorpay values **together** (a key pair and its plan IDs belong to one account — mixing them bills wrongly or rejects). Keys/secrets are in `server/.env`; plan IDs are in the 2026-11-13 table above.
3. **Delete `RAZORPAY_PLAN_LAUNCH`** on Render — it still holds the old account's ₹7,999 plan ID, which does not exist on the new account (`Invalid plan id` after the key swap). No Launch plan exists by design.
4. **B8** Manual Deploy → wait for Live.
5. **A5** Webhook: URL `https://leadbridge-zy4o.onrender.com/api/v1/webhooks/razorpay`, secret = `RAZORPAY_WEBHOOK_SECRET` from `server/.env`, all seven events.
6. **C1–C4** are mine once the deploy is live — prefix must read `rzp_live_TzZts`, `missingVars: []`, signed webhook 200, bad signature 401.
7. **C6–C8 + D** need you at the keyboard: real charge (Growth ₹41,299 charges immediately; Starter defers 30 days and cannot produce a PAID invoice on day 0) → `node scripts/verify-money-loop.cjs --latest` → cancel + refund → neutralise the old account (cancel its subs, do not delete).
8. **D6** rotate the key pair once the loop passes — it was pasted into chat during the migration.

**→ Click-level walkthrough of all of the above: `docs/razorpay-cutover-steps.md`.** It also records the documented ₹15,000 recurring cap (Cards/UPI) — every tier charges above it, so a real tier charge needs eMandate/NetBanking, not UPI AutoPay.

**Plans on the new account: already created — do NOT hand-create them in the dashboard.** Re-verified live 2026-11-14: `cd server && npx tsx --env-file=.env scripts/sync-razorpay-plans.ts --verify` → 6/6 ✓ (₹17,699 / ₹41,299 / ₹70,799 monthly + the three annual), exit 0. The only human action is pasting the three monthly IDs into Render. If `--verify` ever reports one missing, fix it with `--live` (which writes the `notes` the verifier matches on), never by typing a plan into the dashboard — a hand-made plan has no notes, is reported missing anyway, and its amount will not be the GST-inclusive figure.

---

## 2026-11-14 (later) — CUTOVER LIVE: production bills on the new business account

**C1–C4 run from this machine against `https://leadbridge-zy4o.onrender.com`:**
- **C1** `GET /health/razorpay` → `{"razorpayAuth":{"ok":true,"keyIdPrefix":"rzp_live_TzZts"}}`, HTTP 200. The prefix moved `rzp_live_Ti0DZ` → `rzp_live_TzZts`, so the env swap deployed and **production is on the new account**.
- **C2** `GET /health/integrations` → `razorpay.configured: true`, `missingVars: ["RAZORPAY_PLAN_LAUNCH"]`, HTTP 200. Reading that key as *missing* is the wanted end state — the old account's ₹7,999 ID is no longer configured — and it is expected on the T8 build, whose health check still requires it. No other Razorpay variable is listed, so KEY_ID, KEY_SECRET, WEBHOOK_SECRET, PLAN_STARTER, PLAN_GROWTH and PLAN_PRO are all set.
- **C3** correctly signed `subscription.charged` → **HTTP 200 `{"status":"received"}`, PASS, exit 0** (1090 ms).
- **C4** `--bad-signature` → **HTTP 401 `{"error":"Invalid signature"}`, PASS, exit 0** (234 ms) — signature enforcement is genuinely on, not silently permissive.

**Values verified before the swap:** the three Render values match `server/.env` byte-for-byte — KEY_ID 23 chars (`rzp_live_` + 14), KEY_SECRET 24, WEBHOOK_SECRET 48-hex and identical to the documented value; `sync-razorpay-plans.ts --verify` 6/6 ✓.

**Still unproven — needs a real checkout:** that the three plan IDs on Render are the *new-account* ones. `/health/integrations` only checks presence, never values, and no public endpoint exposes them, so a leftover old-account `plan_TLa2…` ID looks exactly like a new one until someone presses Upgrade. The first real checkout is the test.

**Remaining human steps:** enable UPI AutoPay (A2) · create the webhook in the dashboard with all seven events (A5) — C3 proved our endpoint accepts a signed payload, but nothing yet proves *Razorpay* can reach it · ₹5 UPI mandate proof, then the Growth loop, cancel + refund · cancel the old account's subscriptions (do not delete the account) · **D6 rotate the key pair**, it has been pasted into chat twice.

---

## REMAINING — step-by-step guide (start here each day)

**State on 2026-11-10:** server + frontend typecheck clean · server suite **285 passed / 8 skipped** · claims-lint **0**. All T1–T17 artifacts are committed (`18ced89`), working tree clean. Nothing is pushed; production runs `3b5a273` (T8). Razorpay's new account is **active with the new company bank account** — start Phase 6.

Do the phases in order. Steps marked **ME** I can do alone; **YOU** needs your account/dashboard/decision.

### Phase 1 — Preserve the work (DONE 2026-11-10 — 10 commits, all gates green)

1. `git status --short` and confirm the 70+ paths are the V2 set (T9–T17, today's gap fixes, docs).
2. Remove throwaways before staging: `tmp-claims-scan.cjs` (deleted), `server/_checkout-probe-*.cjs` (delete if unused), keep `docs/step3-new-razorpay-account.md` (moved).
3. Commit in task-scoped commits, in this order:
   - `chore(v2): claims lint + CI` (T9, `.github/workflows/ci-cd.yml`, `server/scripts/claims-lint*`)
   - `feat(marketing): honest landing + legal stubs` (T10/T14 frontend, `lib/site.ts`)
   - `feat(proof): weekly broker proof engine` (T11 + `DashboardLayout` billing card)
   - `feat(ai): Converza agent prompt wired into agent creation` (T12, `ai/prompt.ts`, `routes/client/voice.ts`)
   - `feat(territory): micro-market fields + RERA duplicate account` (T13, schema + migration + `utils/rera.ts`, auth/admin client routes, signup field)
   - `feat(compliance): erasure, retention, AI disclosure` (T14 server)
   - `feat(onboarding): test call + onboarding median` (T15, `utils/onboarding-metrics.ts`, analytics route)
   - `fix(ui): mobile plan visibility, team seat cap, feature flags` (billing card, team page, Sidebar, flags, manifest)
   - `fix(scheduler): jitter never exceeds 30 min` (T5 correction)
   - `docs: V2 report, 100% guide, daily reminder`
4. Re-run checks after committing: `cd server && npx tsc --noEmit && npx vitest run && node scripts/claims-lint.mjs`, then `cd frontend && npx tsc --noEmit`.
5. **Do not push** until you say so (branch is not deployable before Phase 6).

### Phase 2 — Phone-duplicate policy (YOU decide, then ME ~1 h)

1. **YOU:** choose — hard block on duplicate owner phone, or flag for admin review. Recommendation: **flag, don't block** (family brokerages legitimately share a number).
2. **ME:** if flag → on register/admin-create, look up an existing `Client.phone`; when found, create an `AuditLog` entry (`action: "duplicate_phone_signup"`, `resourceType: "Client"`) and continue. If block → return 409 like RERA with `phoneDuplicate: true`.
3. **ME:** tests for both paths; note the policy in `docs/V2_REPORT.md`.
4. **Check:** duplicate phone → account created + audit row (flag) or 409 (block); unique phone unaffected.

### Phase 3 — `Client.inboundToken` (ME, ~1 h)

1. Decide use vs remove. Use it: expose `leads+<inboundToken>@converza.tech` in the Forwarding page + resolve inbound mail by token (no per-client IMAP config).
2. If not using it this quarter, drop the column in a migration and remove it from the schema — do not leave a dead unique column.
3. **Check:** forwarding address shown per client resolves to that client, or `rg inboundToken` returns nothing.

### Phase 4 — Mobile / UX sweep at 390×844 (ME, needs browser; YOU eyeball)

1. Open `/dashboard`, `/dashboard/billing`, `/dashboard/leads`, `/dashboard/analytics`, `/dashboard/settings`, `/dashboard/team` at 390px.
2. Fix: horizontal scroll (`scale-105` plan card, wide tables → card view), tab strips, modals taller than viewport, top-bar search crowding the avatar.
3. Confirm the drawer shows the **Your plan** card and Billing is one tap away; plan name + status readable.
4. **Acceptance:** zero horizontal scroll on those pages; billing reachable in ≤2 taps; no cut-off primary buttons.

### Phase 5 — Rebranding (ME mechanical; YOU vendor renames)

Order matters — customer-facing first.
1. **ME:** `outreach/*` and `sales/*` — LeadBridge → Converza; replace old prices (₹8K/18K/35K/60K) with the canonical config: Starter ₹17,699, Growth ₹41,299, Pro ₹70,799 incl. GST.
2. **ME:** `frontend/next.config.js` CSP `connect-src` (https + wss) when the API domain changes; `render.yaml` name/URLs; CI image tags + `/opt/leadbridge`; `start.bat` / `start-frontend.bat` titles; `frontend/package.json` + server package metadata; delete/rewrite `leadbridge-context-prompt.txt`; probe scripts.
3. **ME (careful):** `infrastructure/` nginx server_names, Prometheus/Grafana titles, `leadbridge_*` metric prefix — rename metrics and dashboards in one pass or dashboards break.
4. **YOU:** Render service rename `leadbridge-api` → `converza-api`; Vercel project rename; Razorpay plan display names; WhatsApp display name; repo rename.
5. **Check:** `rg -i leadbridge` only hits `work-log/` history and `docs/REBRAND-URL-SWITCH.md`.

### Phase 6 — Razorpay, only after the review clears (YOU gates, ME supports)

Full human runbook: **`docs/step3-new-razorpay-account.md` (A1–D6)**. Canonical monthly incl. GST is **₹17,699 / ₹41,299 / ₹70,799** (A3 is now correct). No new ₹7,999 LAUNCH plan is created — `RAZORPAY_PLAN_LAUNCH` is legacy only.

1. **YOU:** new account KYC verified, recurring/UPI AutoPay enabled, live keys copied, webhook secret generated.
2. **ME/YOU:** set the 7 Render vars (`RAZORPAY_KEY_ID`, `_KEY_SECRET`, `_WEBHOOK_SECRET`, `_PLAN_LAUNCH/STARTER/GROWTH/PRO`) → Manual Deploy.
3. **ME:** plan IDs from config, dry-run first:
   `cd server && npx tsx scripts/sync-razorpay-plans.ts` → review the printed payloads (touches nothing).
4. **YOU:** only after reviewing: `npx tsx scripts/sync-razorpay-plans.ts --live`, then `--verify` shows zero drift.
5. **ME:** `GET /health/razorpay` → `ok: true` and the **new** key prefix; `GET /health/integrations` → `missingVars: []`; signed webhook test 200, bad signature 401.
6. **YOU:** fresh incognito → Billing → Upgrade → pay **₹5** via UPI (the old blocker); then `verify-money-loop.cjs --latest` all green, cancel + refund check.
7. **YOU:** swap LAUNCH to the real plan, confirm the sheet shows ₹17,699/mo; expire old-account subscriptions (don't delete the old account until the loop passes).
8. **ME:** record new key prefix/plan IDs/loop result in this file.

### Phase 7 — Human / vendor gates (YOU, parallel anytime)

- WhatsApp template approvals (proof report + follow-ups) and display name.
- Real portal sample emails (IndiaMART/99acres/MagicBricks/Housing) — one per parser; IndiaMART API key needs a live client.
- T6: captcha provider keys + one real recorded demo call (`sales/demo-script.md`).
- DNS: Vercel apex/www, API custom domain, SPF/DKIM/DMARC per `docs/DOMAIN_EMAIL_SETUP.md`.
- Render/Vercel/WhatsApp/Razorpay renames from Phase 5.

### Phase 8 — Deploy (only after 6 + 7)

1. Push branch with authorization → CI (typecheck, tests, claims-lint, Docker build) must be green.
2. Render: deploy the merged commit; `prisma migrate deploy` runs in the build step — watch for migration errors.
3. Smoke: `/health` OK; `/health/razorpay` new prefix; login; Billing shows the right plan; create an agent (instructions contain the plans table); team seat cap; RERA 409 on a duplicate; `GET /admin/analytics/onboarding` returns medians.
4. Rollback: old Razorpay account stays live until the money loop passes; revert the merge commit if smoke fails.

### Phase 9 — Done means all true

- [ ] Every T1–T17 row in `docs/V2_REPORT.md` is done with no caveat.
- [ ] `cd server && npx tsc --noEmit` · `npx vitest run` · `node scripts/claims-lint.mjs` all green.
- [ ] `cd frontend && npx tsc --noEmit` green.
- [ ] Working tree committed; CI green; deployed only after Phase 6.
- [ ] Razorpay ₹5 loop passed and LAUNCH points at the real plan.

---

## Context for the AI agent

- Project: Converza (was LeadBridge) — AI sales-call platform for Indian real-estate brokers.
- Stack: Fastify backend (server/) + Next.js frontend (frontend/) + Prisma + PostgreSQL (Supabase) + Redis (Render free tier, available). Voice AI via Omnidimension. Payments via Razorpay. SMS via MessageBird. WhatsApp via Cloud API. Email via Nodemailer/SMTP.
- Deploy: Render (`leadbridge-api`) hosts the API; Vercel (`leadbridge-seven`) hosts the frontend. Repo root has `render.yaml`.
- Razorpay env vars: Render now holds the NEW account's values — cutover verified 2026-11-14, `/health/razorpay` prefix `rzp_live_TzZts`. `RAZORPAY_PLAN_LAUNCH` is deleted on purpose. Prod still runs the T8 build, so `/health/integrations` keeps listing `RAZORPAY_PLAN_LAUNCH` as missing — ignore that one entry; any other Razorpay key in that list is a real gap.
- Plan pricing (canonical, `server/src/config/plans.ts`): Starter ₹17,699/mo (200 leads), Growth ₹41,299/mo (600 leads), Pro ₹70,799/mo (1,200 leads), all incl. 18% GST (ex-GST 14,999 / 34,999 / 59,999). Launch is retired at its legacy ₹7,999 and gets no plan on the new account. Only STARTER requests a 30-day trial, expressed as a future `start_at` — never `trial_period_days`.
- Razorpay plan IDs live only in the Render dashboard (`render.yaml` is `sync: false` for all four). New-account IDs are recorded in `server/razorpay.plan-map.json`. `scripts/setup-razorpay.cjs` is disabled — it would create plans at the retired prices.
- The local machine CAN reach the live Razorpay API with the new account keys (verified 2026-11-13). The old `rzp_live_Ti0DZ…` pair still 401s. Pass keys inline on the command line; never commit them.

---

## 2026-11-27 — Per-broker email forwarding is end-to-end (Phase 3 closed)

**Why it was broken:** an auto-forward rule (Gmail/Outlook/portal) keeps the *portal's* `From`
header, so sender-only matching silently dropped exactly the mail brokers forward. The recipient
address does survive — in `To`/`Cc`, or in `Delivered-To`/`X-Forwarded-To`.

**What now exists:**
- `GET /api/v1/forwarding/address` → this broker's `forward+<token>@converza.tech` (10-char token, no 0/o/1/l), allocated lazily on first view (`utils/inbound-address.ts`). The Forwarding page shows it with a copy button and passes it to the portal wizard.
- Routing is **recipient first, sender second** (`services/email-ingestion.service.ts`), and the lead's `rawPayload` records `matchedBy` (`recipient`/`sender`) plus the token, so a mis-route is diagnosable from the lead record.
- Both ingestion paths pass recipient-side data: the IMAP poller sends `To`/`Cc` plus the raw header block (`Delivered-To`, `X-Forwarded-To`); the `/webhooks/email/incoming` route sends `to`, `delivered-to`, `x-forwarded-to`, `x-original-to`, `recipient`, `envelope` and `headers`.
- Provider shapes normalised: extraction flattens arrays and objects, so SendGrid's object `envelope` and CloudMailin's raw `headers` string both work (previously a non-string candidate would have thrown).
- Shared mailbox + manual forwards still work: sender matching is untouched, and legacy `leads+` addresses handed out by earlier builds still resolve.
- One mailbox serves every broker — a new broker needs only a forward rule, no Render change. `FORWARDING_DOMAIN` (optional) is now in `render.yaml` + `.env.example`.

**Verified:** server `tsc --noEmit` clean; `webhook-secret.test.ts` 8 passed; `inbound-address.test.ts` 9 passed; new
`forwarding-routing.test.ts` 6 passed (portal sender + token → right broker; two brokers on one
mailbox; SendGrid object envelope; sender fallback; unmatched portal mail ignored; unknown token
then sender fallback).

**Webhook hardened:** `POST /webhooks/email/incoming` was public and unauthenticated — a
forged POST created a lead, and every lead is a billable AI call (plus the 30-day phone
dedupe could mask the real enquiry). It now verifies `EMAIL_WEBHOOK_SECRET` from
`X-Webhook-Secret`, `Authorization: Bearer`, HTTP Basic (CloudMailin style) or `?secret=…`
(constant-time compare), returning `401` otherwise; unset secret keeps the previous open
behaviour so the deploy is safe before a provider is configured. `GET /webhooks/email/status`
now reports `secured`.

**Domain note:** `support@converza.tech` is the business mailbox and owns the root MX.
The forwarding catch-all must live on a subdomain (`forward.converza.tech`) — moving the
root MX to an inbound provider would break support mail.

**Still human (not code):** point a real portal enquiry at a broker's address and confirm the lead
appears — needs `IMAP_*` (or a webhook provider) configured on the deployed build, which is still
the T8 stack until `converza-v2` ships.

---

## 2026-11-27 (later) — Brand palette sweep finished; a silent Tailwind bug fixed

**What was half-done:** the marketing/landing components had been moved to the Obsidian + Burnt Orange
palette, but the dashboard, admin, customer, auth and setup pages still used the old green system
(`#101713` surfaces, `#E4E7DF`/`#F1F3EE` light cards, `#7C8781` muted text, plus `emerald`/`green`/
`red`/`amber` Tailwind palettes). The working tree was mid-sweep.

**The bug that made the earlier pass look finished when it was not:** every tint written as
`bg-[var(--semantic-success)]/10` (660 occurrences) produced **no CSS at all**. Tailwind 3.4 cannot
apply an opacity modifier to an arbitrary `var()` value and drops the rule silently — so all the
tinted badges, rows and borders created by the first pass were invisible. Same for
`border-[var(--x)]/30` and `text-[var(--x)]/70`.

**Fix — tokens are now real Tailwind colors backed by rgb channels:**
- `globals.css` keeps the hex vars (inline styles/SVG use them) and adds `--*-rgb` channel mirrors.
- `tailwind.config.ts` maps `canvas`, `surface`/`surface-raised`, `ink`/`ink-soft`/`ink-muted`,
  `line`/`line-subtle`, `brand`/`brand-soft`/`brand-deep`/`brand-copper`, `success`, `warning`,
  `danger` and `neutral-soft` through `rgb(var(--x-rgb) / <alpha-value>)`, so `/10`, `/30`, `/70`
  compile correctly.
- All arbitrary token utilities were rewritten to the named tokens
  (`bg-[var(--semantic-success)]/10` → `bg-success/10`), and the remaining legacy hex, gray,
  red, amber and emerald classes were converted across the frontend (92 files touched).
- The old light-theme cards in `setup`, `customer/*` and `admin/*` now use the dark surfaces with
  light text, matching the rest of the app.

**Also cleaned:** ~48 files had been rewritten with CRLF line endings by an editor, producing
whole-file diffs. Those are back to LF, so the commit diff contains only real changes.

**Verified:** frontend `next build` exit 0; built stylesheet contains
`rgb(var(--semantic-success-rgb)/.1)` and friends (proving the tints now emit); frontend
`tsc --noEmit` clean; server `tsc --noEmit` clean; forwarding/webhook suite 23 passed.

**Not verified:** the converted pages were not opened in a browser — contrast, hover states and
spacing on the formerly light-theme screens (`/setup`, `/customer/*`, `/admin/*`) still need a
visual pass at desktop and 390px before this branch ships.

---

## 2026-11-27 (final) — Per-broker forwarding closed the last gap in the broker's setup

**What was still open:** the ingestion side routed by recipient, but the Forwarding page did not
tell brokers to use that address. The "Forward Email from Your Inbox" steps printed the **shared**
mailbox (`FORWARDING_EMAIL`), and the portal wizard carried a warning that Converza matches
forwarded mail *by sender*. A broker following either would add a Gmail/Outlook auto-forward to
the shared mailbox — the rule keeps the portal's `From`, so the enquiry matched no broker and was
dropped, i.e. the exact failure the token was built to prevent.

**Changes:**
- Every email step on `/dashboard/forwarding` now uses the broker's own
  `forward+<token>@…` address (`/forwarding/address`), both the manual steps and the wizard.
- Removed the "same Gmail account you signed up with / matched by sender" warning; replaced it
  with the real rule (any account works; the recipient address identifies the broker), and the
  forwarding-service note now says explicitly never to point a rule at the shared mailbox.
- Documented the one manual step left in Gmail: its forwarding-address confirmation lands in
  Converza's mailbox, so support confirms it; manual Forward needs no confirmation.
- `/webhooks/email/incoming` now also reads `cc`/`Cc`, so the provider path considers the same
  recipient headers as the IMAP poller.

**Verified:** frontend `tsc --noEmit` clean; server `tsc --noEmit` clean; forwarding suite 23
passed. Separately ran the poller's parsing seam against a realistic auto-forwarded RFC822 message
(mailparser): the token is found in `X-Forwarded-To`/`Delivered-To` even though `To` still names the
broker, and HTML-only portal mail yields body text (so the phone is still parsed).

**Not verified:** no live mailbox — delivery of `forward+<token>@…` still depends on the deployed
mailbox accepting plus-addressing (or `FORWARDING_DOMAIN` pointing at the catch-all).

---

## 2026-11-27 03:31 IST — Ship step: push + PR (DONE — PR #1 open)

**Where the work stands.** Branch `converza-v2` is clean and **3 commits ahead of `origin/main`
(`a30dd2c`)**:

| commit | what |
|---|---|
| `a4fd1e8` | brand palette sweep (Obsidian + Burnt Orange) + the silent Tailwind tint bug fix |
| `7e222d8` | per-broker inbound addresses (`forward+<token>@…`), recipient-first routing, secured `/webhooks/email/incoming` + tests |
| `59edda2` | Forwarding page now hands the broker *their own* address; webhook also reads `cc`/`Cc` |

Diff vs `main`: 141 files, +5,647 / −4,719. Branch has no upstream yet.

**Conversation so far (in order):**
1. Per-broker forwarding flow was finished end to end (recipient-token routing first, sender fallback),
   unit-tested. That code work is done; nothing more to build there.
2. Question raised: the Render test used the developer's own email typed in by hand — how does this
   serve a *real* broker? Answer: one polled mailbox is by design, no Render change per broker; the
   broker identity is the `+token` in `To`/`Cc`/`Delivered-To`, matched against `Client.inboundToken`.
   A broker only adds a forward rule in their own mailbox.
3. “What is the next step and why?” → deploy first, then a live smoke test. Logic is already tested;
   the remaining risk is delivery/config, and production still runs the T8 build **without** token
   routing. No new features before this ships.
4. Next-step plan was accepted → **this session: push `converza-v2` and open the PR into `main`.**

**Pre-flight checks run and green:** server ESLint `src/` → 0 errors (505 pre-existing warnings);
`scripts/claims-lint.mjs` → 0 banned phrases; frontend `next lint` → 0 errors (6 warnings);
forwarding suite 23/23 passing (`forwarding-routing`, `inbound-address`, `webhook-secret`).

**Blocker that was hit — no GitHub credentials on this machine.** `git push -u origin converza-v2`
failed with `could not read Username for 'https://github.com'`. Checked: no `gh` CLI
(`gh: command not found`), no `~/.ssh` directory (no key at all), no
`credential.helper` in git config, no `~/.gitconfig`, and no `GITHUB_TOKEN`/PAT in the environment.
Remote is HTTPS (`https://github.com/sarvesh-101/leadbridge.git`); the repo is public
(`api.github.com` returns 200 unauthenticated), so only push auth was missing.

**How it was unblocked:** user chose **option 1** — supply a GitHub PAT (classic, `repo` scope,
7-day expiry), agent pushes and opens the PR. Token was passed inline to the two commands only
(base64 `AUTHORIZATION` header for `git push`, `Bearer` for the API); verified afterwards that
nothing persisted: `remote.origin.url` is still the plain HTTPS URL, `credential.helper` is unset,
no `~/.git-credentials` exists. **User must revoke the token at github.com/settings/tokens.**

**Done at 03:35 IST:**
- Push: `a30dd2c..59edda2  converza-v2 -> converza-v2`; branch now tracks `origin/converza-v2`.
- PR opened via the API: **https://github.com/sarvesh-101/leadbridge/pull/1** — state `open`,
  not draft, `mergeable: true`, head `sarvesh-101:converza-v2` @ `59edda2`, base `sarvesh-101:main`
  @ `a30dd2c`, 3 commits / 141 files / +5,647 −4,719. Title:
  *feat(forwarding): per-broker inbound email addresses with secured webhook*.

**CI caught a real bug — schema drift (fixed 03:45 IST).** The E2E job was red on this PR *and* on
`main` (`a30dd2c`), so it was pre-existing. Root cause: `schema.prisma` declares `Client.languages`
(`String[]`) and `Client.transferToNumber`, but **no migration ever created either column**. They
exist in production because they were added out-of-band, so nobody noticed — but a fresh database
(CI's `postgres:16-alpine` service container) fails `prisma.client.create()` with `P2022` and the
remaining six lifecycle tests cascade into `P2025` / `P2003`.

- New migration `server/prisma/migrations/20261128000000_add_missing_client_columns/migration.sql`,
  both statements `ADD COLUMN IF NOT EXISTS` → a no-op on production.
- I did **not** guess the set of missing columns. There is no `initdb`/Docker on this machine, so the
  check was static: `prisma migrate diff --from-empty --to-schema-datamodel` (canonical DDL) versus a
  replay of every `migration.sql` (`CREATE TABLE`, `ADD COLUMN`, `RENAME`, `DROP`). Result: **0 missing
  columns** across all tables. (First pass over-reported five — the parser missed comma-separated
  `ADD COLUMN` lists hanging off one `ALTER TABLE`; corrected before writing anything.)
- Verified: `prisma validate` clean; CI on `acd8a09` → E2E **success**, Server Tests **success**,
  Frontend Lint & Type Check **success**, Vercel **success** (Docker Build Check still running at
  merge time — it only rebuilds the two images and passed on the previous commit).

**Next owner step:** merge PR #1 → Render deploys `main` (deploy job only runs when
`vars.DEPLOY_ENABLED == 'true'`; otherwise use Manual Deploy). Then revoke the PAT.

**Remaining after merge (unchanged):** Render env `IMAP_USER`, `IMAP_PASS`, `IMAP_HOST`,
`IMAP_PORT`, `FORWARDING_DOMAIN`, `EMAIL_WEBHOOK_SECRET` → deploy → curl smoke test with a real
broker token expecting `status: "created"` and `rawPayload.matchedBy: "recipient"` → one real Gmail
auto-forward (needs a 2nd broker account; the Gmail confirmation link lands in Converza's inbox and
must be clicked manually).

---

## 2026-11-28 ~19:00 IST — Deploy verified live, webhook secured, admin moved to support@

**PR #1 merged, deploy confirmed.** `main` = `1611750`; CI "Converza CI/CD" on that commit finished
**success** (all jobs, including the previously red E2E). Production evidence that Render actually
rebuilt: `GET /api/v1/webhooks/email/status` now returns a `secured` field — that field only exists in
the new build. So no Manual Deploy was needed; the merge auto-deployed.

**Webhook now requires the shared secret.** `EMAIL_WEBHOOK_SECRET` was added in Render → the status
endpoint flipped from `"secured": false` to `"secured": true`. Verified live:

| request | result |
|---|---|
| POST `/webhooks/email/incoming` with no secret | `401` |
| POST with a wrong secret | `401` |
| POST with the right secret | reaches ingestion |

Before this, anyone who learned the URL could create billable leads. That hole is closed.
`FORWARDING_DOMAIN` was deliberately left **empty** — empty plus-addresses the polled mailbox
(`…+token@gmail.com`), which is deliverable with zero DNS work; setting it to `converza.tech` would
hand out addresses that bounce until a catch-all exists.

**Admin login did not exist and could not be guessed.** `admin@converza.tech` is hardcoded in
`ensureAdmin()` (`server/src/index.ts`) and `prisma/seed.ts`. Two possible passwords: the seed's
`admin123!A` (tested against production → **401**, so the seed never ran) or the first-boot random
`crypto.randomUUID()` password, which is printed **once** in the Render logs and was long gone.
Resolution chosen: keep the account, move it to the mailbox the owner actually reads —
`support@converza.tech`.

- DB reachable from this machine via the Supabase pooler (`DATABASE_URL_PRISMA`, port 6543,
  `pgbouncer=true`). Confirmed **one** admin (`admin@converza.tech`, created 2026-08-18) and that
  `support@converza.tech` is **not** a client row (forgot-password checks `client` before `admin`, so
  a same-email client would have shadowed it).
- Updated via Prisma: `email → support@converza.tech`, fresh bcrypt(12) hash, reset token cleared.
- Verified: admin login with `support@converza.tech` → **200**; old `admin@converza.tech` → **401**.

**Live routing test — passed.** Real broker `sarveshharmalkar1234@gmail.com` (Gs Techno, PRO) was
`PAST_DUE`, and the email path returns `{"status":"ignored","reason":"inactive"}` for anything not
`TRIAL`/`ACTIVE` (a cancelled broker must not burn AI credits). For the test only, the client was
flipped to `TRIAL`, the webhook called with a real token, then **restored to `PAST_DUE`** immediately;
the test lead was deleted afterwards so it cannot auto-call later.

- Response: `{"status":"created","leadId":"…"}`
- Lead row: parsed `Priya Sharma` / `+919876512340` / budget `85 L` / `Whitefield`,
  `source: "email_forward"`, `rawPayload.matchedBy: "recipient"`,
  `rawPayload.inboundToken: "8qhrqd3qec"` → identity came from the **address**, not the sender.
- Control test with an unknown token → `{"status":"ignored","reason":"no_broker"}` — no fallback to
  "any broker".

**Nit found:** that lead recorded `portalSource: "sms_forward"` for an *email* (the detector labels the
channel, not the portal). Cosmetic, but it will look wrong in the UI — worth a small fix.

**Still open (in priority order):**
1. **Redis — `REDIS_URL` unset**, `/health` → `redis: degraded`, warning "Leads will be ingested but
   NEVER called". Email forwarding now works but nothing will dial the lead. Biggest remaining gap.
2. Verify the IMAP poller: needs `IMAP_HOST` + `IMAP_USER` + `IMAP_PASS` **all three**; check Render
   logs for `IMAP: mailbox scanned` vs `IMAP email pull skipped`.
3. Visual pass on the palette-swept dashboard/admin pages — never opened in a browser.
4. Revoke the GitHub PAT used for the push/merge, and consider rotating the Supabase DB password
   (it was pasted into chat) plus `EMAIL_WEBHOOK_SECRET` if desired.


---

## 2026-11-28 ~22:00 IST — Admin browser login confirmed working ✅

Server side had already been proven healthy (`POST /auth/admin/login` → 200 + `user.role: "admin"`,
CORS open for `https://leadbridge-seven.vercel.app`, `/auth/admin/login` present in the deployed
chunk). The remaining failure was purely client-side — **Chrome autofill kept submitting the old
`admin@converza.tech` password** into the form.

Owner resolved it in the browser and **is now logged in as admin.** Credentials in use:
`support@converza.tech`. (Password not recorded here; reset via `/auth/forgot-password` any time —
that mailbox is on Hostinger and SMTP is configured.)

This unblocks the admin spike: plan/status changes on real clients, admin dashboards, queues, credits.
Note: the real frontend is `https://leadbridge-seven.vercel.app`. `converza.tech` / `www.converza.tech`
are still a **parked Hostinger placeholder page**, not the app.

---

## 2026-12-03 — Admin spike: route audit, 9 defects fixed, smoke test added

Admin login already worked; this pass went through all **52 `/admin/*` endpoints** across the
16 route modules (and checked every admin page's `api.*` call against a registered route — all
resolve). The audit found defects that would have made the console lie or break under real use.

**Money / lifecycle**

- **`PATCH /admin/clients/:id/status` with `CANCELLED` never cancelled Razorpay.** It set
  `planStatus` only: the `Subscription` row stayed ACTIVE, so the mandate kept charging a broker
  the admin believed was cancelled, and `calculateAndCreateRefund()` found no CANCELLED
  subscription → refund always `null`. Self-serve cancel (`routes/client/billing.ts`) already
  guards this. Now admin deactivation cancels the provider subscription **first**; if Razorpay
  refuses, it returns **502 and changes nothing** so it can be retried. `DELETE` uses the same
  path (and now also cancels `PENDING` subs, which can still charge). Razorpay's 400
  "already cancelled" is treated as success so a stale local row cannot block deactivation
  forever, and the refund lookup now picks the cancelled subscription that actually has a
  PAID invoice (a newer PENDING sub used to shadow it and suppress the credit note).
  _Decision kept:_ admin deactivation records a pro-rated **credit note** (REFUNDED invoice) but
  does not auto-execute a Razorpay refund — same as before, and a judgement call for the owner.
- **Queue retry/flush edited Redis keys by hand.** Retry `RPUSH`ed job ids onto `:wait` without
  clearing `failedReason`/attempts; flush deleted `:completed` and orphaned one job hash per job
  forever. Both now use BullMQ (`retryJobs`, `clean`) on the shared connection. Paused state read
  `bull:<q>:paused`, which does not exist in BullMQ 5 (it is `meta.paused`) — always false. Also
  added the real `email-campaign` queue to the monitor.
- **Credits month rollover copied `minutesUsed` into the new month** (double-counting usage) and
  could never run after month end, because `getOrCreateCurrentCredit()` creates the new month at
  0/0 first and the old code then saw "already in this month". Rollover now carries
  `previous.purchased - previous.used` into the new row, refuses if the month already has
  activity, and returns the carried figure.
- **`POST /admin/broker/add-credits`** required `calls` but only declared `callsToAdd`, so `calls`
  had no type/minimum — a negative adjustment passed validation. Declared and bounded.
- **`POST /admin/payments/manual`** required `callsToAdd` in its schema while the handler had an
  auto-calc fallback for exactly that case; the fallback was unreachable. Now optional (min 1).

**Reporting that was not true**

- **`GET /admin/system/health` reported Redis "healthy" when `fastify.redis` was null** — the
  exact production state (`REDIS_URL` unset). The admin dashboard's green/red dot is driven by
  this field, so it showed green while nothing could dial a lead. Now `healthy` / `unhealthy` /
  `not_configured`, and `status: "degraded"` unless both answer.
- **`GET /admin/dashboard`** had hardcoded plan prices (STARTER ₹18,000 etc.; the real charged
  amount is ₹17,699 incl. GST) and hardcoded `redis: "connected"`. MRR now derives from
  `PLAN_DEFINITIONS`; Redis is actually pinged.
- **`GET /admin/proof/profit`** averaged the per-plan averages, giving a 1-lead plan the same
  weight as a 500-lead plan. Now total cost ÷ total leads.
- **`GET /admin/analytics/growth`** returned the raw `days` query while clamping the window to
  365; it now returns `periodDays`.

**Dead endpoint**

- **`POST /admin/territories/assign` rejected every client.** It treated `client.city` (a required
  profile field) as territory occupancy, so the answer was always "already has territory".
  Occupancy now comes from the `Territory` row.

**Verification (local, all green)**

- `tsc --noEmit` clean.
- Full suite **316 passed / 8 skipped** (was 308 + 8; new file `admin-routes.test.ts`, 8 tests):
  provider-cancel-before-local-cancel, 502-with-no-local-change on Razorpay failure, no call for
  subscriptions without a provider id, health `not_configured`/`unhealthy`/`healthy`, and the two
  payment schemas.
- **Live run — `scripts/admin-smoke.cjs` against production: 36/36 PASS, exit 0**
  (`https://leadbridge-zy4o.onrender.com/api/v1`, logged in as `support@converza.tech`). All 33
  read-only admin endpoints + 3 per-client endpoints answered 200, and `/admin/dashboard` returned
  **401 without a token**, so the admin surface is both registered and guarded in production.
- One harness bug was found and fixed during the live run: `check()` always attached the admin
  token, so the "anonymous" guard probe sent credentials and reported a false FAIL (200 vs 401).
  `check(..., { anonymous: true })` now omits the header. A raw `curl` with no token confirmed the
  401 independently.
- **Live contradiction confirming the health fix was needed:** deployed `/admin/system/health`
  reports `redis: "healthy"` while `/admin/queues/stats` reports `available: false, "Redis not
  connected"`, and `/health` says degraded. The rewritten check (pings Redis, returns
  `not_configured`/`unhealthy`/`healthy`) fixes this once deployed.
- Live env reads: `/admin/imap/status` → `configured: true` (`imap.gmail.com:993`, INBOX, TLS), so
  IMAP creds are present. `/admin/webhooks/health` → 0 webhook events in 24h (nothing ingested).
- **Caveat:** the deployed build predates this pass's fixes — the live run proves routing, auth and
  payload shape, not the nine corrected behaviours. Those are covered by the 8 new tests and must be
  re-checked after the next deploy.
- Admin pages were not opened in a browser — the palette sweep visual pass is still outstanding.
- Mutating admin routes (plan/status change, credit top-up, manual payment) were **not** run against
  production deliberately — they alter real client billing state.

**Still open, unchanged priority:** 1) `REDIS_URL` unset (`/health` degraded, leads never dialed —
now also honestly reported by the admin dashboard), 2) verify the IMAP poller env, 3) visual pass
on dashboard/admin pages, 4) revoke the GitHub PAT / rotate the Supabase password and
`EMAIL_WEBHOOK_SECRET`, 5) email leads still record `portalSource: "sms_forward"` (cosmetic).

---

## 2026-12-04 03:15 IST — Go-live step 1 DONE: nine admin fixes deployed + verified live ✅

**Pushed.** `main` was 3 commits ahead (`0b56571` plus docs-only `773dfc5`, `070fcad`).
`git push` now succeeds; `origin/main` = `0b56571` and the branch is 0/0 against origin.

**Pushing needed a classic token, not a fine-grained one.** Two fine-grained PATs were rejected with
`403 Permission to sarvesh-101/leadbridge.git denied to sarvesh-101`. A write probe against the API
(`POST /repos/.../git/refs`, temp tag, deleted again) returned `Resource not accessible by personal
access token`, which pins it to the token's permissions rather than branch protection or a bad
username. Both tokens had **Contents: Read** only, and *regenerating* a fine-grained token copies its
existing permissions — so the second attempt could never have worked. A classic PAT with the `repo`
scope pushed on the first try.

Gotcha worth remembering: `GET /repos/:owner/:repo` reported `permissions.push: true` for a token that
could not push. That block reflects the *authenticated user's* rights on the repo, not what the token
is allowed to do — do not use it to diagnose PAT failures. (`git ls-remote` succeeding while `push`
403s is the reliable signature of "Contents: Read".)

Tokens were passed inline with `-c credential.helper=` so nothing was written to `.git/config` or a
credential store; `origin` is still the plain `https://github.com/sarvesh-101/leadbridge.git`.

**Deploy verified.** Render rebuilt on push; the new build was live ~2 min later. There is no
build-hash endpoint, so it was detected behaviourally on `/admin/system/health`:

| endpoint | old build | new build |
| --- | --- | --- |
| `/admin/system/health` | `status: healthy`, `redis: "healthy"` | `status: degraded`, `redis: "not_configured"` |
| `/admin/queues/stats` | `available: false` | `available: false` (still correct — no `REDIS_URL`) |

The old build claimed a healthy Redis while the queue endpoint said there was none. That
contradiction is gone, which is the live proof the rewritten health check works.

**Smoke re-run on the new build: 36/36 PASS, exit 0** — 33 read-only admin endpoints + 3 per-client
endpoints all 200, `/admin/dashboard` 401 without a token (the anonymous guard probe included).

**Not verified live:** mandate-cancel-before-deactivate. Exercising it on production would cancel a
real Razorpay subscription, so it stays covered by the 8 regression tests and should be re-checked the
first time a real client is cancelled.

**Next:** step 2 — create the Render Key Value with `maxmemory-policy = noeviction` in the **same
region** as the API service, then set `REDIS_URL` to its internal URL. Every remaining step is
blocked on it.

---

## 2026-12-04 03:50 IST — Go-live step 2 DONE (Redis live); fixed a queue-stats `WRONGTYPE` bug

**Step 2 verified live** after `REDIS_URL` was set on the API service:

| endpoint | result |
| --- | --- |
| `/health` | `status: healthy`, `checks.queues: "healthy"`, `integrations` all configured |
| `/admin/system/health` | `status: healthy`, `checks: { postgres: healthy, redis: healthy }` |
| `/admin/queues/stats` | `available: true`, all 7 queues listed |
| `/admin/dashboard` | `systemHealth: { postgres: connected, redis: connected }` |

The queue layer is no longer the blocker.

### The bug the first real job found

The moment a queue actually held a job, `/admin/queues/stats` returned for it:
`{"name":"notification","error":"WRONGTYPE Operation against a key holding the wrong kind of value"}`
— while still reporting `available: true` and silently leaving that queue out of the totals.

**Root cause:** BullMQ v5 does not use one Redis type for all job states. Its own
`commandByType` (`bullmq/dist/cjs/classes/queue-getters.js`) is the source of truth:
`wait` and `active` are **lists** (`llen`/`lrange`), while `delayed`, `failed` and `completed` are
**sorted sets** (`zcard`/`zrange`). `queues.ts` used `llen`/`lrange` for all five. With zero jobs
the keys don't exist, Redis returns `0` and nothing throws — which is why every earlier smoke run and
all 36 checks passed. The bug only appears once a queue has completed or failed something, i.e.
exactly when an operator would be looking at it.

**Second bug in the same block:** `latestError` did `JSON.parse(lrange(':failed')[0])`. In v5 the set
member is a **job ID**, not job JSON — the reason lives on the job hash as field `failedReason`. So
it would have thrown (or parsed nothing) even after the type fix.

**Third and fourth:** `/admin/queues/:name/retry` and `/admin/queues/:name/flush-completed` counted
with `llen(':failed')` / `llen(':completed')` before and after — both would throw `WRONGTYPE` on any
queue with real failures or completions, i.e. both admin mutation buttons were dead in practice.

**Fix (`server/src/routes/admin/queues.ts`):** `zcard` for `delayed`/`failed`/`completed`, `zrange
-1 -1` + `hget(:<jobId>, "failedReason")` for `latestError` (a zset index of 0 is the *oldest* job,
so the newest is the last entry), `zcard` in both mutation endpoints, and the key naming comment
corrected to record the list-vs-zset split.

**Tests:** two new regression tests in `server/src/__tests__/admin-routes.test.ts` (10/10 pass) with a
Redis mock that reproduces the real typing — a list command against a zset throws `WRONGTYPE` — so a
regression fails instead of returning a silent `0`. `tsc --noEmit` exit 0. Temporary Prisma probe
used to find the stuck job was deleted; no source change beyond the route and the test file.

**Evidence the queue write path works:** `PendingJob` row (queue `notification`, created
2026-11-28 15:05:00Z while Redis was absent) was replayed at 2026-12-03 22:05:01Z and set to
`COMPLETED`; 25 such rows are all `COMPLETED` and none are `PENDING`.

**Deploy:** the fix is committed locally but **not pushed** — the step-1 PAT was revoked after use,
as instructed. Push with a classic PAT, let Render rebuild, then re-read `/admin/queues/stats`: the
`notification` queue must report a real `completed` (or `failed` + `latestError`) count instead of the
`WRONGTYPE` object. That reading is also the last missing piece of step 2's verification.

**Next:** step 3 — one lead end-to-end in production, watching the `call` queue move
`delayed` → `waiting` → `active` → `completed`.

---

## 2026-12-04 04:15 IST — Queue-stats fix deployed; found owner notifications were never delivered

**Pushed and deployed.** `1426be3` went up with a classic `ghp_` PAT on the first try. A fourth
fine-grained attempt (`github_pat_…`) again returned `403 denied to sarvesh-101` — Contents: Read
only, as with the previous three. Classic PAT is the only working path until a deploy key exists.

There is no build-hash endpoint, so the new build was detected behaviourally: `/admin/queues/stats`
returned the `WRONGTYPE` object at 22:37:14Z and the real numbers by 22:38:15Z (~75 s after push).

**Step 2's consumption proof, finally real:**

```json
{"name":"notification","waiting":0,"active":0,"delayed":0,"failed":1,
 "completed":0,"paused":false,"total":1,"latestError":"Lead or Client not found for notification"}
```

That is a worker having consumed a job and recorded a reason — exactly what the endpoint could not do
before. It also shows `latestError` reads `failedReason` off the job hash (the v5 fix) rather than
trying to `JSON.parse` a job id.

### The bug that failure uncovered

All 25 replayed `PendingJob` rows are queue `notification`, type **`ACCOUNT_SUSPENDED`**, `attempts=0`,
and every payload has `leadId: ""`. Both producers pass it that way on purpose —
`cron/dunning.ts` (`sendDunningFinal`) and `cron/unpaid-activation.ts` — because the message goes to
the **broker**, not to a lead.

`notification.worker.ts` did this before sending anything:

```ts
const lead = await prisma.lead.findUnique({ where: { id: leadId } });   // id: "" → null
if (!lead || !client) throw new Error(`Lead or Client not found for notification`);
```

So **every suspension / unpaid-activation notice threw before it could send** — in demo mode and in
real mode. A broker whose mandate failed was suspended with no WhatsApp, no SMS, no email telling
them why or how to reactivate. Production had no real customer, so nothing was lost; step 5 (first
real paying customer) is what would have made it expensive.

**Related reporting trap, documented not changed:** `redis-recovery` marks a `PendingJob`
`COMPLETED` as soon as `queue.add` succeeds, so those 25 rows claimed success while the jobs were
failing in the worker. That status means *re-enqueued*, not *delivered*. Left as-is deliberately —
it is the spool's hand-off state — but do not read `PendingJob.status = COMPLETED` as proof of
delivery.

**Fix (`server/src/workers/notification.worker.ts`):** a lead is now fetched only when `leadId` is
non-empty. `client` is always required; a lead is required **only** for `recipient === "customer"`
(the customer's phone lives on the lead). Errors are split into `Client not found for notification`
and `Lead not found for customer notification` so `latestError` names the actual cause. Every
`lead.*` read in a template now uses optional chaining with a `""` / `client.ownerName` fallback, so
an owner job without a lead renders instead of throwing. Behaviour with a lead present is unchanged.

**Tests:** new `server/src/__tests__/notification-worker.test.ts`, 4/4 pass
(`--pool=forks --maxWorkers=1 --minWorkers=1`), `tsc --noEmit` exit 0. It mocks `bullmq` to capture
the processor and pins: a lead-less `ACCOUNT_SUSPENDED` owner job is delivered (and never queries
`lead` with an empty id); a customer job without a lead still throws; an owner job with no client
still throws; a lead-backed owner job still uses the lead's name and phone.

**Not verified live:** the actual WhatsApp send. The one way to prove it end-to-end is
`POST /admin/queues/notification/retry`, which would deliver the queued
`Gs Techno — Account suspended due to non-payment` message to that account's `ownerWhatsapp`. That
sends a real, misleading WhatsApp, so it is deliberately left for the owner to approve.

**Next:** deploy this fix, then step 3 (one lead end-to-end).

---

## 2026-12-04 04:45 IST — Owner-notification fix proven live; step 3 sandbox prepared and lead queued

**The retry proved the fix (owner approved the message).** `POST /admin/queues/notification/retry`
returned `{"message":"Retried 1 jobs in 'notification' queue","retried":1}`. 12 s later the queue
read:

```json
{"name":"notification","waiting":0,"active":0,"delayed":0,"failed":0,
 "completed":1,"paused":false,"total":0,"latestError":null}
```

`failed: 0, completed: 1` on the job that had failed every attempt since it was first enqueued. That
closes the loop the 04:15 entry left open: the deployed worker accepts a lead-less owner
notification and the WhatsApp provider call does not throw. Delivery to the handset itself still
needs a human look at the phone — provider acceptance is not proof of receipt.

### Step 3 sandbox — only one account *can* dial

Read from production before choosing a sandbox:

| account | planStatus | AI agent | caller ID |
| --- | --- | --- | --- |
| `Gs Techno` `cmszxtsl40002nzwckak3fk7i` | PAST_DUE | `215996` | `phoneId 2860` |
| `Diag Check` | PAST_DUE | none | none |
| other 10 fixtures | CANCELLED | none | none |

`call.worker.ts` throws `Client <id> has no AI agent configured` when `omniAgentId` and
`omnidimensionAgentId` are both empty, so **`Gs Techno` is the only account in production that can
place a call at all.** Ingest also rejects non-`TRIAL`/`ACTIVE` with `402 Account inactive`, so the
status had to change.

**`PAST_DUE → TRIAL`, not `ACTIVE`** — deliberately. `Gs Techno` still holds `razorpaySubId
sub_U2k0f52sfZdEmO` and a **`PENDING`** Subscription row (₹707.99 Pro, created 2026-11-21, zero
Payment rows). `cron/unpaid-activation.ts` sweeps `planStatus: ACTIVE` + `razorpaySubId != null` +
a live-looking subscription with no successful charge, **hourly at `:05`**. Setting `ACTIVE` would
have demoted the account within the hour and fired a suspension WhatsApp mid-test. `TRIAL` is
invisible to that sweep and to dunning (already at step 3 for this account, so it skips).
`trialEndsAt` was pushed to 2026-12-06 so `cron/trial-expiry.ts` (`0 8 * * *` **UTC** = 13:30 IST)
cannot flip it either. Revert to `PAST_DUE` after the test.

**Webhook source created** without touching the demo password (a Prisma insert with the same fields
the `POST /client/settings/webhooks` route writes; the token comes from the column default):
source `Manual Test` `cmx85sxy00002n6fpbdzqfzwt`, parser `{"name":"name","phone":"phone"}` so it
uses `parseWithMapping` instead of a name-keyed parser. Verified with an empty body —
`400 {"error":"Invalid phone number"}` proves the token resolves and the status gate passes without
creating a lead.

### Ingest run — and two traps it exposed

**Trap 1: 30-day phone dedupe.** The first attempt with the account's own number returned `200` with
`duplicate: true` and the *2026-11-21* lead — `lead-ingestion.service.ts` dedupes by phone over 30
days. Nothing was created and no call was queued. All numbers this account has ever used were listed;
`+919892265916` (last seen 2026-10-28) is outside the window, so the real test used it.

**Trap 2 (checked, not a bug):** the out-of-window branch calls `enqueueCall` again for the same
`jobId` while the current job is still active. `safeAdd` does `q.add(jobId, data, {delay})` — that
`jobId` is the job **name**, no custom id is set, so BullMQ does not dedupe the re-queue. Verified
empirically below.

**Result:** lead `cmx85yalh00047suvjmji1eyt` created, `status: PENDING`, `duplicate: false`,
`source: "Manual Test"`. `call` queue → `delayed: 1` at 23:06Z (the 10-minute first-call gate).
At **23:16:25Z**: `{"delayed":1,"completed":1,"failed":0}` — the original job ran at 23:15:54Z,
found the window closed (05:15 IST), re-queued itself with window-start + 0–30 min jitter and exited.
One job delayed for the **09:00–09:30 IST** window; nothing dropped, nothing dialed at 5 a.m.

### Still open

- The dial itself (09:00–09:30 IST). All 11 historical leads on this account are `NO_ANSWER` — not one
  ever connected, so a second no-answer would point at the agent/caller-ID leg, not at scheduling.
- Step 4 is smaller than the plan claims: 10 of 12 accounts are already `CANCELLED`, `DELETE` only
  sets that status again, and **`scripts/cleanup-test-clients.ts` matches none of the 12** (its
  hard-coded list is `Demo Real Estate`, `Prime Realty`, `Test Realty`, `GsTechno`, `GsTechno
  Telecom`), so it would print "No test/demo clients found" and change nothing. Real cleanup needs
  deletion by explicit id, deliberately not done before step 3 passes.
- `Gs Techno` is `TRIAL` with `trialEndsAt` 2026-12-06 — **revert both** after the test so a sandbox
  account never counts as live MRR.

---

## 2026-12-06 ~03:10 IST — Step 4 attempted; delete bug found; step 3 reality + step 5/6 parked

**What was supposed to happen:** delete the 11 test/fixture accounts by id via `DELETE
/admin/clients/:id`, keep `Gs Techno` as the only sandbox, so admin MRR/growth/churn reflects reality.

**What actually happened:** the delete ran (exit 0) but did nothing — `/admin/clients` still shows all
12 accounts (11 `CANCELLED` + 1 `TRIAL`). Root cause: every `.cjs` verifier written this session put
the `https.request` callback as a *property* of the options object instead of as the third argument:

```ts
// BROKEN — callback is absorbed as an unknown options property, request fires with no handler
var r = https.request(url, { method, headers: {…}, function(res){…} });

// CORRECT — callback is the third argument
var r = https.request(url, { method, headers: {…} }, function(res){…});
```

The broken form never attached a response handler, so the promises never resolved/rejected and the
DELETE/GET bodies were never read. Confirmed by a corrected debug probe (`verify-debug.cjs`) that uses
the right signature: it reads the full `/admin/clients` body (20459 bytes, 12 clients) and writes the
output file successfully.

**Verified live state (corrected probe, exit 0, output written):**

- `/admin/clients` → `total: 12`, `by planStatus: {CANCELLED: 11, TRIAL: 1}`, all 12 ids present.
- Only `cmszxtsl40002nzwckak3fk7i` (Gs Techno) has an AI agent (`215996`) + caller ID (`2860`,
  `+918048799872`); the other 11 have `agent: null, callerId: null, phone: null`.
- `scripts/cleanup-test-clients.ts` is still stale and was **not** used (hard-coded names match none of
  the 12 real accounts).

**Next action (step 4, re-run with the correct `https.request` signature):**

- Delete by id: `cmun24rkc000113vpd41fjguo`, `cmt4jbq0o0001aimw20cbt7wn`,
  `cmt4hqttb00091rmi0iecv5yq`, `cmt4hq2vq00071rmiysfzqv3p`, `cmt4hi9p800051rmidu6jl0i9`,
  `cmt4hho3q00031rmicmoexfd7`, `cmt4hh4kx00011rmi71d7t99j`, `cmszzv66b000jnzwc03pgotoo`,
  `cmszyu1su0008nzwcwkqhynvr`, `cmszyazlc0006nzwc5155qo64`, `cmszy6c680004nzwc5j724m2k`.
- Expect: `total: 1`, only `cmszxtsl40002nzwckak3fk7i` (Gs Techno) remains.
- `DELETE /admin/clients/:id` cancels provider subscriptions first — all 11 have `razorpaySubId: null`
  so there is nothing to cancel; safe to run.

**Step 3 reality (2026-12-06 ~03:10 IST):** the step-3 dial already happened (2026-12-04 09:28 IST,
`cmx8gez9n000agng5p3lzzly5`, status `FAILED`/`NO_ANSWER`). The lead `cmx85yalh00047suvjmji1eyt` is
`status: NO_ANSWER`, `bookingId: null`, `callsThisMonth: 0` — the full path (ingest → dial → call
logged → booking → credit) did **not** complete; it stopped at "call logged (FAILED)". The dial window
(09:00–09:30 IST on 2026-12-04) is past, and there is no admin endpoint to re-queue a call for an
existing lead (the call worker only enqueues on fresh ingest, which would dedupe the phone as a
duplicate within 30 days). So step 3 is **not complete** — one lead has not traversed the whole path.

**Steps parked:**

- **Step 5 (first real Razorpay customer):** blocked — needs a real paying customer to run a checkout,
  not something this machine can fabricate.
- **Step 6 (credential rotation):** blocked — needs the owner to approve new values for the admin
  password, the GitHub PAT, the Supabase password and `EMAIL_WEBHOOK_SECRET`, and to revoke the live
  `ghp_REDACTED` PAT that was pasted into chat.

**What's真正 blocked on the owner (not code):**

- WhatsApp delivery proof — business number `+91 72088 55916` is still
  `code_verification_status: EXPIRED`, `name_status: PENDING_REVIEW`, `quality_rating: UNKNOWN`,
  `is_official_business_account: false` in Meta Business Manager. Owner must finish phone verification +
  name approval, then retry the queued `ACCOUNT_SUSPENDED` owner notification and read the
  `ownerNotification` status + any `AuditLog`. The code fix (committed `4f434ec`) only makes the next
  failure visible; it does not fix Meta's side.

**Files written this session:**

- `scratch-cjs/verify-debug.cjs` — corrected probe (callback as 3rd arg), reads `/admin/clients` fully,
  writes `scratch-cjs/verify-debug-out.txt` (34 lines). Exit 0.
- `scratch-cjs/verify-final.cjs` — final verification script (correct signature), writes
  `scratch-cjs/verify-final-out.txt` (but hit a parse bug on the body — total was undefined because the
  response was read by the broken earlier scripts that left the promise unresolved; the debug probe above
  is the authoritative one).
- `scratch-cjs/verify-once*.cjs`, `scratch-cjs/dtc*.cjs` — earlier attempts with the broken signature;
  all wrote stdout but never wrote their output files (callback absorbed, promise never resolved).

**Commit/push:** pending — will commit the dated entry + the corrected scratch-cjs probes (as a doc/
debug artifact, not a source change) once step 4 re-run passes.

---

## 2026-12-08 — Re-dial endpoint committed; v1 cut line set

**What was actually blocking step 3:** once a dial fails there was no way back in. Re-ingesting the
same phone is dedupe-suppressed for 30 days, `POST /client/leads` does not enqueue, and the call
worker only enqueues on fresh ingest — so a NO_ANSWER lead was permanently un-dialable without
writing a scratch script against Redis. That was a product gap, not a test problem.

**Fix (`74fa053`):** `POST /admin/leads/:id/re-dial` enqueues a fresh QUALIFICATION attempt on an
existing lead and writes nothing itself (the worker still creates the Call row). Gates mirror the
worker's pre-dispatch checks so it cannot queue a job that will be skipped: callable status
(PENDING / NO_ANSWER / CALL_FAILED), `callAttempts < maxAttempts`, account TRIAL/ACTIVE, trial
lead cap. Attempt is `callAttempts + 1` — the same counter the worker increments atomically — not a
count of Call rows, which drifts when a dispatch fails after the row is created. Idempotent: a
pending job for that attempt is returned instead of enqueued twice. Out-of-window calls get the
delay to the next 09:00 IST window start. Redis-down falls back to the `PendingJob` spool and says
so (`via: "db-pending-job"`).

**Verified:** `tsc --noEmit` exit 0; `vitest run src/__tests__/lead-retry.test.ts` → **10 passed**
(404/409/403 gates, attempt numbering, window delay, idempotency, DB spool, 503). Not yet verified
live — the build is local, `origin/main` is 1 commit behind, and pushing needs a classic PAT with
`repo` scope (fine-grained tokens still 403 — see the 2026-12-04 03:15 IST entry).

**Decision recorded at the top of this file:** v1 is four gates (G1 one lead end-to-end · G2 one
paying customer · G3 three trials · G4 hygiene). Feature freeze until G1 passes. Everything else —
rebrand, mobile sweep, infra renames, WhatsApp verification — is deferred to the list in that section.

**Next action:** push and deploy, then re-dial lead `cmx85yalh00047suvjmji1eyt` to a number that
will be answered and watch `/admin/calls` + the lead's credit decrement.

## 2026-12-11 ~06:55 IST — Stage A deployed and verified; re-dial queued for 09:00

**Push (A3).** `2d39053..ba2bc49` — all 7 commits on `origin/main`. Classic PAT used once in the
push URL, never written to disk: `git config --local` has no `credential`/`url.*` entries, no global
`credential.helper`, no `~/.git-credentials`. `git status -sb` shows no `[ahead]`.
**Still open:** the token at GitHub → Developer settings must be deleted ("Delete" next to
`leadbridge push`). 0.3 stays unticked until that is confirmed.

**Deploy (A4) — all four probes matched.** `GET /health` → `healthy` (db/redis/queues healthy,
whatsapp/voice/sms configured). admin `GET /admin/system/health` → `healthy`, postgres + redis
`healthy`. `POST /admin/leads/does-not-exist/re-dial` → **404 `{"error":"Lead not found"}`** (it was
the generic Fastify route-not-found before the build; the 401-then-404 flip is what proves the new
code). `scripts/admin-smoke.cjs` → **36 passed, 0 failed**.

**Re-dial (B1) — queued.** First attempt returned the documented `403 Client account is PAST_DUE`,
not the TRIAL state the plan assumed: Gs Techno's `trialEndsAt` (2026-12-06) had passed, so the
account had already been demoted. Flipped to `planStatus: TRIAL` via `PATCH
/admin/clients/:id/status` (that route writes `planStatus` only — safe and reversible). Re-dial then
returned `queued: true`, `via: redis`, job `call:cmx85yalh00047suvjmji1eyt:QUALIFICATION:3`,
attempt 3. `/admin/queues/stats` → `call`: **delayed 1, failed 0**. Credits are not the blocker for
this account: `totalAvailable` 997 calls, `usedThisMonth` 0, Growth 500/mo + 497 rollover.

**A trap found before it cost the phone window.** The re-dial route only gated on `planStatus` at
enqueue time, but `cron/trial-expiry.ts` runs **daily at 08:00** and sets `planStatus: PAST_DUE` on
any `TRIAL` client whose `trialEndsAt` is in the past — and `call.worker.ts` blocks anything that
is not TRIAL/ACTIVE. With the stale `trialEndsAt`, the 08:00 cron would have reverted the account an
hour before the 09:00 dial and the call would have failed as "account not active", with the phone
already in hand. Neutralised by extending `trialEndsAt` to `2026-12-12T23:59:59Z` while keeping
`planStatus: TRIAL`.

**B5 revert snapshot (pre-test values, restore exactly these):**
- `cmszxtsl40002nzwckak3fk7i` (Gs Techno): `planStatus = PAST_DUE`, `trialEndsAt =
  2026-12-06T23:01:45.070Z`

**Next action:** B2 — be holding `+91 98922 65916` from 08:55 IST; the dial comes from
`+91 80487 99872` and fires at 09:00. Then B3 reads the call row, transcript and credit decrement.

**D1 agent half done (parallel, 2026-12-11).** Plan IDs re-confirmed against
`server/razorpay.plan-map.json`: Starter `plan_TzZx6AnyZg1COc` · Growth `plan_TzZx6i9gxjn14t` · Pro
`plan_TzZx7HGbGReXSR` (monthly; annual IDs also present). Signed-webhook test against the live API:
good signature → **HTTP 200 `{"status":"received"}`** (1517 ms), deliberately wrong signature →
**HTTP 401 `{"error":"Invalid signature"}`**. The 200 proves Render's `RAZORPAY_WEBHOOK_SECRET` is
byte-identical to the 48-char value in `server/.env` (prefix `8e99…`), so that is the value to paste
into the Razorpay dashboard webhook. Remaining D1 items are yours: create the webhook with the seven
events, and pick GROWTH (Starter defers 30 days and produces no PAID invoice on day 0).

## 2026-12-11 ~07:30 IST — Pre-dial pre-flight: B2 is armed, and the dial path is proven twice

Run 100 minutes before the 09:00 window, read-only, with `scratch-cjs/preflight-b2.cjs`
(output `scratch-cjs/preflight-b2-out.txt`).

**Pre-flight state — everything the 09:00 dial needs is in place:**

| Check | Value |
|---|---|
| `call` queue | `delayed: 1`, `active: 0`, `failed: 0`, `completed: 5` — the re-dial job is still parked |
| Gs Techno | `planStatus: TRIAL`, `trialEndsAt: 2026-12-12T23:59:59Z`, agent `215996`, caller ID `2860` `+918048799872`, `callsThisMonth: 0` |
| Credits | `callsUsed 0 / totalAvailable 997` (`rolloverCalls 497`) — not the blocker |
| Lead | `NO_ANSWER`, `callAttempts 2/3`, `bookingId: null`, two call rows (`NO_ANSWER`, `FAILED`) |

**⚠️ This is the last attempt.** `callAttempts` is already **2 of `maxAttempts` 3**, so the queued
job is the final one. A no-answer or failure here burns the lead: G1 then needs a fresh lead on a
number that has not been dialled in the last 30 days (`lead-ingestion.service.ts` dedupes by phone
for 30 days) — or a `maxAttempts` bump on this one.

**⚠️ Wake the API before 09:00.** The BullMQ worker runs in-process on Render, so a spun-down
service delivers no delayed job. Open the site (or hit `/health`) at **08:55 IST** and keep it warm
through the window; a job promoted by a cold start lands late and may miss 09:00–09:30.

**The dial path itself is no longer unproven** — it has completed twice in production, both through
`/voice/test-call` on Gs Techno (`inspect-completed-calls.cjs` → `scratch-cjs/completed-calls-out.txt`):

| Call | When | Duration | Transcript | Result |
|---|---|---|---|---|
| `cmxck8rin000369h6oq5nit8n` | 2026-12-07 00:57Z → 01:02Z | **176 s** | 2111 chars, real Q&A (budget 35–45 lakh) | lead `FAQ_ONLY`, no booking |
| `cmxces1ic0003rxczjgthu1ao` | 2026-12-06 22:24Z → 22:39Z | **155 s** | 2153 chars | lead `FOLLOWUP_D1`, **`bookingId` set** |

So Omnidim agent `215996` + caller ID `2860` place calls, the webhook finds them by
`omnidimensionCallId`, transcripts land, extraction runs and bookings are created. The two test-call
leads correctly do **not** consume the monthly lead/call caps (deliberate, see the note in
`routes/client/voice.ts`) — which is why `callsThisMonth` is still 0. What remains unproven is only
the **ingest → dial → credit** leg, which is exactly what the 09:00 job exercises.

**Also changed:** the `Call` model's duration column is **`duration`** (seconds), not `durationSec`.
`verify-b3.cjs` reads `duration` and falls back to `durationSec`.

**B3 is now one command.** `node scratch-cjs/verify-b3.cjs` (read-only) prints the new call row,
duration, transcript head, lead status/booking, credit movement and queue counters, then a 9-line
PASS/FAIL verdict against these baselines — **queue `completed` 5 / `failed` 0 · `callsThisMonth` 0 ·
`callsUsed` 0 / `totalAvailable` 997 · 2 call rows on the lead**. Dry run on 2026-12-11 07:25 IST:
**0/9 — `G1 NOT YET`**, as expected before the dial (output `scratch-cjs/verify-b3-out.txt`).

**Next action unchanged:** B2 — phone in hand 08:55–09:35 IST, keep the API warm, answer
`+91 80487 99872`, talk 60–90 s and agree to the site visit, then run `verify-b3.cjs`.

## 2026-12-16 ~03:15 IST — 12-11 dial failed at the provider; caller ID fixed, attempt 4 queued

**What happened to the 12-11 09:00 dial.** `verify-b3.cjs` → **2/9, G1 NOT YET**. The queued job ran
and created call `cmxifgxnr000ace71hswradn6` at 09:00:02 IST, but Omnidimension rejected the
dispatch: **404 `number_not_found` — "From Number With id 2860 not found or access denied"**. The
phone never rang; the lead stayed `NO_ANSWER`, `callAttempts` 3/3, no transcript, no booking, no
credit movement. Queue `completed` went 5 → 6, `failed` 0. The sandbox was reverted by the 08:00
cron and is `PAST_DUE` (trial ended 2026-12-12).

**Provider check.** `GET /api/v1/phone_number/list` on the live OmniDimension key returns **one**
number: id **9101**, `+91 80454 40022`, bought 2026-12-15, KYC `completed`, `outbound_bot_id` 215996
(GS TECHNO Property Assistant), auto-renew on. Number 2860 / `+91 80487 99872` is gone from the
account — that was the whole failure, not our code. Agent 215996 still exists.

**Fix applied (all reversible):**
- `PATCH /admin/clients/cmszxtsl40002nzwckak3fk7i` → `omniPhoneNumberId = 9101`,
  `omniPhoneNumber = +918045440022`.
- Sandbox back to `planStatus = TRIAL`, `trialEndsAt = 2026-12-16T18:29:59Z` (23:59:59 IST today,
  after today's 08:00 trial-expiry cron and after the 09:00 window).
- Lead `cmx85yalh00047suvjmji1eyt`: `maxAttempts` 3 → **4** (attempt 3 was burnt on the provider
  404, not on a real dial).

**Re-dial queued.** `POST /admin/leads/cmx85yalh00047suvjmji1eyt/re-dial` → `queued: true`, `via: redis`, job
`call:cmx85yalh00047suvjmji1eyt:QUALIFICATION:4`, attempt 4. `/admin/queues/stats` → `call`
**delayed 1, failed 0**. Lead `NO_ANSWER`, `callAttempts 3/4`.

Note: the dial is a re-dial job, not a fresh webhook ingest — the fresh-ingest leg of G1 is still
unproven.

**B5 revert snapshot (new pre-test values):**
- `cmszxtsl40002nzwckak3fk7i` (Gs Techno): `planStatus = PAST_DUE`, `trialEndsAt =
  2026-12-12T23:59:59.000Z` (as it was after the 12-11 attempt). Keep caller ID 9101.

**Next action — B2: YOU.** Phone in hand from **08:55 IST**; wake the API (open the site or hit
`/health`) so the worker is not cold; the dial now comes from **`+91 80454 40022`** (not the old
number); answer 09:00–09:30 IST, talk 60–90 s, agree to a site visit; then the agent runs
`verify-b3.cjs`.

**Still open from earlier:** local `main` is **3 docs commits ahead** of `origin/main`
(`ecc60db`, `b356ea1`, `7a5c29e`) — needs a classic PAT with `repo` scope from you to push, and the
12-11 PAT still needs deleting on GitHub. D1 dashboard webhook + Sentry project + voice funding
remain yours.

**2026-12-16 — E1 Sentry done (task 13, 2.5.1).** `SENTRY_DSN` set on Render `leadbridge-api` by
the user. Code commit `7589a09` pushed to `main` and deployed: `error-reporting.ts` now sends
`release` (`leadbridge@<commit7>` from `RENDER_GIT_COMMIT` / `APP_RELEASE`), `environment`
(`NODE_ENV`), `server_name`, and tags `service`/`context`; added admin-only
`POST /api/v1/admin/error-reporting/test` (returns `{ sent, release, dsnConfigured, message }`).
Alert rule on: "Send a notification for high priority issues" (new issue email).
Test call on prod as `support@converza.tech` → HTTP 200 `sent: true`, `release:
leadbridge@7589a09`, `dsnConfigured: true`. Sentry issue `ebdfe9bee22b498f9ea394770d7119fe`
("Deliberate test error from /admin/error-reporting/test") shows release `leadbridge@7589a09`,
environment `production`; alert email received. **Reminder:** admin password was typed in chat
on 2026-12-16 — change it; old 12-11 GitHub PAT still to delete.

**2026-12-17 — E2 backup + restore drill done (task 14, 2.5.2).** Supabase project is on the
**Free plan** — no Supabase backups and no PITR, so we rely on our own dump job.
Scheduler is **Option B, GitHub Actions** (`db-backup.yml`): 336 runs, all success, newest
`2026-12-16T20:35Z` (`main`). Private bucket `db-backups` already exists and holds **179
dumps** since 2026-10-13 (newest `converza_20261216_203516.sql.gz`, 97,548 bytes).
Restore drill: downloaded the newest dump, ran a throwaway PostgreSQL 17.9 server on port
55432 in `tmp/pg-restore/`, restored with `psql` (36 public tables; only 4 errors, all from
Supabase-only `supabase_vault` extension / `vault.secrets`, no app tables affected).
Row counts — prod vs scratch: `Client` 1/1, `Lead` 15/15, `Call` 18/18. **Match.**

**2026-12-17 — 12-16 09:00 dial: outbound rang, callback was a real AI booking, but not recorded.**
User report: phone rang at the set time (09:00 IST), user did not pick up, then called the AI
number back. Checks against OmniDimension call logs and our DB:
- Outbound call row `cmxpko7kf0077ce71ck5d4mjy` created 09:00:03 IST. OmniDimension log `13439408`
  (`call_sid call_1797391805600_6ebfbdf0`, from `+918045440022` to `+919892265916`) = **no-answer,
  0 s**, logged 09:01:01 IST. Webhook landed; call row `NO_ANSWER`, lead `NO_ANSWER`, attempts 4/4.
- **09:03:43 IST: inbound call `13439515` (`call_sid 1797391886.3166`) from the user to
  `+918045440022`, 132 s, status completed (`hangup_source: user`).** Real qualification transcript
  (1,897 chars): budget 35–50 lakh, New Bombay, 1 BHK, timeline 2027, 50% cash + 50% loan,
  investment; extracted `call_outcome: booked`, `booking_date: 2026-12-23`, `booking_time: 5:00 PM`.
- **That inbound call is not in LeadBridge.** It has no Call row (the product only records outbound
  calls it starts). The webhook lookup found no matching row and the `webhook-retry` queue gave up:
  `failed: 6`, latestError `Call record 1797391886.3166 not found after retry 1`. Lead is still
  `NO_ANSWER`, no transcript, no booking, credits unchanged. G1 verdict `verify-b3.cjs`: **3/9**.
- **Decision (user: "whichever is better") — Option A:** retry the outbound dial. Prep done:
  client Gs Techno back to `TRIAL`, `trialEndsAt = 2026-12-17T18:29:59Z` (23:59:59 IST today);
  lead `maxAttempts` 4 → **5** (callAttempts 4, status `NO_ANSWER`). Re-dial (attempt 5) will be
  queued on the user's READY, inside the 09:00–21:00 IST window.
- Inbound-call handling moved to the deferred list (not needed to pass G1; it is a real gap).
- B5 revert snapshot unchanged: Gs Techno `planStatus = PAST_DUE`, `trialEndsAt =
  2026-12-12T23:59:59.000Z`.

**2026-12-17 — G1 PASSED: re-dial attempt 5 completed with transcript, booking and credit decrement.**
User picked up the attempt-5 re-dial and talked. `node scratch-cjs/verify-b3.cjs` → **9/9 — G1 PASSES**:
- Call `cmxr243t7001948vmgftroeon` (created 2026-12-17T04:26:04Z = 09:56 IST): `COMPLETED`,
  duration **97 s**, transcript **1232 chars** (budget 6 crore, Andheri, site visit agreed).
- Lead `cmx85yalh00047suvjmji1eyt`: `BOOKED`, `callAttempts 5/5`, `bookingId
  cmxr26ozg001g48vm4aa0050b`, score 65.
- Booking `cmxr26ozg001g48vm4aa0050b`: `CONFIRMED`, 2026-12-17 11:00 AM, Mumbai, `sourceCallId` =
  the completed call.
- Credit decrement: `rolloverCalls` 497 → 495, `totalAvailable` 997 → 995; `callsThisMonth` stays 0
  because consumption order is prepaid → rollover → monthly. `CreditTransaction` rows for the call:
  `BROKER_CALL` marker + `CONSUME` ₹7.44 (2 min × ₹4.6/min).
- Queue: `completed` 5 → 10, `failed` 0, `delayed` 0, `active` 0.
- `verify-b3.cjs` credit checks fixed: they looked only at `callsThisMonth` (misses rollover
  consumption) and the broker-credits list drops a client once it is `PAST_DUE`; now they fall back
  to the client row and count rollover/prepaid movement.

B5 close-out done (`scratch-cjs/close-g1.cjs --apply`): Gs Techno back to `PAST_DUE`,
`trialEndsAt = 2026-12-12T23:59:59.000Z`, caller ID kept `9101 / +918045440022`.
Caveat: G1 passed through the admin re-dial, not fresh webhook ingest → dial. The fresh-ingest leg
is still unproven.

**Next action:** task 7 — C1 `/setup` on a throwaway account (needs the deployed build; `/setup` has
never run in production). Then C2 email forwarding and C3 voice funding.

**2026-12-18 — 1.6.1 done (task 7, C1): `/setup` completes on the throwaway account.**
- Pushed `6faa204` (setup wizard fix: cartesia voice default + client `/choose` endpoint) and
  `37da067` (test mock fix) to `main` with the PAT the user supplied. `origin/main` is now
  `37da067`. Render is Live (agent create returned 201). Vercel is Live: the `/setup` chunk is now
  `page-a17dd0f6222e811a.js` (`phone-numbers/choose` present, `phone-numbers/attach` gone).
- Cleared Gs Techno's caller ID (`omniPhoneNumberId`/`omniPhoneNumber` set to null; it still holds
  agent 215996) so the only platform number (9101) could be chosen by the throwaway.
- `scratch-cjs/setup-c1.cjs` against prod: login 200 → `/me` 200 → phones lists 9101 (unassigned) →
  `POST /voice/agents` **201** (OmniDimension agent **295731** "test AI Agent") → PATCH `/me` +
  `POST /territories/claim` 200 → `POST /voice/phone-numbers/choose` **201** (`agentAttached` true) →
  PATCH `{phoneSetupStatus: LIVE}` 200.
- Throwaway row `sales@gstechno.info` (`cmxspb330003e48vms35o7grm`): `omniAgentId 295731`,
  `omniPhoneNumberId 9101`, `omniPhoneNumber +918045440022`, `phoneSetupStatus LIVE`, city Pune /
  zone Kothrud, leadSources 99acres + magicbricks. OmniDimension number 9101: `active_bot_id 295731`.
- Dashboard API as the throwaway (all 200): `/me`, `/dashboard`, `/me/usage`, `/leads`, `/calls`,
  `/voice/agents`, `/voice/agent-id`, `/voice/phone-numbers`, `/settings/webhooks`, `/billing`,
  `/notifications/unread-count`, `/forwarding/address`, `/integrations`.
- Checks were API-level (same calls the wizard makes) plus deployed-bundle inspection; no browser
  click-through was done.
- Note: `onboardingComplete` stays `false` — client `PATCH /me` allow-list drops it. No route reads
  that field, so the dashboard is not blocked.
- CI: `integration-status.test.ts` failed on `main` because its mock had no `fastify.post` (admin
  error-reporting route). Added `post: vi.fn()` (`37da067`); that file is 6/6 green. Full suite
  before the fix: 333 passed / 6 failed, all 6 in that file.
- Number state: 9101 now belongs to the throwaway; Gs Techno has no caller ID until a number is
  bought or moved back. The PAT typed in chat on 12-18 should be deleted; the 12-11 PAT too.
- **Next:** task 8 (C2, needs Gmail app password), task 9 (C3, needs voice minutes funded), task 10
  (D1, Razorpay webhook), task 11 (D2, real customer).

**2026-12-24 — Task 8 (C2) briefed; user closed the tab before Step 1. Resume here.**
- Prod checks today: `GET /health` healthy (database, redis, queues all healthy; voice_ai configured).
  `GET /webhooks/email/status` → `{configured: true, secured: true, forwardingEmail: "sarveshharmalkar1234@gmail.com"}`
  (EMAIL_WEBHOOK_SECRET and FORWARDING_EMAIL/IMAP_USER are on Render). No admin token held.
- Throwaway `sales@gstechno.info` (`cmxspb330003e48vms35o7grm`): `TRIAL`, plan `GROWTH`,
  `inboundToken = 3mcvrhfn4n`. Its forwarding address (from live `GET /forwarding/address`) is
  **`sarveshharmalkar1234+3mcvrhfn4n@gmail.com`** (domain gmail.com, `FORWARDING_DOMAIN` empty).
- Still missing for task 8: the `IMAP_*` values on Render. `server/.env` has no IMAP_* or
  FORWARDING_* (those live only on Render). Agent has no Render API key, so the user must add them.
- User steps given (not yet done):
  1. Gmail `sarveshharmalkar1234@gmail.com` → 2-Step Verification on → App password `Converza` → 16 chars.
  2. Render `leadbridge-api` → Environment: `IMAP_HOST=imap.gmail.com`, `IMAP_PORT=993`,
     `IMAP_USER=sarveshharmalkar1234@gmail.com`, `IMAP_PASS=<app password>`; do NOT set `IMAP_TLS`
     (delete it if it is the string `false`). Save → Render restarts (~3 min).
  3. Forward one real portal enquiry to `sarveshharmalkar1234+3mcvrhfn4n@gmail.com`, then reply "sent".
- Agent checks after "sent": watch `Lead` rows for client `cmxspb330003e48vms35o7grm` (IMAP cron
  runs every 5 min, UNSEEN in INBOX, marks handled mail \Seen, max 50 per cycle). Expect
  `source: "email_forward"`, `rawPayload.matchedBy: "recipient"`. Then user forwards the SAME email
  again → dedupe is by `(clientId, parsed.phone)` within 30 days → expect `duplicate`, no 2nd lead.
  Lead creation may enqueue an AI call that fails until task 9 funds minutes — that is OK for C2.
- Warning given to user: the poller marks ALL unread mail in that Gmail inbox as read; unrelated mail
  is ignored (no lead). A dedicated Gmail or a label (`IMAP_FOLDER`) avoids that if it matters.
- No code changed today; no commits, no push. Working tree: only untracked scratch files.
- **Next:** finish task 8 (user Step 1–3 above), then task 9 (fund OmniDimension 300–500 minutes →
  test dial from throwaway to user phone inside 09:00–21:00 IST), then task 10 (Razorpay dashboard
  webhook + Growth), task 11 (real customer pays). Task 13 (Sentry) and 14 (backup/restore) already
  ticked. Open hygiene for the user: change admin password, delete old PATs (12-11, 12-18).
  Decision still open: whether to move OmniDimension number 9101 back to Gs Techno (it is on the
  throwaway now; Gs Techno has no caller ID).

**2026-12-26 — Task 9 (C3) pre-check: platform credits still 0, but a 12-25 call reached the phone.**
- C2 is ticked on 12-25 (mailbox `ganeshharmalkar123@gmail.com`; lead `cmy2w7g7z00017rhnwqop4ffk` from forwarded MagicBricks mail, `source: email_forward`, `matchedBy: recipient`; resend deduped). Prod `GET /api/v1/webhooks/email/status` → `configured: true, secured: true`. No code change today.
- C3 state (prod DB, read-only): `PlatformCredit` 2026-12 has `totalMinutesPurchased: 0`, `minutesUsed: 8`, `dispatchPaused: false`. Throwaway `cmxspb330003e48vms35o7grm` is `TRIAL` (ends 2027-01-17), agent `295731`, number `9101 / +918045440022`, `phoneSetupStatus: LIVE`.
- OmniDimension log `14228020` (request `13625343`): the auto-call from the 12-25 forwarded lead, bot "test AI Agent", from `+918045440022` to `+919892265916`, **completed 14 s**, `hangup_source: user`, cost **$0.02124** (voice $0.0147 + telephony $0.00654). So the provider wallet had funds and the call reached the phone.
- Mismatch: our Call row `cmy2wkd9700047rhngme3v5vv` is `FAILED` (no transcript/duration), lead `NO_ANSWER` `callAttempts 1/3`; updated 14:30Z. Provider says completed. Cause not yet found (no Render log access). `/calls/logs?limit=1` on provider shows `call_status: completed`; there is no provider balance endpoint to read the wallet directly.
- Open: user to (1) top up OmniDimension Billing (≈300–500 min) or confirm the wallet already has enough, (2) confirm whether they picked up the 12-25 call, then the agent places one test dial from the throwaway to `+919892265916` inside 09:00–21:00 IST and closes task 9.

**2026-12-26 — Task 9 (C3) test dials: two dials placed, provider says no-answer (0 s).**
- User confirmed OmniDimension credit is enough. Placed the test dial from the throwaway via `POST /api/v1/voice/test-call` with `toNumber: +919892265916` (inside the 09:00–21:00 IST window).
- Dial 1: call `cmy4b6hxf001o7rhnme0iiash`, request `13699810`, provider log `14305009` at 11:01:56 UTC — `no-answer`, 0 s, `hangup_source: carrier`, "Not answered", cost $0.
- Dial 2: call `cmy4bc4nk001s7rhn9dmdulsu`, request `13701208`, provider log `14306350` at 11:06:12 UTC — `no-answer`, 0 s, `hangup_source: carrier`, "Not answered", cost $0.
- Both from `+918045440022` to `+919892265916` with bot "test AI Agent". Phone did not connect on either try.
- Both Call rows stay `INITIATED` and both leads stay `CALLING` in our DB — the call-end webhook did not update them. This is the same gap seen on the 12-25 call (provider `completed`, DB `FAILED`).
- C3 not ticked yet: needs one dial that the user's phone actually answers.

**2026-12-26 — Task 9 (C3) PASSED: test dial answered, agent spoke, webhook recorded it.**
- First two dials to `+919892265916` were `no-answer` at the carrier (0 s). The third dial to `+917045525531` connected, but the agent was silent (37 s, 0-char conversation). Root cause found on the throwaway agent `295731` ("test AI Agent"): the API-created agent had `bot_call_type: Incoming` (an agent that answers calls), `welcome_message: false`, and **no post-call config** (`post_call_config_ids: []`).
- The missing post-call config explains the DB gap: `omnidimension-agents.service.ts` sent `post_call_actions: { webhook: { url } }`, without `enabled: true`, include fields, extracted variables or trigger statuses. OmniDimension ignored it, so call-end webhooks never fired for any API-created agent. `GET` on the working GS TECHNO agent `215996` showed the correct shape (`Outgoing`, greeting, webhook `465202` with 13 extracted variables).
- Patched agent `295731` with `PUT /agents/295731`: `call_type: Outgoing`, greeting, post-call webhook `474382` → `https://leadbridge-zy4o.onrender.com/api/v1/webhooks/omnidimension/call-events`, include summary + fullConversation + sentiment + extracted_variables, 13 extracted variables (copied from `215996`), trigger statuses `completed, failed, no-answer, busy`.
- Re-dial: call `cmy4bqgym00207rhnc9nq1yl0`, request `13703801`, provider log `14309228` — **completed 227 s**, transcript 2946 chars, cost $0.26451. DB Call `COMPLETED`, duration 227, re-keyed to `call_1798283791099_b815fdb8`, transcript and extracted data stored; lead `cmy4bqgpc001y7rhn4071q96t` → `FAQ_ONLY`, `location: Mumbai`; platform credit `minutesUsed` 8 → 12.
- Note: the wizard-created agent still has the Converza sales prompt (from `resolveAgentSystemPrompt`), not a property-lead qualification prompt. The test call therefore pitched Converza's own free trial. Follow-up: the default prompt for broker agents should be the property qualification script.
- Code fix (uncommitted, typecheck passes): `server/src/services/omnidimension-agents.service.ts` — `call_type: "Outgoing"`, default welcome message when none is given, and the full webhook shape with `QUALIFICATION_EXTRACTED_VARIABLES`. Not deployed yet; new agents created by `/setup` stay broken until Render gets this build.
- C3 ticked. Next: task 10 (D1, Razorpay dashboard webhook + Growth), task 11 (D2, real customer pays).

**2026-12-26 — Task 10 (D1) agent part done; Razorpay dashboard steps sent to user.**
- Live plan check via Razorpay API (GET /v1/plans/<id>, 200 for all three): STARTER `plan_TzZx6AnyZg1COc` ₹17,699 (1769900 paise, monthly, 200 leads), GROWTH `plan_TzZx6i9gxjn14t` ₹41,299 (4129900, 600 leads), PRO `plan_TzZx7HGbGReXSR` ₹70,799 (7079900, 1200 leads). Matches `server/.env` and `config/plans.ts`.
- Prod `GET /health/integrations` → `razorpay.configured: true, missingVars: []`; `GET /health/razorpay` → `razorpayAuth.ok: true` (`rzp_live_TzZts` prefix).
- Signature proof against prod: `scratch-cjs/test-webhook-sig.cjs` → valid signature POST `/api/v1/webhooks/razorpay` **200 `{"status":"received"}`**, bad signature **401**.
- User to do in Razorpay dashboard: Settings → Webhooks → Add New Webhook; URL `https://leadbridge-zy4o.onrender.com/api/v1/webhooks/razorpay`; secret = `RAZORPAY_WEBHOOK_SECRET` (read from Render env or `server/.env`; not posted in chat); events: `subscription.charged`, `subscription.cancelled`, `subscription.pending`, `subscription.halted`, `subscription.completed`, `payment.failed`, `invoice.paid`. Tier decision: **Growth** (₹41,299 incl. GST; charges today), pay by eMandate/NetBanking, not UPI AutoPay (₹15,000 recurring cap).
- Still open from the previous turn: `git push` failed (no GitHub credentials on this machine). Commits `6d6ebf0` and `e05c355` are local only; Render runs the old build until a push happens.

**2026-12-29 — Payment flow deferred (user has no card details right now).**
- Reminder for next session: **D1 webhook creation in Razorpay dashboard, D2 real customer payment, D3 money-loop verify** are still open and need the user's card details. Nothing to build in code for them yet. The endpoint signature proof already passed (200 valid / 401 bad).
- Next unblocked task chosen: **task 19 (G2) visual pass** — browser check of the customer pages at desktop and 390px.


**2026-12-30 — Task 19 (G2) visual pass, agent half.**
- Tool: headless Chrome + CDP (`scratch-cjs/visual-pass.cjs`), throwaway client `sales@gstechno.info` on `https://leadbridge-seven.vercel.app`, screenshots in `scratch-cjs/visual-pass/` (9 PNGs).
- Desktop 1440×900: `/auth/login`, `/dashboard`, `/dashboard/leads`, `/dashboard/billing`, `/dashboard/settings` all load clean, dark palette consistent, no page horizontal overflow, no cut controls. Dashboard shows trial banner ("19 days remaining"), stat cards, activity chart, status donut, hot leads. Billing shows Growth/TRIAL, 1/500 calls, ₹14,999 / ₹34,999 / ₹59,999 plans (+GST). Settings profile prefilled.
- 390×844: all four pages have `scrollWidth === innerWidth` (no page horizontal scroll). Bottom nav: Dashboard, Leads, Calls, Bookings, More. More opens the drawer with a **Billing** link in the "YOUR PLAN" card → Billing is 2 taps. Header search placeholder clips to "Search leads... (Enter t". Leads table scrolls sideways inside its card (Phone column clipped, scrollbar at the bottom of the card). Billing tabs cut "Usage & History"; Settings tabs cut "Privacy & Data". Leads row "..." buttons are 24px (14 buttons under 28px, desktop and mobile).
- Bug found and fixed: `Sidebar.tsx` active check used `pathname.startsWith(item.href + "/")`, so the Dashboard item (`/dashboard`) highlighted on every `/dashboard/*` page next to the real page. Now exact match for `/dashboard` and `/admin/dashboard`. Frontend `tsc --noEmit` passed; committed locally (not pushed).
- Not yet ticked: **G4** and the user's own desktop/mobile eyeball. Clipped strips in the 390px view are recorded, not yet fixed.

**2026-12-29 21:15 UTC (2026-12-30 02:45 IST) — Pushed `6d6ebf0`, `e05c355`, `cbaacb1` to `origin/main`.**
- User supplied a classic PAT; push succeeded (`f54c39a..cbaacb1 main -> main`). `git status -sb` shows `main...origin/main` in sync. Token was not written to `git config` or `~/.git-credentials`.
- After push: `GET /health` → 200 `healthy`, database/redis/queues healthy; `GET /health/integrations` → razorpay configured, email forwarding configured (imap), voice_ai configured; only `sms_forwarding` unconfigured (C4, deferred).
- Admin probes (`/admin/system/health`, re-dial 404) could not run: the admin password in old scratch scripts returns 401 `Invalid email or password` (likely already rotated). Needs the current admin password to finish the deploy check.
- TODO for user: delete the PAT on the GitHub tokens page now.

**2026-12-30 — Task 10 (D1) DONE: Razorpay webhook created and verified.**
- User created the dashboard webhook with the 7 required events. Razorpay API `GET /v1/webhooks` confirms webhook `TzncSMX9IEnN51`: `active: true`, `secret_exists: true`, events exactly `subscription.charged`, `subscription.cancelled`, `subscription.pending`, `subscription.halted`, `subscription.completed`, `payment.failed`, `invoice.paid`.
- Found and fixed a problem: the saved URL had two trailing spaces (`.../razorpay  `). `PUT /v1/webhooks/TzncSMX9IEnN51` (events as an object map) corrected it to `https://leadbridge-zy4o.onrender.com/api/v1/webhooks/razorpay`; re-read shows no spaces. Scripts: `scratch-cjs/razorpay-webhooks-check.cjs` / `scratch-cjs/razorpay-webhook-fixurl.cjs` (read keys from `server/.env`, never printed).
- Signature proof re-run on prod (`scratch-cjs/test-webhook-sig.cjs`): valid signature → 200 `{"status":"received"}`, bad signature → 401.
- Tier: **Growth** chosen. D1 ticked. Note: dashboard secret pairing is still only proven by a real delivery — watch Razorpay webhook logs during D2/D3.
- Still open: **D2** (real customer pays, needs card details) and **D3** (money-loop verify, closes G2). User must still delete the exposed GitHub PAT. Admin password still unknown (401 on old scratch value).

**2027-01-02 — Task 18 (G1) part 1 done: admin password rotated.**
- User reset the `support@converza.tech` admin password via `/auth/forgot-password` and logged in with the new value (new password not recorded here).
- Agent check on prod: `GET /health` → 200; `POST /auth/admin/login` with old values (`Support@2026`, `admin123!A`, old `admin@converza.tech`) → 401 each. The new password itself was not tested by the agent.
- Remaining in task 18: part 2 Supabase DB password, part 3 `EMAIL_WEBHOOK_SECRET`, part 4 delete GitHub PATs.

**2027-01-02 — Task 18 (G1) part 2 SKIPPED (accepted risk).**
- User chose to keep the current Supabase DB password (the only one they can remember). Box moves to skipped with the reason recorded.
- Fact for the record: the DB password was rotated on 2026-09-10, so the old git-history value is dead. The only open exposure is the value in chat.
- Part 3 (`EMAIL_WEBHOOK_SECRET`) next: new 48-hex value written to `tmp/new-email-secret.txt` (gitignored), to be set on Render only (IMAP is the mail path, no provider uses the secret).

**2027-01-02 — Task 18 (G1) part 3 done: `EMAIL_WEBHOOK_SECRET` rotated.**
- New 48-hex secret set on Render by the user (Render deploy finished before the checks).
- Prod checks: `GET /webhooks/email/status` → `configured: true`, `secured: true`; POST `/webhooks/email/incoming` with no secret → 401; wrong secret → 401; new secret + empty body → 200 `{"status":"ignored","reason":"no_sender"}` (no lead created); `/health` → 200.
- Local temp file `tmp/new-email-secret.txt` deleted after the check. No mail-provider or `server/.env` change needed (IMAP poller path).
- Remaining in task 18: part 4 delete GitHub PATs.

**2027-01-02 — Task 18 (G1) part 4 done: GitHub PATs deleted.**
- User deleted the classic and fine-grained PATs on GitHub.
- Agent checked locally: `git remote -v` is plain `https://github.com/sarvesh-101/leadbridge.git` (no token in URL); `git config --list` has no `credential.helper`, no `http.*.extraheader`, no `insteadOf`; no `~/.git-credentials`; `.git/config` has no credentials; no `~/.config/gh/hosts.yml`.
- Task 18 is complete (part 2 DB password is skipped as accepted risk). `DAILY-WORK.md` edits are still uncommitted; a push needs a new PAT or a browser login.
- Next: task 19 user eyeball pass, then tick G4.
