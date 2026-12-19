import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createMasterSession, masterSessionCookie, clearMasterSessionCookie } from "../../../../lib/master-session";

export const runtime = "nodejs";

function clearState(response: NextResponse) {
  response.headers.append("Set-Cookie",
    "master_sso_state=; HttpOnly; Path=/api/auth/callback; SameSite=Lax; Max-Age=0" +
    (process.env.NODE_ENV === "production" ? "; Secure" : "")
  );
  return response;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code") || "";
  const suppliedState = url.searchParams.get("state") || "";
  const cookie = (request.headers.get("cookie") || "").split(";").map(x => x.trim())
    .find(x => x.startsWith("master_sso_state="))?.slice("master_sso_state=".length) || "";
  const stateA = Buffer.from(suppliedState);
  const stateB = Buffer.from(cookie);
  if (!code || code.length > 200 || stateA.length < 32 || stateA.length !== stateB.length ||
      !timingSafeEqual(stateA, stateB)) {
    return clearState(NextResponse.redirect(new URL("/login?error=sso", url.origin)));
  }

  const base = (process.env.LUMBWA_AI_BASE_URL || "https://lumbwadigital-ai.vercel.app").replace(/\/$/, "");
  const secret = process.env.MASTER_SSO_SHARED_SECRET;
  if (!secret || secret.length < 32) {
    return clearState(NextResponse.redirect(new URL("/login?error=setup", url.origin)));
  }

  try {
    const response = await fetch(base + "/api/sso/exchange", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + secret },
      body: JSON.stringify({ code }),
      cache: "no-store",
    });
    if (!response.ok) return clearState(NextResponse.redirect(new URL("/login?error=expired", url.origin)));
    const data = await response.json() as { ok?: boolean; customer?: { id: string; phone: string; name: string } };
    if (!data.ok || !data.customer?.id || !data.customer.phone || !data.customer.name) {
      return clearState(NextResponse.redirect(new URL("/login?error=invalid", url.origin)));
    }
    const session = createMasterSession(data.customer);
    const result = NextResponse.redirect(new URL("/ai", url.origin));
    result.headers.set("Set-Cookie", masterSessionCookie(session.token, session.maxAge));
    return clearState(result);
  } catch {
    return clearState(NextResponse.redirect(new URL("/login?error=unavailable", url.origin)));
  }
}
