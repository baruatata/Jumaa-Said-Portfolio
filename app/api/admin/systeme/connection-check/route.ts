import { NextResponse } from "next/server";
import { getAdminEmail } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminEmail())) {
    return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });
  }

  return NextResponse.json(
    {
      configured: Boolean(process.env.SYSTEME_API_KEY),
      service: "systeme.io",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST() {
  if (!(await getAdminEmail())) {
    return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });
  }

  const apiKey = process.env.SYSTEME_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: "SYSTEME_API_KEY haijawekwa kwenye Vercel Production Environment Variables." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    // Systeme.io requires list limits between 10 and 100.
    const upstream = await fetch("https://api.systeme.io/api/tags?limit=10", {
      method: "GET",
      headers: {
        "X-API-Key": apiKey,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (upstream.ok) {
      return NextResponse.json(
        { ok: true, service: "systeme.io", message: "Muunganisho wa Systeme.io API umefanikiwa." },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    console.error("[admin/systeme-check] Systeme.io returned status", upstream.status);
    const message =
      upstream.status === 401 || upstream.status === 403
        ? "Systeme.io imekataa API Key. Kagua SYSTEME_API_KEY kwenye Vercel."
        : upstream.status === 429
          ? "Systeme.io imeweka kikomo cha maombi. Jaribu tena baadaye."
          : "Jaribio la Systeme.io API halikufanikiwa. HTTP " + upstream.status + ".";

    return NextResponse.json(
      { ok: false, error: message },
      { status: upstream.status === 429 ? 429 : 502, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[admin/systeme-check] Request failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { ok: false, error: "Imeshindikana kufikia Systeme.io. Angalia mtandao kisha jaribu tena." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  } finally {
    clearTimeout(timeout);
  }
}
