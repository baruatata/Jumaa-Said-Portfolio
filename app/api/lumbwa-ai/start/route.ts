import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const state = randomBytes(32).toString("base64url");
  const callback = new URL("/api/auth/callback", request.url);
  callback.searchParams.set("state", state);
  const response = NextResponse.json({ ok: true, returnTo: callback.toString() }, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
  response.cookies.set("lumbwa_sso_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/callback",
    maxAge: 300,
  });
  return response;
}