import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const state = randomBytes(32).toString("base64url");
  const callback = new URL("/api/auth/callback", origin);
  callback.searchParams.set("state", state);
  const aiAccount = new URL("/account", (process.env.LUMBWA_AI_BASE_URL || "https://lumbwadigital-ai.vercel.app").replace(/\/$/, ""));
  aiAccount.searchParams.set("returnTo", callback.toString());

  const response = NextResponse.json({ ok: true, loginUrl: aiAccount.toString() }, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
  response.headers.set("Set-Cookie",
    "master_sso_state=" + state + "; HttpOnly; Path=/api/auth/callback; SameSite=Lax; Max-Age=300" +
    (process.env.NODE_ENV === "production" ? "; Secure" : "")
  );
  return response;
}
