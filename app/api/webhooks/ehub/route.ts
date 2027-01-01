import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/master-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqualHex(expected: string, received: string) {
  if (!/^[a-f0-9]{64}$/i.test(received)) return false;
  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(received, "hex");
  return expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer);
}

export async function POST(request: Request) {
  const secret = process.env.EHUB_WEBHOOK_SIGN_KEY;
  if (!secret) {
    console.error("[ehub-webhook] EHUB_WEBHOOK_SIGN_KEY is not configured");
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Webhook content type must be JSON." }, { status: 415 });
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > 64 * 1024) return NextResponse.json({ error: "Webhook payload too large." }, { status: 413 });
  let rawBody = "";
  const reader = request.body?.getReader();
  if (reader) {
    const decoder = new TextDecoder(); let total = 0;
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      total += value.byteLength;
      if (total > 64 * 1024) { await reader.cancel(); return NextResponse.json({ error: "Webhook payload too large." }, { status: 413 }); }
      rawBody += decoder.decode(value, { stream: true });
    }
    rawBody += decoder.decode();
  }
  const signature = request.headers.get("x-ehub-signature") ?? "";
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

  if (!safeEqualHex(expected, signature)) {
    console.warn("[ehub-webhook] Rejected event: invalid signature");
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
    }
    payload = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const headerEvent = request.headers.get("x-ehub-event");
  const payloadEvent = typeof payload.event === "string" ? payload.event : "";
  if (headerEvent && payloadEvent && headerEvent !== payloadEvent) {
    console.warn("[ehub-webhook] Event header/payload mismatch");
    return NextResponse.json({ error: "Event mismatch." }, { status: 400 });
  }
  const event = String(headerEvent || payloadEvent || "");
  const allowedEvents = new Set(["webhook.test", "sms.delivered", "sms.failed"]);
  if (!allowedEvents.has(event)) {
    console.warn("[ehub-webhook] Rejected unsupported event", { event: event.slice(0, 64) });
    return NextResponse.json({ error: "Unsupported webhook event." }, { status: 400 });
  }
  if (event === "webhook.test") {
    return NextResponse.json({ received: true, event: "webhook.test" });
  }

  const messageId = typeof payload.message_id === "string" ? payload.message_id.trim() : "";
  if (!messageId || messageId.length > 128) {
    console.warn("[ehub-webhook] Signed event missing message_id", { event });
    return NextResponse.json({ error: "Missing message_id." }, { status: 400 });
  }

  const isDelivered = event === "sms.delivered";
  const isFailed = event === "sms.failed";
  const status = isDelivered ? "delivered" : isFailed ? "failed" : "unknown";

  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS ehub_sms_delivery_events (
        message_id VARCHAR(128) PRIMARY KEY,
        event VARCHAR(64) NOT NULL,
        status VARCHAR(24) NOT NULL,
        recipient VARCHAR(32),
        error TEXT,
        payload JSONB NOT NULL,
        received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await db.query(
      `INSERT INTO ehub_sms_delivery_events
         (message_id, event, status, recipient, error, payload, received_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW())
       ON CONFLICT (message_id) DO UPDATE SET
         event = EXCLUDED.event,
         status = EXCLUDED.status,
         recipient = EXCLUDED.recipient,
         error = EXCLUDED.error,
         payload = EXCLUDED.payload,
         received_at = NOW()`,
      [
        messageId,
        event,
        status,
        payload.to ? String(payload.to).slice(0, 32) : null,
        payload.error ? String(payload.error).slice(0, 2000) : null,
        rawBody,
      ]
    );

    if (!isDelivered && !isFailed) {
      console.warn("[ehub-webhook] Stored unrecognized signed event", { event, messageId });
      return NextResponse.json({ received: true, event, message_id: messageId, note: "Event stored for review." });
    }

    // Older Preview databases may not yet have these columns. Add them before updating.
    await db.query(`
      ALTER TABLE customer_service_requests
        ADD COLUMN IF NOT EXISTS request_admin_sms_status VARCHAR(24),
        ADD COLUMN IF NOT EXISTS request_admin_sms_response JSONB,
        ADD COLUMN IF NOT EXISTS request_customer_sms_status VARCHAR(24),
        ADD COLUMN IF NOT EXISTS request_customer_sms_response JSONB,
        ADD COLUMN IF NOT EXISTS delivery_sms_status VARCHAR(24),
        ADD COLUMN IF NOT EXISTS delivery_sms_response JSONB
    `);

    const responseMatch = (column: string) =>
      `(${column}->'data'->>'message_id' = $1 OR ${column}->>'message_id' = $1)`;

    const delivery = JSON.stringify({
      event,
      message_id: messageId,
      to: payload.to ?? null,
      error: payload.error ?? null,
      sent_at: payload.sent_at ?? null,
      delivered_at: payload.delivered_at ?? null,
      failed_at: payload.failed_at ?? null,
      received_at: new Date().toISOString(),
    });

    await db.query(
      `UPDATE customer_service_requests SET
         request_admin_sms_status = CASE WHEN ${responseMatch("request_admin_sms_response")} THEN $2 ELSE request_admin_sms_status END,
         request_customer_sms_status = CASE WHEN ${responseMatch("request_customer_sms_response")} THEN $2 ELSE request_customer_sms_status END,
         delivery_sms_status = CASE WHEN ${responseMatch("delivery_sms_response")} THEN $2 ELSE delivery_sms_status END,
         request_admin_sms_response = CASE WHEN ${responseMatch("request_admin_sms_response")} THEN COALESCE(request_admin_sms_response, '{}'::jsonb) || jsonb_build_object('delivery', $3::jsonb) ELSE request_admin_sms_response END,
         request_customer_sms_response = CASE WHEN ${responseMatch("request_customer_sms_response")} THEN COALESCE(request_customer_sms_response, '{}'::jsonb) || jsonb_build_object('delivery', $3::jsonb) ELSE request_customer_sms_response END,
         delivery_sms_response = CASE WHEN ${responseMatch("delivery_sms_response")} THEN COALESCE(delivery_sms_response, '{}'::jsonb) || jsonb_build_object('delivery', $3::jsonb) ELSE delivery_sms_response END
       WHERE ${responseMatch("request_admin_sms_response")}
          OR ${responseMatch("request_customer_sms_response")}
          OR ${responseMatch("delivery_sms_response")}`,
      [messageId, status, delivery]
    );

    console.info("[ehub-webhook] Delivery event saved", { event, messageId, status });
    return NextResponse.json({ received: true, event, message_id: messageId });
  } catch (error) {
    console.error("[ehub-webhook] Failed to persist delivery report:", error);
    return NextResponse.json({ error: "Could not save delivery report." }, { status: 500 });
  }
}
