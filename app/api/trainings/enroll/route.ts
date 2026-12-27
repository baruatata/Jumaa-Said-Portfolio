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
  // E-Hub HMAC canonical string uses real newline separators, not the literal "\\n" characters.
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
  return {
    status: response.ok && data?.success ? "sent" : "failed",
    response: data,
  };
}

export async function POST(req: Request) {
  const customer = await getCustomer();
  if (!customer) return NextResponse.json({ error: "Ingia kwanza." }, { status: 401 });

  try {
    const body = await req.json();
    const courseId = String(body.course_id || "");
    const transactionId = String(body.transaction_id || "").trim();
    const payerName = String(body.payer_name || "").trim();
    const payerPhoneRaw = String(body.payer_phone || "").trim();
    const payerPhone = normalizePhone(payerPhoneRaw);

    if (!courseId || transactionId.length < 4 || payerName.length < 2 || !payerPhone) {
      return NextResponse.json(
        { error: "Jaza Transaction ID, jina la aliyelipa na namba sahihi." },
        { status: 400 }
      );
    }

    const course = await db.query(
      "SELECT id,title,price FROM training_courses WHERE id=$1 AND is_published=true",
      [courseId]
    );
    if (!course.rows[0] || Number(course.rows[0].price) <= 0) {
      return NextResponse.json({ error: "Mafunzo haya hayahitaji ombi la malipo." }, { status: 400 });
    }

    const { rows } = await db.query(
      `INSERT INTO training_enrollments
         (course_id,customer_id,transaction_id,payer_name,payer_phone)
       VALUES($1,$2,$3,$4,$5)
       ON CONFLICT(course_id,customer_id) DO UPDATE SET
         transaction_id=EXCLUDED.transaction_id,
         payer_name=EXCLUDED.payer_name,
         payer_phone=EXCLUDED.payer_phone,
         status='pending',
         admin_note='',
         updated_at=NOW()
       RETURNING id`,
      [courseId, customer.id, transactionId, payerName, payerPhone]
    );

    let notification = { status: "not_configured", response: {} as Record<string, unknown> };
    try {
      notification = await sendEhubSms(
        process.env.BOOKING_NOTIFICATION_PHONE,
        "LUMBWA DIGITAL: Ombi jipya la mafunzo. Mteja: " + customer.name +
          "; Mafunzo: " + course.rows[0].title +
          "; Kiasi: TSh " + course.rows[0].price +
          "; Transaction ID: " + transactionId +
          "; Jina: " + payerName +
          "; Simu: " + payerPhone +
          ". Thibitisha kwenye Admin."
      );
    } catch (error) {
      notification = {
        status: "failed",
        response: { error: error instanceof Error ? error.message : "SMS request failed" },
      };
      console.error("[training] Admin SMS failed:", error);
    }

    let systemeSync = "skipped";
    try {
      const synced = await syncTrainingContact({ email: customer.email, name: customer.name, phone: payerPhone, approved: false });
      systemeSync = synced.status;
    } catch (error) {
      console.error("[systeme.io] Training request sync failed:", error);
      systemeSync = "failed";
    }

    return NextResponse.json(
      {
        ok: true,
        id: rows[0].id,
        notification: notification.status,
        systeme_sync: systemeSync,
        message: "Ombi limepokelewa. Subiri Admin athibitishe malipo.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[training] Failed to submit enrollment:", error);
    return NextResponse.json(
      { error: "Imeshindikana kutuma ombi. Jaribu tena." },
      { status: 500 }
    );
  }
}
