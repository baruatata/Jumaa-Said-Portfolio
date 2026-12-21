import { createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readMasterSession } from "@/lib/master-session";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const customer = readMasterSession(request);
  if (!customer) return NextResponse.redirect(new URL("/login?next=%2Fai", url.origin));

  const secret = process.env.MASTER_SSO_SHARED_SECRET;
  if (!secret || secret.length < 32) return NextResponse.redirect(new URL("/login?error=setup", url.origin));

  const payload = Buffer.from(JSON.stringify({
    sub: customer.lumbwaCustomerId,
    phone: customer.phone,
    name: customer.name,
    exp: Math.floor(Date.now() / 1000) + 60,
    jti: randomUUID(),
    aud: "lumbwa-digital-ai",
    iss: "jumaa-said-master",
  })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  const token = payload + "." + signature;
  const base = (process.env.LUMBWA_AI_BASE_URL || "https://lumbwadigital-ai.vercel.app").replace(/\/$/, "");
  return NextResponse.redirect(new URL("/api/sso/consume?token=" + encodeURIComponent(token), base));
}
