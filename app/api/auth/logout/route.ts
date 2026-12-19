import { NextResponse } from "next/server";
import { clearMasterSessionCookie } from "../../../../lib/master-session";

export async function POST() {
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  response.headers.set("Set-Cookie", clearMasterSessionCookie());
  return response;
}
