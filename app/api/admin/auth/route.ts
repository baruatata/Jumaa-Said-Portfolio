import { NextResponse } from "next/server";
import { clearAdminSession, createAdminSession, verifyCredentials, getAdminEmail, credentialsReady } from "@/lib/admin-auth";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(
    { authenticated: !!(await getAdminEmail()), configured: credentialsReady() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(req.url).host) {
    return NextResponse.json({ error: "Ombi la kuingia halijathibitishwa." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Taarifa za kuingia si sahihi." }, { status: 400 });
  }

  const data = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const email = String(data.email || "").trim();
  const password = String(data.password || "");

  if (!credentialsReady()) {
    return NextResponse.json({ error: "Admin credentials hazijawekwa kwenye Vercel Environment Variables." }, { status: 503 });
  }
  if (email.length > 254 || password.length > 1024 || !verifyCredentials(email, password)) {
    return NextResponse.json({ error: "Barua pepe au nenosiri si sahihi." }, { status: 401 });
  }

  await createAdminSession();
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE() {
  await clearAdminSession();
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
