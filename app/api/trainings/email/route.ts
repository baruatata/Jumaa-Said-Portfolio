import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getCustomer } from "@/lib/customer-auth";
import { sendTrainingPdfEmail } from "@/lib/gmail-training";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validEmail(value: unknown) {
  const email = String(value ?? "").trim().toLowerCase();
  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) && email.length <= 254 ? email : "";
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const courseId = String(body.course_id || "");
    const email = validEmail(body.email);
    if (!/^[0-9a-f-]{36}$/i.test(courseId) || !email) {
      return NextResponse.json({ error: "Weka barua pepe sahihi." }, { status: 400 });
    }

    const { rows } = await db.query(
      "SELECT id,title,price,content_type,pdf_url,pdf_file_name FROM training_courses WHERE id=$1 AND is_published=true LIMIT 1",
      [courseId]
    );
    const course = rows[0];
    if (!course || course.content_type !== "pdf" || !course.pdf_url) {
      return NextResponse.json({ error: "PDF hii haipatikani kwa sasa." }, { status: 404 });
    }

    const customer = await getCustomer();
    if (Number(course.price) > 0) {
      if (!customer) return NextResponse.json({ error: "Ingia kwenye akaunti yako kwanza." }, { status: 401 });
      await db.query("CREATE TABLE IF NOT EXISTS training_lifetime_enrollments (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE, transaction_id TEXT NOT NULL, payer_name TEXT NOT NULL, payer_phone TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', admin_note TEXT NOT NULL DEFAULT '', decision_sms_status TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(customer_id))");
      const access = await db.query(
        "SELECT 1 FROM training_enrollments WHERE course_id=$1 AND customer_id=$2 AND status='approved' UNION ALL SELECT 1 FROM training_lifetime_enrollments WHERE customer_id=$2 AND status='approved' LIMIT 1",
        [courseId, customer.id]
      );
      if (!access.rows[0]) return NextResponse.json({ error: "PDF ya kulipia itatumwa baada ya Admin kuthibitisha malipo." }, { status: 403 });
    }

    await db.query("CREATE TABLE IF NOT EXISTS training_pdf_email_requests (id BIGSERIAL PRIMARY KEY, course_id UUID NOT NULL REFERENCES training_courses(id) ON DELETE CASCADE, email TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
    const recent = await db.query(
      "SELECT COUNT(*)::int AS total FROM training_pdf_email_requests WHERE course_id=$1 AND email=$2 AND created_at > NOW() - INTERVAL '1 hour'",
      [courseId, email]
    );
    if (Number(recent.rows[0]?.total || 0) >= 3) {
      return NextResponse.json({ error: "Umeomba PDF mara nyingi. Jaribu tena baada ya saa moja." }, { status: 429 });
    }

    const result = await sendTrainingPdfEmail({
      to: email,
      customerName: customer?.name || "Mteja",
      courseTitle: course.title,
      pdfUrl: course.pdf_url,
      fileName: course.pdf_file_name || course.title,
    });
    if (result.status === "not_configured") {
      return NextResponse.json({ error: "Huduma ya barua pepe haijaunganishwa. Tafadhali wasiliana na Admin." }, { status: 503 });
    }
    if (result.status === "too_large") {
      return NextResponse.json({ error: "PDF hii ni kubwa kuliko kikomo cha kutumwa kama kiambatisho cha email (18 MB)." }, { status: 413 });
    }
    if (result.status !== "sent") {
      return NextResponse.json({ error: "Imeshindikana kutuma PDF. Hakikisha email ni sahihi kisha jaribu tena." }, { status: 502 });
    }

    await db.query("INSERT INTO training_pdf_email_requests(course_id,email) VALUES($1,$2)", [courseId, email]);
    return NextResponse.json({ ok: true, message: "PDF imetumwa kwenye barua pepe yako." });
  } catch (error) {
    console.error("[training-email] PDF email request failed:", error);
    return NextResponse.json({ error: "Hitilafu imetokea wakati wa kutuma PDF. Jaribu tena baadaye." }, { status: 500 });
  }
}
