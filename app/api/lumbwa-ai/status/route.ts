import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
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

export async function GET() {
  try {
    const customer = await getCustomer();
    if (!customer) {
      return NextResponse.json({ authenticated: false, linked: false }, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const phone = typeof customer.phone === "string" ? toE164(customer.phone.trim()) : null;
    const name = typeof customer.name === "string" ? customer.name.trim().slice(0, 120) : "";
    if (!phone || name.length < 2) {
      return NextResponse.json({
        authenticated: true,
        linked: false,
        reason: "phone_or_name_missing",
        name: customer.name,
      }, { headers: { "Cache-Control": "no-store" } });
    }

    const base = process.env.LUMBWA_AI_BASE_URL;
    const sharedSecret = process.env.MASTER_SSO_SHARED_SECRET;
    const sessionSecret = process.env.LUMBWA_AI_SESSION_SECRET;
    if (!base || !sharedSecret || sharedSecret.length < 32 || !sessionSecret || sessionSecret.length < 32) {
      return NextResponse.json({ error: "Mipangilio ya muunganisho wa AI haijakamilika." }, { status: 503 });
    }

    const upstream = await fetch(base.replace(/\/+$/, "") + "/api/sso/master-session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + sharedSecret,
      },
      body: JSON.stringify({ phone, name }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const data = await upstream.json() as { ok?: boolean; customerId?: string; error?: string };
    if (!upstream.ok || !data.ok || !data.customerId || !/^[0-9a-f-]{36}$/i.test(data.customerId)) {
      return NextResponse.json({ error: "Imeshindikana kuunganisha akaunti ya AI." }, { status: 502 });
    }

    const payload = data.customerId + ".permanent";
    const signature = createHmac("sha256", sessionSecret).update(payload).digest("base64url");
    const response = NextResponse.json({
      authenticated: true,
      linked: true,
      name: customer.name,
    }, { headers: { "Cache-Control": "no-store" } });
    response.cookies.set("lumbwa_ai_session", payload + "." + signature, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365 * 10,
    });
    return response;
  } catch (error) {
    console.error("Master-to-AI session bridge failed:", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Lumbwa Digital AI haipatikani kwa sasa." }, { status: 503 });
  }
}
