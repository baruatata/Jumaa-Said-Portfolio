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
      ADD COLUMN IF NOT EXISTS request_customer_sms_response JSONB,
      ADD COLUMN IF NOT EXISTS package_name VARCHAR(80),
      ADD COLUMN IF NOT EXISTS reference_file_id UUID REFERENCES media_assets(id),
      ADD COLUMN IF NOT EXISTS reference_file_name VARCHAR(255),
      ADD COLUMN IF NOT EXISTS reference_mime_type VARCHAR(120)
  `);
}

export async function GET() {
  const customer = await getCustomer();
  if (!customer) return NextResponse.json({ error: "Ingia kwanza." }, { status: 401 });
  await ensureRequestColumns();
  const { rows } = await db.query(
    "SELECT id,service,package_name,details,budget,status,admin_note,created_at,reference_file_id,reference_file_name,reference_mime_type,delivery_file_id,delivery_file_name,delivery_message,completed_at,delivery_sms_status,request_customer_sms_status FROM customer_service_requests WHERE customer_id=$1 ORDER BY created_at DESC",
    [customer.id]
  );
  return NextResponse.json({ items: rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const customer = await getCustomer();
  if (!customer) return NextResponse.json({ error: "Ingia kwanza." }, { status: 401 });

  try {
    const form = await req.formData();
    const service = String(form.get("service") || "").trim();
    const details = String(form.get("details") || "").trim();
    const budget = String(form.get("budget") || "").trim();
    const packageName = String(form.get("packageName") || "").trim();
    const reference = form.get("reference");
    const allowedTypes = new Set(["image/jpeg","image/png","image/webp","application/pdf"]);
    if (!service || details.length < 8) {
      return NextResponse.json({ error: "Chagua huduma na eleza hitaji lako kwa ufupi." }, { status: 400 });
    }
    if (service === "Utengenezaji wa Tovuti" && !packageName) {
      return NextResponse.json({ error: "Chagua kifurushi cha tovuti kinachoendana na bajeti yako." }, { status: 400 });
    }
    if (reference instanceof File && reference.size > 0 && (!allowedTypes.has(reference.type) || reference.size > 10 * 1024 * 1024)) {
      return NextResponse.json({ error: "Reference iwe JPG, PNG, WEBP au PDF na isizidi 10MB." }, { status: 400 });
    }

    await ensureRequestColumns();
    let referenceId: string | null = null;
    let referenceName: string | null = null;
    let referenceMime: string | null = null;
    if (reference instanceof File && reference.size > 0) {
      const bytes = Buffer.from(await reference.arrayBuffer());
      const validSignature =
        (reference.type === "image/jpeg" && bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) ||
        (reference.type === "image/png" && bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))) ||
        (reference.type === "image/webp" && bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") ||
        (reference.type === "application/pdf" && bytes.subarray(0, 5).toString("ascii") === "%PDF-");
      if (!validSignature) {
        return NextResponse.json({ error: "Maudhui ya faili hayaendani na aina yake. Pakia faili halisi la JPG, PNG, WEBP au PDF." }, { status: 400 });
      }
      const saved = await db.query(
        "INSERT INTO media_assets(file_name,mime_type,data_base64,alt_text) VALUES($1,$2,$3,$4) RETURNING id",
        [reference.name.slice(0,255), reference.type, bytes.toString("base64"), "Reference ya ombi la huduma kutoka " + customer.name]
      );
      referenceId = saved.rows[0].id;
      referenceName = reference.name.slice(0,255);
      referenceMime = reference.type;
    }
    const { rows } = await db.query(
      "INSERT INTO customer_service_requests(customer_id,service,details,budget,package_name,reference_file_id,reference_file_name,reference_mime_type) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id,service,details,budget,package_name,status,created_at,reference_file_id,reference_file_name,reference_mime_type",
      [customer.id, service, details, budget || null, packageName || null, referenceId, referenceName, referenceMime]
    );
    const item = rows[0];
    const serviceLabel = service + (packageName ? " · " + packageName : "");
    const adminMessage =
      "LUMBWA DIGITAL: Ombi jipya la huduma. Mteja: " + customer.name +
      " | Simu: " + customer.phone + " | Huduma: " + serviceLabel +
      " | Maelezo: " + details.slice(0, 180) +
      (referenceName ? " | Reference: " + referenceName : "");
    const customerMessage =
      "LUMBWA DIGITAL: Habari " + customer.name +
      ", tumepokea ombi lako la huduma ya " + serviceLabel +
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
      [adminSms.status, JSON.stringify(adminSms.response), customerSms.status, JSON.stringify(customerSms.response), item.id]
    );
    return NextResponse.json({
      item: { ...item, request_admin_sms_status: adminSms.status, request_customer_sms_status: customerSms.status },
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[customer-requests] Failed to save request:", error);
    return NextResponse.json({ error: "Imeshindikana kuhifadhi ombi. Tafadhali jaribu tena." }, { status: 500 });
  }
}
