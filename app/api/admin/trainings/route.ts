import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { db } from "@/lib/master-db";
import { getAdminEmail } from "@/lib/admin-auth";
import { syncEnrollmentById, syncTrainingContact } from "@/lib/systeme-training";
import { sendTrainingPdfEmail } from "@/lib/gmail-training";

export const runtime = "nodejs";

async function ensureCourseMetadata() {
  await db.query("CREATE TABLE IF NOT EXISTS training_lifetime_enrollments (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE, transaction_id TEXT NOT NULL, payer_name TEXT NOT NULL, payer_phone TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', admin_note TEXT NOT NULL DEFAULT '', decision_sms_status TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(customer_id))");
  await db.query("ALTER TABLE training_courses ADD COLUMN IF NOT EXISTS cover_image_url TEXT NOT NULL DEFAULT ''");
  await db.query("ALTER TABLE training_courses ADD COLUMN IF NOT EXISTS lesson_count INTEGER NOT NULL DEFAULT 1");
  await db.query("ALTER TABLE training_courses ADD COLUMN IF NOT EXISTS duration TEXT NOT NULL DEFAULT ''");
  await db.query("ALTER TABLE training_enrollments ADD COLUMN IF NOT EXISTS decision_sms_status TEXT NOT NULL DEFAULT ''");
  await db.query("ALTER TABLE training_enrollments ADD COLUMN IF NOT EXISTS pdf_email_sent_at TIMESTAMPTZ");
}

function normalizePhone(value: unknown) {
  const digits = String(value ?? "").replace(/[^0-9]/g, "");
  if (digits.startsWith("0") && digits.length === 10) return "255" + digits.slice(1);
  if (digits.startsWith("255") && digits.length === 12) return digits;
  if (digits.length === 9) return "255" + digits;
  return "";
}

async function sendCustomerDecisionSms(toValue: unknown, message: string) {
  const apiKey = process.env.EHUB_SMS_API_KEY;
  const secret = process.env.EHUB_SMS_API_SECRET;
  const senderId = process.env.EHUB_SMS_SENDER_ID;
  const to = normalizePhone(toValue);
  if (!apiKey || !secret || !senderId || !to) return { status: "not_configured" as const };
  const path = "/api/v1/sms/send";
  const body = JSON.stringify({ to, message, sender_id: senderId });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", secret).update([timestamp, "POST", path, body].join("\n")).digest("hex");
  const response = await fetch("https://sms.ehub.co.tz" + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "X-Timestamp": timestamp, "X-Signature": signature, "Content-Type": "application/json" },
    body, cache: "no-store", signal: AbortSignal.timeout(12000),
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.ok && data?.success ? "sent" as const : "failed" as const };
}

async function auth() {
  return !!(await getAdminEmail());
}

export async function GET() {
  if (!await auth()) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });
  await ensureCourseMetadata();
  const [courses, requests, settings] = await Promise.all([
    db.query("SELECT * FROM training_courses ORDER BY created_at DESC"),
    db.query(
      `SELECT * FROM (SELECT e.id,e.customer_id,e.transaction_id,e.payer_name,e.payer_phone,e.status,e.admin_note,e.created_at,c.name AS customer_name,c.email,c.phone,t.title AS course_title,t.price,'course'::text AS purchase_type FROM training_enrollments e JOIN customers c ON c.id=e.customer_id JOIN training_courses t ON t.id=e.course_id UNION ALL SELECT e.id,e.customer_id,e.transaction_id,e.payer_name,e.payer_phone,e.status,e.admin_note,e.created_at,c.name AS customer_name,c.email,c.phone,'Kifurushi cha Lifetime'::text AS course_title,10000::numeric AS price,'lifetime'::text AS purchase_type FROM training_lifetime_enrollments e JOIN customers c ON c.id=e.customer_id) requests ORDER BY created_at DESC`
    ),
    db.query("SELECT * FROM training_payment_settings WHERE id=1"),
  ]);
  return NextResponse.json({
    courses: courses.rows,
    requests: requests.rows,
    settings: settings.rows[0] || { instructions: "", payment_details: "" },
  });
}

export async function POST(req: Request) {
  if (!await auth()) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });
  await ensureCourseMetadata();
  const body = await req.json();

  if (body.action === "settings") {
    await db.query(
      "UPDATE training_payment_settings SET instructions=$1,payment_details=$2,updated_at=NOW() WHERE id=1",
      [String(body.instructions || ""), String(body.payment_details || "")]
    );
    return NextResponse.json({ ok: true });
  }

  const title = String(body.title || "").trim();
  const description = String(body.description || "");
  const type = ["video","pdf"].includes(body.content_type) ? body.content_type : "article";
  const price = Number(body.price || 0) > 0 ? 10000 : 0;
  if (!title || !Number.isFinite(price) || price < 0) {
    return NextResponse.json({ error: "Jaza jina na bei sahihi." }, { status: 400 });
  }
  const videoUrl = String(body.video_url || "").trim();
  const pdfUrl = String(body.pdf_url || "").trim();
  const pdfFileName = String(body.pdf_file_name || "").trim().slice(0,255);
  const coverImageUrl = String(body.cover_image_url || "").trim();
  const lessonCount = Math.max(1, Math.min(500, Math.floor(Number(body.lesson_count) || 1)));
  const duration = String(body.duration || "").trim().slice(0,80);
  if (coverImageUrl && !/^https:\/\/.+\.public\.blob\.vercel-storage\.com\//i.test(coverImageUrl)) return NextResponse.json({ error: "Pakia picha ya kozi kutoka kwenye kifaa chako kwanza." }, { status: 400 });
  if (type === "pdf" && !/^https:\/\/.+\.public\.blob\.vercel-storage\.com\//i.test(pdfUrl)) return NextResponse.json({ error: "Pakia PDF kutoka kwenye kifaa chako kwanza." }, { status: 400 });
  if (type === "video" && videoUrl && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be|player\.vimeo\.com|stream\.mux\.com)\//i.test(videoUrl)) {
    return NextResponse.json({ error: "Tumia URL salama ya YouTube, Vimeo au Mux (stream.mux.com)." }, { status: 400 });
  }
  const { rows } = await db.query(
    `INSERT INTO training_courses(title,description,content_type,body,video_url,pdf_url,pdf_file_name,price,is_published,cover_image_url,lesson_count,duration)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
    [title, description, type, String(body.body || ""), videoUrl, pdfUrl, pdfFileName, price, !!body.is_published, coverImageUrl, lessonCount, duration]
  );
  return NextResponse.json({ item: rows[0] }, { status: 201 });
}

export async function PATCH(req: Request) {
  if (!await auth()) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });
  await ensureCourseMetadata();
  const body = await req.json();

  if (body.action === "review") {
    if (!["approved", "rejected"].includes(body.status)) {
      return NextResponse.json({ error: "Hatua si sahihi." }, { status: 400 });
    }
    const note = String(body.admin_note || "").trim();
    if (body.status === "rejected" && !note) {
      return NextResponse.json({ error: "Andika sababu ya kukataa ombi." }, { status: 400 });
    }
    const isLifetime = body.purchase_type === "lifetime";
    const table = isLifetime ? "training_lifetime_enrollments" : "training_enrollments";
    const { rows } = await db.query("UPDATE " + table + " SET status=$1,admin_note=$2,updated_at=NOW() WHERE id=$3 RETURNING id,status,admin_note",
      [body.status, note, body.id]
    );
    if (!rows[0]) return NextResponse.json({ error: "Ombi halipo." }, { status: 404 });

    let systemeSync = "skipped";
    try {
      const synced = isLifetime ? await (async () => { const contact = await db.query("SELECT c.email,c.name,c.phone FROM training_lifetime_enrollments e JOIN customers c ON c.id=e.customer_id WHERE e.id=$1 LIMIT 1", [body.id]); return contact.rows[0] ? syncTrainingContact({ ...contact.rows[0], status: body.status }) : { status: "missing" }; })() : await syncEnrollmentById(String(body.id), body.status === "approved" ? "approved" : "rejected");
      systemeSync = synced.status;
    } catch (error) {
      systemeSync = "failed";
      console.error("[systeme.io] Training decision sync failed:", error);
    }

    let customerEmail = "not_sent";
    if (!isLifetime && body.status === "approved") {
      try {
        const details = await db.query(
          `SELECT e.pdf_email_sent_at,e.customer_id,c.email,c.name,t.id AS course_id,t.title,t.content_type,t.pdf_url
           FROM training_enrollments e JOIN customers c ON c.id=e.customer_id
           JOIN training_courses t ON t.id=e.course_id WHERE e.id=$1 LIMIT 1`,
          [body.id]
        );
        const enrollment = details.rows[0];
        if (enrollment?.content_type === "pdf" && enrollment.pdf_url && enrollment.email) {
          if (enrollment.pdf_email_sent_at) customerEmail = "already_sent";
          else {
            const sent = await sendTrainingPdfEmail({ to: enrollment.email, customerName: enrollment.name, courseId: enrollment.course_id, customerId: enrollment.customer_id, courseTitle: enrollment.title });
            customerEmail = sent.status;
            if (sent.status === "sent") await db.query("UPDATE training_enrollments SET pdf_email_sent_at=NOW() WHERE id=$1 AND pdf_email_sent_at IS NULL", [body.id]);
          }
        } else customerEmail = "not_applicable";
      } catch (error) { customerEmail = "failed"; console.error("[training] PDF email delivery failed:", error); }
    }

    let customerSms = "not_sent";
    try {
      const details = await db.query(
        (isLifetime ? "SELECT e.payer_phone,e.decision_sms_status,$life$Kifurushi cha Lifetime$life$ AS course_title FROM training_lifetime_enrollments e WHERE e.id=$1 LIMIT 1" : "SELECT e.payer_phone,e.decision_sms_status,t.title AS course_title FROM training_enrollments e JOIN training_courses t ON t.id=e.course_id WHERE e.id=$1 LIMIT 1"),
        [body.id]
      );
      const enrollment = details.rows[0];
      if (enrollment && enrollment.decision_sms_status !== body.status) {
        const message = body.status === "approved"
          ? "LUMBWA DIGITAL: Malipo yako ya mafunzo '" + enrollment.course_title + "' yamethibitishwa. Umeidhinishwa kuanza kusoma kupitia dashboard yako."
          : "LUMBWA DIGITAL: Ombi lako la mafunzo '" + enrollment.course_title + "' limekataliwa. Sababu: " + note;
        const result = await sendCustomerDecisionSms(enrollment.payer_phone, message);
        customerSms = result.status;
        if (result.status === "sent") {
          await db.query("UPDATE " + table + " SET decision_sms_status=$1 WHERE id=$2", [body.status, body.id]);
        }
      } else if (enrollment) {
        customerSms = "already_sent";
      }
    } catch (error) {
      customerSms = "failed";
      console.error("[training] Customer decision SMS failed:", error);
    }

    return NextResponse.json({ item: rows[0], systeme_sync: systemeSync, customer_sms: customerSms, customer_email: customerEmail });
  }

  const id = String(body.id || "");
  const draft = body.data || {};
  const title = String(draft.title || "").trim();
  const price = Number(draft.price || 0) > 0 ? 10000 : 0;
  const type = ["video","pdf"].includes(draft.content_type) ? draft.content_type : "article";
  const videoUrl = String(draft.video_url || "").trim();
  const pdfUrl = String(draft.pdf_url || "").trim();
  const pdfFileName = String(draft.pdf_file_name || "").trim().slice(0,255);
  const coverImageUrl = String(draft.cover_image_url || "").trim();
  const lessonCount = Math.max(1, Math.min(500, Math.floor(Number(draft.lesson_count) || 1)));
  const duration = String(draft.duration || "").trim().slice(0,80);
  if (coverImageUrl && !/^https:\/\/.+\.public\.blob\.vercel-storage\.com\//i.test(coverImageUrl)) return NextResponse.json({ error: "Pakia picha ya kozi kutoka kwenye kifaa chako kwanza." }, { status: 400 });
  if (type === "pdf" && !/^https:\/\/.+\.public\.blob\.vercel-storage\.com\//i.test(pdfUrl)) return NextResponse.json({ error: "Pakia PDF kutoka kwenye kifaa chako kwanza." }, { status: 400 });
  if (!id || !title || !Number.isFinite(price) || price < 0) {
    return NextResponse.json({ error: "Taarifa za mafunzo si sahihi." }, { status: 400 });
  }
  if (type === "video" && videoUrl && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be|player\.vimeo\.com|stream\.mux\.com)\//i.test(videoUrl)) {
    return NextResponse.json({ error: "Tumia URL salama ya YouTube, Vimeo au Mux (stream.mux.com)." }, { status: 400 });
  }
  const { rows } = await db.query(
    `UPDATE training_courses
     SET title=$1,description=$2,content_type=$3,body=$4,video_url=$5,pdf_url=$6,pdf_file_name=$7,price=$8,is_published=$9,cover_image_url=$10,lesson_count=$11,duration=$12,updated_at=NOW()
     WHERE id=$13 RETURNING *`,
    [title, String(draft.description || ""), type, String(draft.body || ""), videoUrl, pdfUrl, pdfFileName, price, !!draft.is_published, coverImageUrl, lessonCount, duration, id]
  );
  return rows[0]
    ? NextResponse.json({ item: rows[0] })
    : NextResponse.json({ error: "Mafunzo hayapo." }, { status: 404 });
}

export async function DELETE(req: Request) {
  if (!await auth()) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });
  const body = await req.json();
  await db.query("DELETE FROM training_courses WHERE id=$1", [body.id]);
  return NextResponse.json({ ok: true });
}
