import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CLOCK_SKEW_SECONDS = 5 * 60;

function verifyMuxSignature(rawBody: string, header: string, secret: string) {
  const fields = header.split(",").map((part) => part.trim());
  const timestamp = fields.find((part) => part.startsWith("t="))?.slice(2);
  const signatures = fields
    .filter((part) => part.startsWith("v1="))
    .map((part) => part.slice(3));

  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) {
    return false;
  }

  const timestampNumber = Number(timestamp);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(timestampNumber) ||
      Math.abs(now - timestampNumber) > MAX_CLOCK_SKEW_SECONDS) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(timestamp + "." + rawBody, "utf8")
    .digest();

  return signatures.some((signature) => {
    if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
    const received = Buffer.from(signature, "hex");
    return received.length === expected.length &&
      timingSafeEqual(received, expected);
  });
}

export async function POST(request: Request) {
  const secret = process.env.MUX_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[mux-webhook] MUX_WEBHOOK_SECRET is not configured");
    return NextResponse.json(
      { error: "Mux webhook is not configured." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("mux-signature") ?? "";

  if (!verifyMuxSignature(rawBody, signature, secret)) {
    console.warn("[mux-webhook] Rejected request: invalid signature");
    return NextResponse.json(
      { error: "Invalid Mux webhook signature." },
      { status: 401 }
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  const event = payload as {
    id?: unknown;
    type?: unknown;
    created_at?: unknown;
    data?: { id?: unknown; status?: unknown; playback_ids?: unknown };
  };

  if (typeof event.type !== "string" || typeof event.id !== "string") {
    return NextResponse.json(
      { error: "Webhook event is missing its id or type." },
      { status: 400 }
    );
  }

  // Acknowledge verified events quickly. Asset processing actions are handled
  // separately from this receiver so retries cannot accidentally duplicate work.
  console.info("[mux-webhook] Verified event", {
    eventId: event.id,
    type: event.type,
    assetId: typeof event.data?.id === "string" ? event.data.id : undefined,
    status: typeof event.data?.status === "string" ? event.data.status : undefined,
  });

  return NextResponse.json({
    received: true,
    event_id: event.id,
    type: event.type,
  });
}
