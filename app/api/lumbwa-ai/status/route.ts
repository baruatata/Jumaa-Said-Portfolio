import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getCustomer } from "@/lib/customer-auth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const customer = await getCustomer();
    if (!customer) {
      const response = NextResponse.json({ authenticated: false, linked: false }, {
        headers: { "Cache-Control": "no-store" },
      });
      response.cookies.set("lumbwa_ai_session", "", {
        httpOnly: true, secure: process.env.NODE_ENV === "production",
        sameSite: "lax", path: "/", maxAge: 0,
      });
      return response;
    }
    const result = await db.query(
      "SELECT lumbwa_customer_id FROM customers WHERE id = $1 LIMIT 1",
      [customer.id],
    );
    const aiCustomerId = result.rows[0]?.lumbwa_customer_id as string | undefined;
    if (!aiCustomerId) {
      const response = NextResponse.json({ authenticated: true, linked: false, name: customer.name }, {
        headers: { "Cache-Control": "no-store" },
      });
      response.cookies.set("lumbwa_ai_session", "", {
        httpOnly: true, secure: process.env.NODE_ENV === "production",
        sameSite: "lax", path: "/", maxAge: 0,
      });
      return response;
    }
    const secret = process.env.MASTER_AI_COOKIE_SECRET;
    if (!secret || secret.length < 32) {
      return NextResponse.json({ error: "Mipangilio salama ya kuunganisha AI haijakamilika." }, { status: 503 });
    }
    // Match the AI app's timed-session parser; never issue permanent SSO cookies.
    const maxAge = 60 * 60 * 24 * 30;
    const expiresAt = Math.floor(Date.now() / 1000) + maxAge;
    const payload = aiCustomerId + "." + expiresAt;
    const signature = createHmac("sha256", secret).update(payload).digest("base64url");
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
      maxAge,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Imeshindikana kuthibitisha akaunti." }, { status: 503 });
  }
}