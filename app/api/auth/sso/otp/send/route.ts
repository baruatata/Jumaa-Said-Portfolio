import { NextResponse } from "next/server";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = process.env.MASTER_SSO_SHARED_SECRET;
  const base = (process.env.LUMBWA_AI_BASE_URL || "").replace(/\/$/, "");
  if (!secret || secret.length < 32 || !base) return NextResponse.json({ ok: false, error: "Muunganisho wa Lumbwa AI haujakamilika." }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "Taarifa si sahihi." }, { status: 400 }); }
  try {
    const upstream = await fetch(base + "/api/sso/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + secret },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const data = await upstream.json().catch(() => ({ ok: false, error: "Lumbwa AI haikurudisha majibu sahihi." }));
    return NextResponse.json(data, { status: upstream.status, headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ ok: false, error: "Lumbwa AI haipatikani kwa sasa. Jaribu tena." }, { status: 502 });
  }
}
