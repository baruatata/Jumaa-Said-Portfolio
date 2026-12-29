import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getCustomer } from "@/lib/customer-auth";

export const runtime = "nodejs";

function toE164(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (/^\+[1-9]\d{7,14}$/.test(value)) return value;
  if (/^255\d{9}$/.test(digits)) return "+" + digits;
  if (/^0\d{9}$/.test(digits)) return "+255" + digits.slice(1);
  if (/^\d{9}$/.test(digits)) return "+255" + digits;
  return null;
}

function fail(request: NextRequest, reason: string) {
  const response = NextResponse.redirect(new URL("/ai?error=" + encodeURIComponent(reason), request.url));
  response.cookies.set("lumbwa_sso_state", "", { path: "/api/auth/callback", maxAge: 0 });
  return response;
}

export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get("state") || "";
  const code = request.nextUrl.searchParams.get("code") || "";
  const savedState = request.cookies.get("lumbwa_sso_state")?.value || "";
  if (!state || !savedState || state.length !== savedState.length) return fail(request, "state_invalid");
  if (!timingSafeEqual(Buffer.from(state), Buffer.from(savedState))) return fail(request, "state_invalid");
  if (code.length < 32 || code.length > 200) return fail(request, "code_invalid");

  const masterCustomer = await getCustomer();
  if (!masterCustomer) return fail(request, "master_login_required");
  const masterPhone = typeof masterCustomer.phone === "string" ? toE164(masterCustomer.phone.trim()) : null;
  if (!masterPhone) return fail(request, "master_phone_missing");

  const base = process.env.LUMBWA_AI_BASE_URL;
  const sharedSecret = process.env.MASTER_SSO_SHARED_SECRET;
  if (!base || !sharedSecret || sharedSecret.length < 32) return fail(request, "sso_not_configured");

  try {
    const exchange = await fetch(base.replace(/\/+$/, "") + "/api/sso/exchange", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + sharedSecret,
        ...(process.env.LUMBWA_AI_PREVIEW_BYPASS ? { "x-vercel-protection-bypass": process.env.LUMBWA_AI_PREVIEW_BYPASS } : {}),
      },
      body: JSON.stringify({ code }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const data = await exchange.json() as { ok?: boolean; customer?: { id?: string; phone?: string; name?: string } };
    if (!exchange.ok || !data.ok || !data.customer?.id || !data.customer.phone || !data.customer.name) return fail(request, "sso_exchange_failed");

    const aiId = data.customer.id;
    const aiPhone = toE164(data.customer.phone);
    if (!/^[0-9a-f-]{36}$/i.test(aiId) || !aiPhone || aiPhone !== masterPhone) return fail(request, "phone_mismatch");

    const conflict = await db.query(
      "SELECT id FROM customers WHERE (lumbwa_customer_id = $1 AND id <> $2) OR (phone_e164 = $3 AND id <> $2) LIMIT 1",
      [aiId, masterCustomer.id, aiPhone],
    );
    if (conflict.rows.length) return fail(request, "account_link_conflict");

    const linked = await db.query(
      "UPDATE customers SET phone_e164 = $2, lumbwa_customer_id = $3, updated_at = now() WHERE id = $1 AND (phone_e164 IS NULL OR phone_e164 = $2) RETURNING id",
      [masterCustomer.id, aiPhone, aiId],
    );
    if (!linked.rows.length) return fail(request, "phone_mismatch");

    // Establish the AI session before redirecting back to /ai. This avoids
    // the first page load waiting on a second cross-project session handshake.
    const sessionResponse = await fetch(base.replace(/\\/+$/, "") + "/api/sso/master-session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + sharedSecret,
        ...(process.env.LUMBWA_AI_PREVIEW_BYPASS ? { "x-vercel-protection-bypass": process.env.LUMBWA_AI_PREVIEW_BYPASS } : {}),
      },
      body: JSON.stringify({ phone: aiPhone, customerId: aiId }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const sessionData = await sessionResponse.json() as { ok?: boolean; token?: string; maxAge?: number };
    if (!sessionResponse.ok || !sessionData.ok || !sessionData.token ||
        !Number.isSafeInteger(sessionData.maxAge) || sessionData.maxAge! < 60 ||
        sessionData.maxAge! > 60 * 60 * 24 * 30) {
      return fail(request, "ai_session_restore_failed");
    }

    const response = NextResponse.redirect(new URL("/ai", request.url));
    response.cookies.set("lumbwa_sso_state", "", { path: "/api/auth/callback", maxAge: 0 });
    response.cookies.set("lumbwa_ai_session", sessionData.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: sessionData.maxAge,
    });
    return response;
  } catch (error) {
    console.error("Master SSO callback failed:", error instanceof Error ? error.name : "UnknownError");
    return fail(request, "sso_callback_failed");
  }
}
