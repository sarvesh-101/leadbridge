#!/usr/bin/env node
/**
 * Admin surface smoke test for Converza.
 *
 * Verifies that every READ-ONLY admin endpoint the admin console depends on is
 * registered, authenticated and answering on the deployed API — the step the
 * work log left open after admin browser login started working.
 *
 * It does not mutate anything: no plan changes, no credit top-ups, no client
 * deletes. Mutating routes are listed at the end so the gap is explicit.
 *
 * Usage:
 *   ADMIN_EMAIL=support@converza.tech ADMIN_PASSWORD='…' \
 *     node scripts/admin-smoke.cjs
 *
 *   # or reuse a token you already have
 *   ADMIN_TOKEN='eyJ…' node scripts/admin-smoke.cjs
 *
 *   # different target (default is the production API)
 *   API_BASE=http://localhost:3001/api/v1 node scripts/admin-smoke.cjs
 *
 * Exit codes: 0 = all checks passed, 1 = at least one failed, 2 = setup error.
 * The password is never printed or stored.
 */

const RAW_BASE =
  process.env.API_BASE || process.env.BASE_URL || "https://leadbridge-zy4o.onrender.com";
const API_BASE = (RAW_BASE.replace(/\/+$/, "").endsWith("/api/v1")
  ? RAW_BASE.replace(/\/+$/, "")
  : RAW_BASE.replace(/\/+$/, "") + "/api/v1"
);

const TIMEOUT_MS = 25_000;

function mask(token) {
  return token.length <= 12 ? "•".repeat(token.length) : `${token.slice(0, 6)}…${token.slice(-4)}`;
}

async function request(method, path, { token, body } = {}) {
  const started = Date.now();
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
        "User-Agent": "converza-admin-smoke",
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      // non-JSON body (HTML error page, proxy timeout) — keep the text
    }

    return { status: res.status, ms: Date.now() - started, json, text };
  } catch (err) {
    return {
      status: 0,
      ms: Date.now() - started,
      json: null,
      text: err?.name === "TimeoutError" ? `timeout after ${TIMEOUT_MS} ms` : err?.message || String(err),
    };
  }
}

function snippet(body) {
  const raw = body.json ? JSON.stringify(body.json) : body.text || "";
  return raw.replace(/\s+/g, " ").slice(0, 160);
}

async function getAdminToken() {
  if (process.env.ADMIN_TOKEN) return process.env.ADMIN_TOKEN;

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.error("Missing credentials.");
    console.error("Set ADMIN_EMAIL + ADMIN_PASSWORD, or pass ADMIN_TOKEN directly:");
    console.error("  ADMIN_EMAIL=support@converza.tech ADMIN_PASSWORD='…' node scripts/admin-smoke.cjs");
    process.exit(2);
  }

  const login = await request("POST", "/auth/admin/login", { body: { email, password } });
  if (login.status !== 200 || !login.json?.accessToken) {
    console.error(`Admin login failed: HTTP ${login.status} — ${snippet(login)}`);
    process.exit(2);
  }
  if (login.json.user?.role !== "admin") {
    console.error(`Login succeeded but role is '${login.json.user?.role}', expected 'admin'.`);
    process.exit(2);
  }

  console.log(`Logged in as ${login.json.user.email} (admin)\n`);
  return login.json.accessToken;
}

(async () => {
  const token = await getAdminToken();

  console.log(`Admin smoke test — ${API_BASE}`);
  console.log(`token ${mask(token)}\n`);

  let passed = 0;
  let failed = 0;

  // `anonymous: true` deliberately omits the bearer token — used by the auth
  // guard probe below. Without it the probe would send the token it is trying
  // to prove is required and "fail" a correctly protected endpoint.
  async function check(label, method, path, expectedStatus = 200, { anonymous = false } = {}) {
    const res = await request(method, path, { token: anonymous ? undefined : token });
    const ok = res.status === expectedStatus;
    if (ok) passed++;
    else failed++;

    const status = res.status === 0 ? "ERR" : String(res.status);
    console.log(`  ${ok ? "PASS" : "FAIL"}  ${status.padStart(3)}  ${String(res.ms).padStart(5)}ms  ${method} ${label}`);
    if (!ok) console.log(`        expected ${expectedStatus} — ${snippet(res)}`);
    return res;
  }

  // ─── Auth guard: the same endpoint must reject an anonymous request ───
  console.log("Auth guard");
  await check("(no token) /admin/dashboard", "GET", "/admin/dashboard", 401, { anonymous: true });
  console.log("");

  console.log("Read-only endpoints");
  await check("/admin/dashboard", "GET", "/admin/dashboard");
  await check("/admin/calls", "GET", "/admin/calls?page=1&limit=5");
  await check("/admin/leads", "GET", "/admin/leads?page=1&limit=5");

  await check("/admin/analytics/dashboard", "GET", "/admin/analytics/dashboard");
  await check("/admin/analytics/growth", "GET", "/admin/analytics/growth?days=30");
  await check("/admin/analytics/onboarding", "GET", "/admin/analytics/onboarding");
  await check("/admin/system/health", "GET", "/admin/system/health");
  await check("/admin/system/usage", "GET", "/admin/system/usage");
  await check("/admin/forwarding/analytics", "GET", "/admin/forwarding/analytics");

  await check("/admin/audit-logs", "GET", "/admin/audit-logs?page=1&pageSize=5");
  await check("/admin/audit-logs/summary", "GET", "/admin/audit-logs/summary");

  await check("/admin/clients", "GET", "/admin/clients?page=1&limit=5");
  await check("/admin/territories", "GET", "/admin/territories");
  await check("/admin/territories/comparison", "GET", "/admin/territories/comparison");

  await check("/admin/credits/overview", "GET", "/admin/credits/overview");
  await check("/admin/credits/brokers", "GET", "/admin/credits/brokers");
  await check("/admin/credits/transactions", "GET", "/admin/credits/transactions?page=1&limit=5");
  await check("/admin/credits/alerts", "GET", "/admin/credits/alerts");
  await check("/admin/broker/credits", "GET", "/admin/broker/credits");

  await check("/admin/integrations", "GET", "/admin/integrations?page=1&limit=5");
  await check("/admin/portal-ingestion-guide", "GET", "/admin/portal-ingestion-guide");
  await check("/admin/proof", "GET", "/admin/proof?weeks=8");
  await check("/admin/proof/profit", "GET", "/admin/proof/profit");

  await check("/admin/revenue/overview", "GET", "/admin/revenue/overview");
  await check("/admin/revenue/entries", "GET", "/admin/revenue/entries?page=1&limit=5");

  await check("/admin/queues/stats", "GET", "/admin/queues/stats");

  await check("/admin/webhooks/sources", "GET", "/admin/webhooks/sources");
  await check("/admin/webhooks/events", "GET", "/admin/webhooks/events?page=1&pageSize=5");
  await check("/admin/webhooks/health", "GET", "/admin/webhooks/health");
  await check("/admin/webhooks/ingest-stats", "GET", "/admin/webhooks/ingest-stats");

  await check("/admin/whatsapp/config", "GET", "/admin/whatsapp/config");
  await check("/admin/imap/status", "GET", "/admin/imap/status");

  // ─── Per-client endpoints, using the first real client ───
  const clients = await request("GET", "/admin/clients?page=1&limit=1", { token });
  const clientId = clients.json?.clients?.[0]?.id;

  console.log("");
  if (clientId) {
    console.log(`Per-client endpoints (client ${clientId.slice(0, 8)}…)`);
    await check(`/admin/clients/${clientId.slice(0, 8)}…`, "GET", `/admin/clients/${clientId}`);
    await check(`/admin/broker/${clientId.slice(0, 8)}…/credits`, "GET", `/admin/broker/${clientId}/credits`);
    await check(
      `/admin/integrations/${clientId.slice(0, 8)}…`,
      "GET",
      `/admin/integrations/${clientId}`
    );
  } else {
    console.log("Per-client endpoints skipped — no client returned by /admin/clients.");
    console.log("If the account really has no clients, create one and re-run.");
  }

  console.log("");
  console.log("Not covered here (mutating — run them deliberately, not in a smoke test):");
  console.log("  POST   /admin/clients, PATCH /admin/clients/:id, PATCH …/:id/status");
  console.log("  DELETE /admin/clients/:id, POST …/:id/reset-password");
  console.log("  POST   /admin/credits/top-up, /admin/credits/reset");
  console.log("  POST   /admin/payments/manual, /admin/broker/add-credits");
  console.log("  POST   /admin/territories, /admin/territories/assign, …/:id/release");
  console.log("  POST   /admin/queues/:name/retry, …/flush-completed");
  console.log("  POST   /admin/revenue/trigger, /admin/imap/pull");
  console.log("  POST   /admin/whatsapp/test/send, /admin/whatsapp/test/webhook");
  console.log("  POST   /admin/leads/:leadId/erase");

  console.log("");
  console.log(`${passed} passed, ${failed} failed`);

  process.exitCode = failed === 0 ? 0 : 1;
})().catch((err) => {
  console.error("Smoke test crashed:", err?.message || err);
  process.exitCode = 1;
});
