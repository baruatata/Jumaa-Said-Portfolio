import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 20;

const COOKIE = "ld_ai_visitor";
const visitorWindows = new Map<string, { startedAt: number; count: number }>();

function sign(value: string, secret: string) { return createHmac("sha256", secret).update(value).digest(); }
function readVisitor(request: Request, secret: string) {
  const cookieHeader = request.headers.get("cookie") || "";
  const raw = cookieHeader.split(";").map(part => part.trim()).find(part => part.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 2 || !/^[0-9a-f-]{36}$/i.test(parts[0])) return null;
  const expected = sign(parts[0], secret);
  let actual: Buffer;
  try { actual = Buffer.from(parts[1], "base64url"); } catch { return null; }
  return actual.length === expected.length && timingSafeEqual(actual, expected) ? parts[0] : null;
}
function limited(id: string) {
  const now = Date.now(), entry = visitorWindows.get(id);
  if (!entry || now - entry.startedAt >= 5 * 60_000) {
    visitorWindows.set(id, { startedAt: now, count: 1 });
    if (visitorWindows.size > 5000) for (const [key, value] of visitorWindows) if (now - value.startedAt > 10 * 60_000) visitorWindows.delete(key);
    return false;
  }
  if (entry.count >= 10) return true;
  entry.count += 1; return false;
}
function jsonWithCookie(body: Record<string, unknown>, status: number, visitorId: string, secret: string, isNew: boolean) {
  const response = NextResponse.json(body, { status, headers: { "Cache-Control": "no-store, max-age=0" } });
  if (isNew) {
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    const value = visitorId + "." + sign(visitorId, secret).toString("base64url");
    response.headers.append("Set-Cookie", COOKIE + "=" + value + "; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800" + secure);
  }
  return response;
}
export async function POST(request: Request) {
  const origin = request.headers.get("origin") || "";
  if (!origin || origin !== new URL(request.url).origin) return NextResponse.json({ ok: false, error: "Ombi limetoka kwenye chanzo kisichoruhusiwa." }, { status: 403 });
  const cookieSecret = process.env.MASTER_AI_COOKIE_SECRET;
  const sharedSecret = process.env.MASTER_SSO_SHARED_SECRET;
  const base = (process.env.LUMBWA_AI_BASE_URL || "").replace(/\/$/, "");
  if (!cookieSecret || cookieSecret.length < 32 || !sharedSecret || sharedSecret.length < 32 || !base) return NextResponse.json({ ok: false, error: "Msaidizi wa Lumbwa Digital hajaunganishwa kikamilifu." }, { status: 503 });
  const existing = readVisitor(request, cookieSecret), visitorId = existing || randomUUID(), isNew = !existing;
  if (limited(visitorId)) return jsonWithCookie({ ok: false, error: "Umetuma ujumbe mwingi kwa muda mfupi. Tafadhali subiri kidogo." }, 429, visitorId, cookieSecret, isNew);
  let raw: unknown;
  try { raw = await request.json(); } catch { return jsonWithCookie({ ok: false, error: "Taarifa ulizotuma si sahihi." }, 400, visitorId, cookieSecret, isNew); }
  if (!raw || typeof raw !== "object") return jsonWithCookie({ ok: false, error: "Taarifa ulizotuma si sahihi." }, 400, visitorId, cookieSecret, isNew);
  const body = raw as { message?: unknown; history?: unknown };
  if (typeof body.message !== "string" || !body.message.trim() || body.message.length > 1200 || !Array.isArray(body.history) || body.history.length > 8) return jsonWithCookie({ ok: false, error: "Ujumbe haujakamilika au ni mrefu sana." }, 400, visitorId, cookieSecret, isNew);
  const history = body.history.map((item: unknown) => {
    if (!item || typeof item !== "object") return null;
    const value = item as { role?: unknown; content?: unknown };
    if ((value.role !== "user" && value.role !== "assistant") || typeof value.content !== "string" || value.content.length > 1200) return null;
    return { role: value.role, content: value.content };
  });
  if (history.some(item => item === null)) return jsonWithCookie({ ok: false, error: "Historia ya mazungumzo si sahihi." }, 400, visitorId, cookieSecret, isNew);
  const timestamp = String(Date.now()), signature = sign(timestamp + "." + visitorId, sharedSecret).toString("base64url");
  try {
    const upstream = await fetch(base + "/api/public/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-lumbwa-guest-auth": timestamp + "." + visitorId + "." + signature },
      body: JSON.stringify({ message: body.message.trim(), history }),
      cache: "no-store", signal: AbortSignal.timeout(18_000),
    });
    const data = await upstream.json().catch(() => ({ ok: false, error: "Msaidizi hapatikani kwa sasa." }));
    if (!data || typeof data !== "object" || typeof (data as {ok?:unknown}).ok !== "boolean") return jsonWithCookie({ ok: false, error: "Majibu ya msaidizi hayajasomeka. Tafadhali jaribu tena." }, 502, visitorId, cookieSecret, isNew);
    return jsonWithCookie(data as Record<string, unknown>, upstream.status, visitorId, cookieSecret, isNew);
  } catch {
    return jsonWithCookie({ ok: false, error: "Msaidizi hapatikani kwa sasa. Tafadhali jaribu tena." }, 502, visitorId, cookieSecret, isNew);
  }
}