import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { db } from "@/lib/master-db";
import { getCustomer } from "@/lib/customer-auth";

export const runtime = "nodejs";

function normalizePhone(value: unknown) {
  const digits = String(value ?? "").replace(/[^0-9]/g, "");
  if (digits.startsWith("0") && digits.length === 10) return "255" + digits.slice(1);
  if (digits.startsWith("255") && digits.length === 12) return digits;
  if (digits.length === 9) return "255" + digits;
  return "";
}

async function sendEhubSms(toValue: unknown, message: string) {
  const apiKey = process.env.EHUB_SMS_API_KEY;
  const secret = process.env.EHUB_SMS_API_SECRET;
  const senderId = process.env.EHUB_SMS_SENDER_ID;
  const to = normalizePhone(toValue);
  if (!apiKey || !secret || !senderId || !to) {
    return { status: "not_configured", response: { reason: "E-Hub credentials or valid recipient are missing." } };
  }
  const path = "/api/v1/sms/send";
  const body = JSON.stringify({ to, message, sender_id: senderId });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const payload = [timestamp, "POST", path, body].join("\n");
  const signature = createHmac("sha256", secret).update(payload).digest("hex");
  const response = await fetch("https://sms.ehub.co.tz" + path, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "X-Timestamp": timestamp,
      "X-Signature": signature,
      "Content-Type": "application/json",
    },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.ok && data?.success ? "sent" : "failed", response: data };
}

async function safeSendSms(to: unknown, message: string) {
  try {
    return await sendEhubSms(to, message);
  } catch (error) {
    console.error("[customer-requests] E-Hub SMS error:", error);
    return {
      status: "failed",
      response: { error: error instanceof Error ? error.message : "SMS request failed" },
    };
  }
}

async function ensureRequestColumns() {
  await db.query(`
    ALTER TABLE customer_service_requests
      ADD COLUMN IF NOT EXISTS delivery_file_id UUID REFERENCES media_assets(id),
      ADD COLUMN IF NOT EXISTS delivery_file_name VARCHAR(255),
      ADD COLUMN IF NOT EXISTS delivery_message TEXT,
      ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS delivery_sms_status VARCHAR(24),
      ADD COLUMN IF NOT EXISTS delivery_sms_response JSONB,
      ADD COLUMN IF NOT EXISTS request_admin_sms_status VARCHAR(24),
      ADD COLUMN IF NOT EXISTS request_admin_sms_response JSONB,
      ADD COLUMN IF NOT EXISTS request_customer_sms_status VARCHAR(24),
      ADD COLUMN IF NOT EXISTS request_customer_sms_response JSONB
  `);
}

export async function GET() {
  const customer = await getCustomer();
  if (!customer) return NextResponse.json({ error: "Ingia kwanza." }, { status: 401 });
  await ensureRequestColumns();
  const { rows } = await db.query(
    "SELECT id,service,details,budget,status,admin_note,created_at,delivery_file_id,delivery_file_name,delivery_message,completed_at,delivery_sms_status,request_customer_sms_status FROM customer_service_requests WHERE customer_id=$1 ORDER BY created_at DESC",
    [customer.id]
  );
  return NextResponse.json({ items: rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const customer = await getCustomer();
  if (!customer) return NextResponse.json({ error: "Ingia kwanza." }, { status: 401 });

  try {
    const body = await req.json();
    const service = String(body.service || "").trim();
    const details = String(body.details || "").trim();
    const budget = String(body.budget || "").trim();
    if (!service || details.length < 8) {
      return NextResponse.json({ error: "Chagua huduma na eleza hitaji lako kwa ufupi." }, { status: 400 });
    }

    await ensureRequestColumns();
    const { rows } = await db.query(
      "INSERT INTO customer_service_requests(customer_id,service,details,budget) VALUES($1,$2,$3,$4) RETURNING id,service,details,budget,status,created_at",
      [customer.id, service, details, budget || null]
    );
    const item = rows[0];

    const adminMessage =
      "LUMBWA DIGITAL: Ombi jipya la huduma. Mteja: " + customer.name +
      " | Simu: " + customer.phone + " | Huduma: " + service +
      " | Maelezo: " + details.slice(0, 220);
    const customerMessage =
      "LUMBWA DIGITAL: Habari " + customer.name +
      ", tumepokea ombi lako la huduma ya " + service +
      ". Timu yetu itawasiliana nawe hivi karibuni. Asante.";

    const [adminSms, customerSms] = await Promise.all([
      safeSendSms(process.env.BOOKING_NOTIFICATION_PHONE, adminMessage),
      safeSendSms(customer.phone, customerMessage),
    ]);

    await db.query(
      `UPDATE customer_service_requests
       SET request_admin_sms_status=$1, request_admin_sms_response=$2,
           request_customer_sms_status=$3, request_customer_sms_response=$4
       WHERE id=$5`,
      [
        adminSms.status, JSON.stringify(adminSms.response),
        customerSms.status, JSON.stringify(customerSms.response), item.id,
      ]
    );

    return NextResponse.json({
      item: { ...item, request_admin_sms_status: adminSms.status, request_customer_sms_status: customerSms.status },
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[customer-requests] Failed to save request:", error);
    return NextResponse.json({ error: "Imeshindikana kuhifadhi ombi. Tafadhali jaribu tena." }, { status: 500 });
  }
}
