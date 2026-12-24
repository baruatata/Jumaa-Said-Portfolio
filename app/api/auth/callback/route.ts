import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { createCustomerSession } from "@/lib/customer-auth";

export const runtime = "nodejs";

function fail(request: NextRequest, reason: string, status = 302) {
  const response = NextResponse.redirect(new URL("/ai?error=" + encodeURIComponent(reason), request.url), status);
  response.cookies.set("lumbwa_sso_state", "", { path: "/api/auth/callback", maxAge: 0 });
  return response;
}

export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get("state") || "";
  const code = request.nextUrl.searchParams.get("code") || "";
  const savedState = request.cookies.get("lumbwa_sso_state")?.value || "";
  if (!state || !savedState || state.length !== savedState.length) return fail(request, "state_invalid");
  const a = Buffer.from(state);
  const b = Buffer.from(savedState);
  if (!timingSafeEqual(a, b)) return fail(request, "state_invalid");
  if (code.length < 32 || code.length > 200) return fail(request, "code_invalid");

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
    const data = await exchange.json() as {
      ok?: boolean;
      customer?: { id?: string; phone?: string; name?: string };
      error?: string;
    };
    if (!exchange.ok || !data.ok || !data.customer?.id || !data.customer.phone || !data.customer.name) {
      return fail(request, "sso_exchange_failed");
    }

    const aiId = data.customer.id;
    const phone = data.customer.phone;
    const name = data.customer.name.trim().slice(0, 120);
    if (!/^[0-9a-f-]{36}$/i.test(aiId) || !/^\+[1-9]\d{7,14}$/.test(phone) || name.length < 2) {
      return fail(request, "customer_data_invalid");
    }
    const digits = phone.replace(/\D/g, "");
    const localDigits = digits.startsWith("255") ? "0" + digits.slice(3) : digits;

    const found = await db.query(
      "SELECT id, email, lumbwa_customer_id FROM customers WHERE lumbwa_customer_id = $1 OR phone_e164 = $2 OR regexp_replace(COALESCE(phone, ''), '\\D', '', 'g') IN ($3, $4) LIMIT 3",
      [aiId, phone, digits, localDigits],
    );
    if (found.rows.length > 1 || (found.rows[0]?.lumbwa_customer_id && found.rows[0].lumbwa_customer_id !== aiId)) {
      return fail(request, "account_link_conflict");
    }
    let masterCustomer: { id: string; email: string | null };
    if (found.rows[0]) {
      const updated = await db.query(
        "UPDATE customers SET name = $2, phone_e164 = $3, phone = COALESCE(NULLIF(phone, ''), $3), lumbwa_customer_id = $4, updated_at = now() WHERE id = $1 RETURNING id, email",
        [found.rows[0].id, name, phone, aiId],
      );
      masterCustomer = updated.rows[0];
    } else {
      const inserted = await db.query(
        "INSERT INTO customers (name, phone, phone_e164, lumbwa_customer_id) VALUES ($1, $2, $2, $3) RETURNING id, email",
        [name, phone, aiId],
      );
      masterCustomer = inserted.rows[0];
    }
    await createCustomerSession(masterCustomer.id, masterCustomer.email || "");
    const response = NextResponse.redirect(new URL("/ai", request.url));
    response.cookies.set("lumbwa_sso_state", "", { path: "/api/auth/callback", maxAge: 0 });
    return response;
  } catch (error) {
    console.error("Master SSO callback failed:", error instanceof Error ? error.name : "UnknownError");
    return fail(request, "sso_callback_failed");
  }
}