import { createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readMasterSession } from "@/lib/master-session";

export async function proxyLumbwa(request: Request, endpoint: "/api/ai/chat" | "/api/design-requests") {
  const customer = readMasterSession(request);
  if (!customer) {
    return NextResponse.json({ ok: false, error: "Ingia kwenye akaunti yako kwanza." }, { status: 401 });
  }

  const secret = process.env.MASTER_SSO_SHARED_SECRET;
  const base = (process.env.LUMBWA_AI_BASE_URL || "").replace(/\/$/, "");
  if (!secret || secret.length < 32 || !base) {
    return NextResponse.json({ ok: false, error: "Muunganisho wa Lumbwa AI haujakamilika." }, { status: 503 });
  }

  let body: string;
  try {
    body = await request.text();
    if (!body || body.length > 12000) {
      return NextResponse.json({ ok: false, error: "Ombi halijakamilika au ni kubwa mno." }, { status: 400 });
    }
    JSON.parse(body);
  } catch {
    return NextResponse.json({ ok: false, error: "Taarifa ulizotuma si sahihi." }, { status: 400 });
  }

  const payload = Buffer.from(JSON.stringify({
    sub: customer.lumbwaCustomerId,
    exp: Math.floor(Date.now() / 1000) + 60,
    jti: randomUUID(),
    aud: "lumbwa-digital-ai",
    iss: "jumaa-said-master",
  })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");

  try {
    const upstream = await fetch(base + endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-lumbwa-master-session": payload + "." + signature,
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });
    const data = await upstream.json().catch(() => ({ ok: false, error: "Huduma ya Lumbwa AI haikurudisha majibu sahihi." }));
    return NextResponse.json(data, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Lumbwa AI haipatikani kwa sasa. Jaribu tena." },
      { status: 502, headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  }
}
