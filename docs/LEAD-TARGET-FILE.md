# 🎯 Lead Target File — who we sell to, how we find them, what we offer, and the funnel

> **Status:** draft · **Owner:** Sarvesh · **Companion docs:** `docs/plan-margins.md` (per-plan economics),
> `DAILY-WORK.md` (verified live state), `docs/WORKING_STATE.md` (scratch handoff),
> `docs/EXECUTION-GUIDE.md` (execution), `docs/YOUR-ACTION-CHECKLIST.md` (Razorpay/WhatsApp/uptime),
> `docs/GO-LIVE-RUNBOOK.md` (steps), `docs/STEP-BY-STEP-GUIDE.md` (Render setup),
> `docs/portal-ingestion-setup.md` (channel details), `docs/razorpay-cutover-steps.md`
>
> **Ground rule:** every claim about what's ready is checked against the live production state pulled this session —
> not the aspirational README, not the older V2 docs, not the stale `REMAINING-WORK-GUIDE.md` (which itself says
> it's largely superseded by `GO-LIVE-RUNBOOK.md`).

---

## 1. Who the 100 are (the customer we're actually built for)

This product is **one broker per city/zone, AI calls every lead in 60 seconds, WhatsApp/SMS/email notifications, booking tracking**. That's the pitch and the product shape. The 100 are the brokers for whom that's a real buy — not every broker in India.

### The profile (must-have, not nice-to-have)

A broker who will actually pay ₹7,999–₹18,000/month for this has:

- **Real lead volume.** Enough inbound leads (portal enquiries, WhatsApp, phone, walk-in, referral) that manual follow-up is the bottleneck — this is a productivity tool, not a toy. The economics only work when there are leads to dial; zero leads → zero calls → zero value.
- **Paying capacity.** Can absorb ₹7,999/mo (LAUNCH/GROWTH) or ₹18,000/mo (STARTER) as a real business expense, ideally from deal margin, not from a ₹2,000 mobile recharge. PRO at ₹707.99/mo is the entry price but is the *worst per-call rate* in the ladder by design — it's a stepping stone, not the destination (see `docs/plan-margins.md`).
- **Leads worth calling instantly.** Real-estate leads (property enquiries, site-visit intent) where a 60-second first call changes conversion. This is the use-case the product's latency claim is built for.
- **One broker per city/zone mindset.** Territory exclusivity is a feature, not a bug — this product sells better to a broker who *wants* to own a city/zone and fears a competitor stealing their leads. The exclusivity clause is defensible here.
- **Can give us their leads.** Willing to forward leads from portals / WhatsApp / phone / walk-in into the platform (webhook, IMAP, manual, future Facebook/IndiaMART). If a broker won't hand over lead flow, the product doesn't start.

### Who this is NOT (don't waste time here)

- Brokers with no lead flow (the product doesn't start).
- Brokers who won't pay more than a mobile-recharge budget for software.
- Brokers in a city/zone already claimed under an exclusivity agreement (legal review of the exclusivity agreement is a prerequisite for that layer — see section 6).
- Brokers whose leads are low-intent (form fills with no phone, no timeline, no budget) — the call-first model needs a phone + intent.

### The realistic first 100 (how to think about them)

The first 100 aren't 100 random brokers. They're a funnel: prospects → onboarded → trialing → first lead → first call → first booking → first charge → ACTIVE. You don't get 100 ACTIVE paying brokers by signing 100 prospects. You get them by converting a smaller top of funnel through the whole funnel.

The honest math (pulled from `docs/plan-margins.md` and the live state):

- **LAUNCH** ₹7,999/mo, 50 calls, ~92% margin at 2-min calls — entry tier, worst per-call rate, stepping stone to GROWTH.
- **GROWTH** ₹7,999/mo, 200 calls, ~92% margin at 2-min calls — the workhorse tier.
- **PRO** ₹707.99/mo, unlimited calls (capped at 2,000 for burn protection) — the entry price, but per-call economics are weaker; it's a foot-in-the-door tier.
- **STARTER** ₹18,000/mo, first charge deferred 30 days — higher price, higher commitment.

At ~92% margin per broker at 2-min calls, the platform makes money per broker once there are leads to call — but **only if there are leads**. Zero leads → zero calls → the margin is theoretical, not realised. That's why the first 100 must be brokers with actual lead flow, and why the first proof must show a lead being dialed and converted (not just created).

Today's verified state (from the live DB this session):

- **12 client accounts.** 10 are CANCELLED (fixtures), 1 is PAST_DUE (Diag Check, no AI agent), 1 is TRIAL (Gs Techno, PRO, the only account with an AI agent + caller ID, sandbox).
- **₹0 MRR.** 0 paymentLinks, 0 payments. 28 of 47 subscriptions have a Razorpay provider id; 1 is PENDING (Gs Techno, unpaid); 46 are CANCELLED.
- **0 bookings ever.** 13 leads (12 NO_ANSWER, 1 PENDING), 12 calls (all FAILED), 0 bookings.
- **WhatsApp business number not verified** (code_verification_status EXPIRED, name_status PENDING_REVIEW) — automated outbound WhatsApp is accepted-then-dropped until Meta verifies it.
- **The outbound calling leg hasn't proven a connection** — 12/12 calls FAILED (this is a product investigation, not just scheduling).

So the honest "who the 100 are" starts from zero real paying brokers. The first 100 is a *target*, not the current state. The first real customer is the first one who pays and stays ACTIVE — and that hasn't happened yet.

---

## 2. Where we find them (the hunt)

These are the realistic channels for finding the first 100 brokers. Not all are ready today (some need setup — see section 5). Order them by what's actually doable *now* vs. what needs a channel to be wired.

### Highest-signal, lowest-setup first

1. **Portal sellers (99acres, MagicBricks, Housing.com, JustDial, etc.).** The brokers already advertising / listing on these portals are the exact ICP — they have lead volume and they pay for leads today. The easiest outreach is to the ones visibly active (recent listings, recent enquiries) in a city/zone where exclusivity is defensible. This is the highest-signal hunt because the leads they care about are exactly the leads this product dials.
2. **Referral / warm intro from the first real customer.** Once one real broker is ACTIVE and deriving value, referral is the highest-conversion channel. The first 100 is a funnel; referral is the top of that funnel after the first real customer proves value. This is why the first real customer matters more than the first 10 prospects.
3. **Local real-estate networks / broker associations / WhatsApp groups.** Brokers cluster in local networks. Finding the right city/zone's active brokers through their networks is realistic; the exclusivity model fits this because one broker per city/zone is the product's structure.
4. **Direct outreach to brokers with visible lead flow.** Cold outreach to brokers who are visibly active (listings, portal presence, recent deals) in unclaimed city/zones. Lower conversion than warm, but volume exists.
5. **Facebook Lead Ads (future inbound channel).** Once wired (`/api/v1/webhooks/facebook` + leadgen subscription), Facebook lead ads become an inbound lead source *and* a brooking channel — but this is a setup task, not an outreach channel per se. It's on the remaining-work list (Step 6 in the runbook).
6. **WhatsApp inbound / WhatsApp Business API (future).** Once the WhatsApp business number is verified and inbound webhooks work, WhatsApp becomes both a lead channel and a notification channel. Today it's neither for us (business number not verified).
7. **IndiaMART / other B2B lead sources (backlog).** Mentioned as backlog in the runbook; not yet set up.

### What's ready to hunt with today

Today you can hunt with **manual entry / webhook ingestion** — a prospect's leads can be forwarded into the platform even before all channels are wired. The test source `Manual Test` exists and was used to prove ingestion. So the hunt doesn't need every channel wired before you can start showing a broker the product with *their* leads.

What's NOT ready to hunt with today:

- SMS forwarding (MessageBird number, callback, `FORWARDING_SMS_NUMBER` not set).
- IMAP email forwarding (Gmail app password, `IMAP_*` env not set).
- Facebook Lead Ads (no Business app, no webhook set up).
- WhatsApp inbound (business number not verified; inbound webhook exists but no verified number to receive on).
- IndiaMART (backlog, not set up).

So the realistic first outreach is: **find a broker with lead flow, offer to run their leads through the platform manually / via webhook, show them the first-call-in-60-seconds + WhatsApp/SMS/email notification + booking flow with *their* own leads.** That's a demo with real lead flow — higher signal than a sandbox demo with fake leads.

### Volume realism

100 ACTIVE paying brokers is not 100 cold emails. Realistically:

- To get 100 ACTIVE, you need a funnel that converts a larger top of prospects through onboarding → trial → first lead → first call → first booking → first charge → ACTIVE.
- The conversion at each step is a business metric, not a code metric. The first real customer tells you the real conversion; until then, any number is a guess.

---

## 3. What we offer (the pitch, the plan, the trial, the onboarding)

### The pitch (in one paragraph)

"One broker per city. AI calls every lead in 60 seconds." The broker forwards their leads into the platform; an AI agent calls each lead immediately in Hinglish for qualification; the platform tracks the call, the follow-ups (D1/D2/D3), the WhatsApp/SMS/email notifications, the booking, the conversion. Territory exclusivity means you own your city/zone and your leads aren't stolen by a competitor on the same platform.

### The plan ladder (as the pitch, not just config)

From `docs/plan-margins.md` and the live config:

| Plan | Price | Calls | First charge | Who it's for in the pitch |
| --- | --- | --- | --- | --- |
| **LAUNCH** | ₹7,999/mo | 50 | no trial (signup trial exists) | Entry tier. Worst per-call rate on purpose — stepping stone to GROWTH, not a destination. |
| **GROWTH** | ₹7,999/mo | 200 | standard trial | Workhorse tier. The realistic default for a broker with real lead flow. |
| **PRO** | ₹707.99/mo | unlimited (capped 2,000) | standard trial | Foot-in-the-door. Low price, high call volume, weaker per-call economics. |
| **STARTER** | ₹18,000/mo | (higher tier) | first charge deferred 30 days | Higher commitment, higher price — for a broker ready to invest. |

The pitch should lead with GROWTH or LAUNCH for most brokers (realistic price + call volume), with PRO as the low-friction entry and STARTER as the higher-commitment option. The pitch should NOT lead with PRO as if it's the main product — it's the entry price, and per-call economics are weaker (that's why there's a cap).

### The trial (what the broker gets before paying)

- Signup trial exists (no separate checkout trial for LAUNCH).
- Trial → first lead → first call → first booking → credit decrement — that's the proof path. The trial is where the broker sees the product work on their leads. The first charge comes after the trial, on GROWTH/STARTER with the deferred-first-charge logic.

### Onboarding (what the broker does to start)

1. Sign up / create account.
2. Connect lead flow (manual entry / webhook now; SMS, IMAP, Facebook, WhatsApp inbound as they're wired).
3. Set up the AI agent + caller ID (account must have an AI agent + caller ID to dial — today only Gs Techno has both in production).
4. Forward their first leads.
5. See the first call happen in 60 seconds.
6. See the follow-ups + WhatsApp/SMS/email notifications.
7. See a booking created from a qualified call.
8. Trial → first charge → ACTIVE.

The onboarding is the funnel. A broker who gets to "first call on my leads in 60 seconds" is warm; a broker who gets to "first booking + first charge" is a customer.

### The value props (what we're actually selling)

- **Speed:** lead called in 60 seconds, not 24–48 hours. This is the headline metric and the one that changes conversion for real-estate leads.
- **Coverage:** every lead called, not 1–2 attempts. Up to 7 attempts in the follow-up model.
- **Qualification:** AI scores leads (0–100) on source, budget, timeline, sentiment, territory match, response latency — so the broker gets qualified leads, not just called leads.
- **Notifications:** WhatsApp primary → SMS fallback → email fallback. (Today WhatsApp outbound is not fully verified on the business number — see section 5 — so the notification chain's WhatsApp leg is not proven live yet.)
- **Booking tracking:** end-to-end from lead to site visit, with reminders.
- **Territory exclusivity:** one broker per city/zone — defensibility, not just a feature.

### What we're NOT selling (don't oversell)

- We're not selling "AI that replaces the broker" — we're selling "AI that calls every lead so the broker doesn't miss any."
- We're not selling WhatsApp outbound as a proven live channel today (business number not verified).
- We're not selling a channel that doesn't exist yet (SMS forwarding, IMAP, Facebook, WhatsApp inbound, IndiaMART not wired).
- We're not selling a proven first real checkout (nobody has paid yet; first checkout is untested).

---

## 4. The funnel (how a prospect becomes an active paying broker)

This is the funnel from prospect to ACTIVE paying broker. Each step is a conversion point; each is a place the funnel can leak; each is something you can measure once you have real data.

### The funnel steps

1. **Prospect discovered** — found via portal sellers, referral, local networks, direct outreach, (future) Facebook/IndiaMART inbound.
2. **Prospect engaged** — shown the product, ideally with *their* leads, not fake leads. Manual/webhook ingestion is usable today for this.
3. **Onboarding started** — account created, lead flow connected, AI agent + caller ID set up (account must have both to dial).
4. **First lead received** — a real lead from the broker enters the platform.
5. **First call in 60 seconds** — the AI agent calls the lead. This is the headline moment. (Today: 12/12 calls FAILED in production — the calling leg needs to prove a connection before this step is trustworthy for a real customer.)
6. **Follow-ups + notifications** — D1/D2/D3 follow-ups, WhatsApp/SMS/email. (Today: WhatsApp outbound not verified on business number; SMS fallback exists via MessageBird key but forwarding not set up; email fallback via SMTP exists.)
7. **First booking** — a qualified lead books a site visit. (Today: 0 bookings ever — the booking-from-call path is unproven.)
8. **Credit decrement** — the booking reduces the broker's credit / call balance. (Part of the proof path; unproven until a real booking.)
9. **Trial → first charge** — the broker converts to a paid plan (GROWTH/STARTER/PRO/LAUNCH). (Today: 0 payments, 1 PENDING sub — the first real charge is untested.)
10. **ACTIVE** — the broker is an active paying customer. (Today: 0 ACTIVE paying brokers — the closest is Gs Techno on TRIAL with a PENDING sub.)

### Where the funnel leaks (the realistic drop-off)

- Prospect → engaged: not every prospect wants to hand over leads or pay ₹7,999+/mo.
- Engaged → onboarding started: onboarding friction (lead flow setup, agent + caller ID).
- Onboarding → first lead: the broker must actually forward a lead.
- First lead → first call: the call must connect (today 12/12 FAILED — this step is the biggest unknown until proven).
- First call → first booking: the lead must be qualified and book. Not every call converts.
- First booking → first charge: the broker must convert from trial to paid. Not every trial converts.
- First charge → ACTIVE: the broker must stay. Churn is real.

The honest funnel conversion is unknown because we have zero real paying customers. The first real customer gives you the first real conversion data; everything before that is a guess.

### What "100 clients" actually means

- 100 ACTIVE paying brokers.
- Not 100 prospects, not 100 onboarded, not 100 trialing.
- To get 100 ACTIVE, you need a funnel that converts a larger top of prospects through all 10 steps. The conversion at each step is a business metric; the first real customer gives you the first real data point.

---

## 5. What's not ready yet (the brake — what blocks outreach today)

This section is the honest "don't sell what isn't proven" list. Outreach before these are fixed would sell a product that hasn't proven a real paying customer yet.

### Proven today (safe to talk about)

- Admin console is fixed and guarded (9 defects fixed, deployed, 36/36 smoke checks pass).
- Redis is live (Render Key Value); queues healthy; `/health` green; `/admin/queues/stats` available.
- One lead queued end-to-end in production (pending the 09:00 IST dial) — the proof path is in flight.
- WhatsApp send failures are now visible in the DB (the code fix is shipped) — but the Meta-side business-number verification is not done, so WhatsApp outbound is not a proven live channel.
- The plan ladder + per-plan economics are analyzed and profitable per broker (at 2-min calls) — from `docs/plan-margins.md`.

### Not proven today (don't oversell)

- **No real paying customer.** 0 payments, 0 ACTIVE paying brokers, 1 PENDING sub (Gs Techno, unpaid). The first real checkout is untested.
- **No proven call connection.** 12/12 calls FAILED. The calling leg hasn't proven a connection to a real lead yet (the 09:00 IST dial is the first attempt).
- **No bookings.** 0 bookings ever. The call→booking→credit path is unproven.
- **WhatsApp business number not verified.** Automated outbound WhatsApp is accepted-then-dropped until Meta verifies code_verification_status → VERIFIED and name_status → APPROVED.
- **Outbound channels not wired.** SMS forwarding, IMAP, Facebook, WhatsApp inbound, IndiaMART not set up.
- **First real checkout untested.** The trial→mandate→first charge→webhook→invoice path hasn't been run with a real paying customer.
- **The 100-clients funnel conversion is unknown.** Zero real paying customers means zero real conversion data.
- **Territory exclusivity legal review not done** (for the exclusivity clause to be defensible when selling "one broker per city/zone").

### The outreach brake, stated plainly

You can demo the product to a broker with their leads today (manual/webhook ingestion works; the admin is fixed; Redis is live; the proof path is in flight). But you should NOT sell it as a proven live product with a proven paying customer, a proven call connection, a proven booking path, and a proven WhatsApp outbound channel — because none of those are proven yet. Sell the *direction* and the *proof in progress*, and get the first real customer to convert the direction into proof.

---

## 6. The math (why 100 is possible — and what it depends on)

From `docs/plan-margins.md` and the live state:

- At ~92% margin per broker at 2-min calls (LAUNCH/GROWTH/PRO), the platform makes money per broker once there are leads to call.
- PRO at ₹707.99/mo with a 2,000-call cap and ~92% margin is profitable per broker at real call volume; the cap protects against "unlimited" burn.
- LAUNCH is the worst per-call rate by design (stepping stone to GROWTH), so it's an entry tier, not a destination.
- STARTER at ₹18,000/mo with deferred first charge is the higher-commitment tier.

The math says 100 paying brokers at GROWTH/PRO rates is economically viable *per broker* — but only if each broker has leads to call. Zero leads → zero calls → the margin is theoretical. So the 100-clients goal is viable only if the 100 are brokers with real lead flow, and only if the calling leg proves connections (today 12/12 FAILED — that's the biggest single unknown).

The path to 100:

1. First real customer ACTIVE + paying (unproven today).
2. Prove the calling leg connects to a real lead (the 09:00 IST dial is the first attempt).
3. Prove the booking path (0 bookings today).
4. Prove WhatsApp outbound (business number not verified today).
5. Wire the remaining channels (SMS, IMAP, Facebook, WhatsApp inbound, IndiaMART) as needed for the brokers you onboard.
6. Outreach at volume to brokers with real lead flow in unclaimed city/zones.
7. Convert through the funnel; measure conversion at each step.
8. First 100 ACTIVE paying brokers — a funnel outcome, not a cold-email outcome.

---

## 7. The first move (what to do with this file)

This file is a working doc, not a final marketing piece. The first move is:

1. **Find one broker with real lead flow** in a city/zone where exclusivity is defensible.
2. **Offer to run their leads through the platform** (manual/webhook ingestion today; the rest as it's wired).
3. **Show them the first-call-in-60-seconds + follow-ups + notifications + booking flow** with their own leads.
4. **Get them to a first charge** (trial → first charge → ACTIVE).
5. **Prove the calling leg + booking path + WhatsApp outbound** on the first real customer, not on the sandbox.
6. **Then scale outreach** using referral + the proven demo, with the funnel conversion measured at each step.

That's the path from "zero real paying customers" to "100 ACTIVE paying brokers." The file is the grounded version of that path, with today's verified state as the brake.
