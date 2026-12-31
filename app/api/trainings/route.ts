import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getCustomer } from "@/lib/customer-auth";

export const runtime = "nodejs";

export async function GET() {
  await db.query("CREATE TABLE IF NOT EXISTS training_lifetime_enrollments (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE, transaction_id TEXT NOT NULL, payer_name TEXT NOT NULL, payer_phone TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', admin_note TEXT NOT NULL DEFAULT '', decision_sms_status TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(customer_id))");
  await db.query("ALTER TABLE training_courses ADD COLUMN IF NOT EXISTS cover_image_url TEXT NOT NULL DEFAULT ''");
  await db.query("ALTER TABLE training_courses ADD COLUMN IF NOT EXISTS lesson_count INTEGER NOT NULL DEFAULT 1");
  await db.query("ALTER TABLE training_courses ADD COLUMN IF NOT EXISTS duration TEXT NOT NULL DEFAULT ''");
  const customer = await getCustomer();
  const { rows } = await db.query(
    `SELECT
       c.id, c.title, c.description, c.content_type, c.price, c.pdf_file_name,
       c.cover_image_url, c.lesson_count, c.duration,
       CASE WHEN c.price = 0 OR e.status = 'approved' OR le.status = 'approved' THEN c.body ELSE '' END AS body,
       CASE WHEN c.content_type = 'video' AND $1 IS NOT NULL AND (c.price = 0 OR le.status = 'approved') THEN c.video_url ELSE '' END AS video_url,
       COALESCE(c.video_url LIKE 'https://stream.mux.com/%', false) AS mux_video
     FROM training_courses c
     LEFT JOIN training_enrollments e
       ON e.course_id = c.id AND e.customer_id = $1
     LEFT JOIN training_lifetime_enrollments le ON le.customer_id = $1 AND le.status = 'approved'
     WHERE c.is_published = true
     ORDER BY c.created_at DESC`,
    [customer?.id || null]
  );
  const access = customer
    ? await db.query(
        "SELECT course_id,status,admin_note FROM training_enrollments WHERE customer_id=$1",
        [customer.id]
      )
    : { rows: [] };
  const lifetime = customer ? await db.query("SELECT status,admin_note FROM training_lifetime_enrollments WHERE customer_id=$1 LIMIT 1", [customer.id]) : { rows: [] };
  const settings = await db.query(
    "SELECT instructions,payment_details FROM training_payment_settings WHERE id=1"
  );
  return NextResponse.json(
    {
      courses: rows,
      access: access.rows,
      lifetime_access: lifetime.rows[0] || null,
      lifetime_price: 10000,
      settings: settings.rows[0] || { instructions: "", payment_details: "" },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
