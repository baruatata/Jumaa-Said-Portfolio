import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { db } from "@/lib/master-db";
import { getCustomer } from "@/lib/customer-auth";
import { syncTrainingContact } from "@/lib/systeme-training";

export const runtime = "nodejs";

function normalizePhone(value: unknown) {
  const digits = String(value ?? "").replace(/[^0-9]/g, "");
  if (digits.startsWith("0") && digits.length === 10) return "255" + digits.slice(1);
  if (digits.startsWith("255") && digits.length === 12) return digits;
  if (digits.length === 9) return "255" + digits;
  return "";
}

async function sendEhubSms(toValue: unknown, message: string): Promise<{ status: "not_configured" | "sent" | "failed" }> {
  const apiKey = process.env.EHUB_SMS_API_KEY;
  const secret = process.env.EHUB_SMS_API_SECRET;
  const senderId = process.env.EHUB_SMS_SENDER_ID;
  const to = normalizePhone(toValue);
  if (!apiKey || !secret || !senderId || !to) return { status: "not_configured" };
  const path = "/api/v1/sms/send";
  const body = JSON.stringify({ to, message, sender_id: senderId });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const payload = [timestamp, "POST", path, body].join("\n");
  const signature = createHmac("sha256", secret).update(payload).digest("hex");
  const response = await fetch("https://sms.ehub.co.tz" + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "X-Timestamp": timestamp, "X-Signature": signature, "Content-Type": "application/json" },
    body, cache: "no-store", signal: AbortSignal.timeout(12000),
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.ok && data?.success ? "sent" : "failed" };
}

export async function POST(req: Request) {
  const customer = await getCustomer();
  if (!customer) return NextResponse.json({ error: "Ingia kwanza." }, { status: 401 });

  try {
    const body = await req.json();
    const transactionId = String(body.transaction_id || "").trim();
    const payerName = String(body.payer_name || "").trim();
    const payerPhone = normalizePhone(body.payer_phone);
    if (transactionId.length < 4 || payerName.length < 2 || !payerPhone) {
      return NextResponse.json({ error: "Jaza Transaction ID, jina la aliyelipa na namba sahihi." }, { status: 400 });
    }

    await db.query("CREATE TABLE IF NOT EXISTS training_lifetime_enrollments (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE, transaction_id TEXT NOT NULL, payer_name TEXT NOT NULL, payer_phone TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', admin_note TEXT NOT NULL DEFAULT '', decision_sms_status TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(customer_id))");
    const { rows } = await db.query(
      "INSERT INTO training_lifetime_enrollments (customer_id,transaction_id,payer_name,payer_phone) VALUES($1,$2,$3,$4) ON CONFLICT(customer_id) DO UPDATE SET transaction_id=EXCLUDED.transaction_id,payer_name=EXCLUDED.payer_name,payer_phone=EXCLUDED.payer_phone,status='pending',admin_note='',decision_sms_status='',updated_at=NOW() RETURNING id",
      [customer.id, transactionId, payerName, payerPhone]
    );

    let notification: { status: "not_configured" | "sent" | "failed" } = { status: "not_configured" };
    try {
      notification = await sendEhubSms(process.env.BOOKING_NOTIFICATION_PHONE,
        "LUMBWA DIGITAL: Ombi jipya la kifurushi cha Lifetime. Mteja: " + customer.name +
        "; Kiasi: TSh 10,000; Transaction ID: " + transactionId +
        "; Jina: " + payerName + "; Simu: " + payerPhone + ". Thibitisha kwenye Admin.");
    } catch (error) {
      notification = { status: "failed" };
      console.error("[training] Admin SMS failed:", error);
    }

    let systemeSync = "skipped";
    try {
      const synced = await syncTrainingContact({ email: customer.email, name: customer.name, phone: payerPhone, status: "pending" });
      systemeSync = synced.status;
    } catch (error) {
      console.error("[systeme.io] Lifetime request sync failed:", error);
      systemeSync = "failed";
    }

    return NextResponse.json({
      ok: true, id: rows[0].id, notification: notification.status, systeme_sync: systemeSync,
      message: "Ombi la kifurushi cha Lifetime limepokelewa. Subiri Admin athibitishe malipo.",
    }, { status: 201 });
  } catch (error) {
    console.error("[training] Failed to submit lifetime enrollment:", error);
    return NextResponse.json({ error: "Imeshindikana kutuma ombi la Lifetime. Jaribu tena." }, { status: 500 });
  }
}