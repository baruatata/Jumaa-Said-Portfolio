import { NextResponse } from "next/server";
import { createMasterSession, masterSessionCookie } from "../../../../lib/master-session";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!code || code.length > 200) return NextResponse.redirect(new URL("/login?error=sso", url.origin));

  const base = (process.env.LUMBWA_AI_BASE_URL || "https://lumbwadigital-ai.vercel.app").replace(/\/$/, "");
  const secret = process.env.MASTER_SSO_SHARED_SECRET;
  if (!secret || secret.length < 32) {
    return NextResponse.redirect(new URL("/login?error=setup", url.origin));
  }

  try {
    const response = await fetch(base + "/api/sso/exchange", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + secret },
      body: JSON.stringify({ code }),
      cache: "no-store",
    });
    if (!response.ok) return NextResponse.redirect(new URL("/login?error=expired", url.origin));
    const data = await response.json() as { ok?: boolean; customer?: { id: string; phone: string; name: string } };
    if (!data.ok || !data.customer?.id || !data.customer.phone || !data.customer.name) {
      return NextResponse.redirect(new URL("/login?error=invalid", url.origin));
    }
    const session = createMasterSession(data.customer);
    const result = NextResponse.redirect(new URL("/ai", url.origin));
    result.headers.set("Set-Cookie", masterSessionCookie(session.token, session.maxAge));
    return result;
  } catch {
    return NextResponse.redirect(new URL("/login?error=unavailable", url.origin));
  }
}
