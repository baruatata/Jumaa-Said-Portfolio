import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { next?: unknown } = {};
  try { body = await request.json(); } catch {}
  const next = body.next === "/customer" ? "/customer" : "/ai";
  const state = randomBytes(32).toString("base64url");
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", "master_sso_state=" + state + "; HttpOnly; Path=/api/auth/callback; SameSite=Lax; Max-Age=300" + secure);
  response.headers.append("Set-Cookie", "master_sso_next=" + next + "; HttpOnly; Path=/api/auth/callback; SameSite=Lax; Max-Age=300" + secure);
  return response;
}
