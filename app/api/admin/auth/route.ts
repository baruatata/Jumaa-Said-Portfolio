import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { db } from "@/lib/master-db";
import { clearAdminSession, createAdminSession, verifyCredentials, getAdminEmail, credentialsReady } from "@/lib/admin-auth";

export const runtime = "nodejs";

async function rateLimitKeys(req: Request, email: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("Admin session secret is not configured.");
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || req.headers.get("x-real-ip") || "unknown";
  const digest = (value: string) => createHmac("sha256", secret).update(value).digest("hex");
  return [digest("admin-ip:" + ip), digest("admin-email:" + email.trim().toLowerCase())];
}

async function ensureRateLimitTable() {
  await db.query(`CREATE TABLE IF NOT EXISTS admin_login_attempt_limits (
    fingerprint CHAR(64) PRIMARY KEY,
    attempts INTEGER NOT NULL DEFAULT 0,
    window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    blocked_until TIMESTAMPTZ
  )`);
}

async function isLoginBlocked(keys: string[]) {
  await ensureRateLimitTable();
  const result = await db.query(
    "SELECT 1 FROM admin_login_attempt_limits WHERE fingerprint = ANY($1::char(64)[]) AND blocked_until > NOW() LIMIT 1",
    [keys]
  );
  return result.rows.length > 0;
}

async function recordFailedLogin(keys: string[]) {
  await db.query(
    `INSERT INTO admin_login_attempt_limits (fingerprint, attempts, window_started_at)
     SELECT value, 1, NOW() FROM unnest($1::char(64)[]) AS value
     ON CONFLICT (fingerprint) DO UPDATE SET
       attempts = CASE WHEN admin_login_attempt_limits.window_started_at < NOW() - INTERVAL '15 minutes'
         THEN 1 ELSE admin_login_attempt_limits.attempts + 1 END,
       window_started_at = CASE WHEN admin_login_attempt_limits.window_started_at < NOW() - INTERVAL '15 minutes'
         THEN NOW() ELSE admin_login_attempt_limits.window_started_at END,
       blocked_until = CASE WHEN
         (CASE WHEN admin_login_attempt_limits.window_started_at < NOW() - INTERVAL '15 minutes'
           THEN 1 ELSE admin_login_attempt_limits.attempts + 1 END) >= 5
         THEN NOW() + INTERVAL '15 minutes' ELSE NULL END`,
    [keys]
  );
}

async function clearLoginFailures(keys: string[]) {
  await db.query("DELETE FROM admin_login_attempt_limits WHERE fingerprint = ANY($1::char(64)[])", [keys]);
}

export async function GET() {
  return NextResponse.json(
    { authenticated: !!(await getAdminEmail()), configured: credentialsReady() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(req.url).host) {
    return NextResponse.json({ error: "Ombi la kuingia halijathibitishwa." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Taarifa za kuingia si sahihi." }, { status: 400 });
  }

  const data = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const email = String(data.email || "").trim();
  const password = String(data.password || "");

  if (!credentialsReady()) {
    return NextResponse.json({ error: "Admin credentials hazijawekwa kwenye Vercel Environment Variables." }, { status: 503 });
  }
  if (email.length > 254 || password.length > 1024) {
    return NextResponse.json({ error: "Barua pepe au nenosiri si sahihi." }, { status: 401 });
  }

  let keys: string[];
  try {
    keys = await rateLimitKeys(req, email);
    if (await isLoginBlocked(keys)) {
      return NextResponse.json({ error: "Majaribio mengi ya kuingia. Subiri dakika 15 kisha ujaribu tena." }, { status: 429 });
    }
  } catch (error) {
    console.error("[admin/auth] Rate limiter unavailable:", error);
    return NextResponse.json({ error: "Uthibitisho wa usalama haupatikani kwa sasa. Jaribu tena baadaye." }, { status: 503 });
  }

  if (!verifyCredentials(email, password)) {
    try {
      await recordFailedLogin(keys);
    } catch (error) {
      console.error("[admin/auth] Failed to record login attempt:", error);
      return NextResponse.json({ error: "Uthibitisho wa usalama haupatikani kwa sasa. Jaribu tena baadaye." }, { status: 503 });
    }
    return NextResponse.json({ error: "Barua pepe au nenosiri si sahihi." }, { status: 401 });
  }

  try {
    await clearLoginFailures(keys);
  } catch (error) {
    console.error("[admin/auth] Failed to clear login attempts:", error);
  }

  await createAdminSession();
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE() {
  await clearAdminSession();
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
