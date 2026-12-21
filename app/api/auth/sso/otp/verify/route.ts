import { NextResponse } from "next/server";
export const runtime = "nodejs";

function readCookie(request: Request, name: string) {
  return (request.headers.get("cookie") || "").split(";").map(part => part.trim())
    .find(part => part.startsWith(name + "="))?.slice(name.length + 1) || "";
}

export async function POST(request: Request) {
  const secret = process.env.MASTER_SSO_SHARED_SECRET;
  const base = (process.env.LUMBWA_AI_BASE_URL || "").replace(/\/$/, "");
  const state = readCookie(request, "master_sso_state");
  if (!secret || secret.length < 32 || !base) return NextResponse.json({ ok: false, error: "Muunganisho wa Lumbwa AI haujakamilika." }, { status: 503 });
  if (state.length < 32 || state.length > 128) return NextResponse.json({ ok: false, error: "Kipindi cha kuingia kimeisha. Anza tena." }, { status: 400 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "Taarifa si sahihi." }, { status: 400 }); }
  try {
    const upstream = await fetch(base + "/api/sso/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + secret },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const data = await upstream.json().catch(() => ({ ok: false, error: "Lumbwa AI haikurudisha majibu sahihi." })) as { ok?: boolean; code?: string; error?: string; message?: string };
    if (!upstream.ok || !data.ok || !data.code) return NextResponse.json(data, { status: upstream.status, headers: { "Cache-Control": "no-store, max-age=0" } });
    const origin = new URL(request.url).origin;
    const callback = new URL("/api/auth/callback", origin);
    callback.searchParams.set("code", data.code);
    callback.searchParams.set("state", state);
    return NextResponse.json({ ok: true, redirectUrl: callback.toString(), message: data.message || "Umeingia kikamilifu." }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ ok: false, error: "Lumbwa AI haipatikani kwa sasa. Jaribu tena." }, { status: 502 });
  }
}
