import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminEmail } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const adminEmail = await getAdminEmail();
  if (!adminEmail) return NextResponse.json({ ok: false, error: "Ingia kama Admin kwanza." }, { status: 401 });

  const secret = process.env.MASTER_SSO_SHARED_SECRET;
  const base = (process.env.LUMBWA_AI_BASE_URL || "").replace(/\/$/, "");
  if (!secret || secret.length < 32 || !base) {
    return NextResponse.json({ ok: false, error: "Muunganisho wa AI Workforce haujakamilishwa kwenye server." }, { status: 503 });
  }

  const timestamp = String(Date.now());
  const signature = createHmac("sha256", secret)
    .update(timestamp + "." + adminEmail + ".workforce-overview")
    .digest("base64url");

  try {
    const upstream = await fetch(base + "/api/internal/workforce/overview", {
      method: "GET",
      headers: { "x-lumbwa-workforce-auth": timestamp + "." + adminEmail + "." + signature },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const data = await upstream.json().catch(() => null);
    if (!data || typeof data !== "object") {
      return NextResponse.json({ ok: false, error: "Jibu la AI Workforce halijasomeka." }, { status: 502 });
    }
    return NextResponse.json(data, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "AI Workforce haipatikani kwa sasa. Jaribu tena baadaye." }, { status: 502 });
  }
}
