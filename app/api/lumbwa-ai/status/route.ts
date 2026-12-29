import { NextResponse } from "next/server";
import { getCustomer } from "@/lib/customer-auth";
import { db } from "@/lib/master-db";

export const runtime = "nodejs";

function toE164(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (/^\+[1-9]\d{7,14}$/.test(value)) return value;
  if (/^255\d{9}$/.test(digits)) return "+" + digits;
  if (/^0\d{9}$/.test(digits)) return "+255" + digits.slice(1);
  if (/^\d{9}$/.test(digits)) return "+255" + digits;
  return null;
}

export async function GET() {
  try {
    const customer = await getCustomer();
    if (!customer) return NextResponse.json({ authenticated: false, linked: false }, { headers: { "Cache-Control": "no-store" } });
    const phone = typeof customer.phone === "string" ? toE164(customer.phone.trim()) : null;
    if (!phone) return NextResponse.json({ authenticated: true, linked: false, reason: "phone_missing" }, { headers: { "Cache-Control": "no-store" } });

    const rows = await db.query(
      "SELECT lumbwa_customer_id FROM customers WHERE id = $1 AND phone_e164 = $2 LIMIT 1",
      [customer.id, phone],
    );
    const aiCustomerId = rows.rows[0]?.lumbwa_customer_id as string | undefined;
    if (!aiCustomerId) return NextResponse.json({
      authenticated: true, linked: false, reason: "otp_verification_required",
      name: customer.name,
    }, { headers: { "Cache-Control": "no-store" } });

    const base = process.env.LUMBWA_AI_BASE_URL;
    const sharedSecret = process.env.MASTER_SSO_SHARED_SECRET;
    if (!base || !sharedSecret || sharedSecret.length < 32) {
      return NextResponse.json({ error: "Mipangilio ya muunganisho wa AI haijakamilika." }, { status: 503 });
    }
    const upstream = await fetch(base.replace(/\/+$/, "") + "/api/sso/master-session", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + sharedSecret, ...(process.env.LUMBWA_AI_PREVIEW_BYPASS ? { "x-vercel-protection-bypass": process.env.LUMBWA_AI_PREVIEW_BYPASS } : {}) },
      body: JSON.stringify({ phone, customerId: aiCustomerId }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const data = await upstream.json() as { ok?: boolean; token?: string; maxAge?: number };
    if (!upstream.ok || !data.ok || !data.token || !Number.isSafeInteger(data.maxAge) || data.maxAge! < 60 || data.maxAge! > 60 * 60 * 24 * 30) {
      return NextResponse.json({ error: "Imeshindikana kuanzisha session ya AI." }, { status: 502 });
    }
    const response = NextResponse.json({ authenticated: true, linked: true, name: customer.name }, { headers: { "Cache-Control": "no-store" } });
    response.cookies.set("lumbwa_ai_session", data.token, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: data.maxAge,
    });
    return response;
  } catch (error) {
    console.error("Master AI status failed:", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Lumbwa Digital AI haipatikani kwa sasa." }, { status: 503 });
  }
}
