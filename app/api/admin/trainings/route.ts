import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getAdminEmail } from "@/lib/admin-auth";
import { syncEnrollmentById } from "@/lib/systeme-training";

export const runtime = "nodejs";

async function ensureCourseMetadata() {
  await db.query("ALTER TABLE training_courses ADD COLUMN IF NOT EXISTS cover_image_url TEXT NOT NULL DEFAULT ''");
  await db.query("ALTER TABLE training_courses ADD COLUMN IF NOT EXISTS lesson_count INTEGER NOT NULL DEFAULT 1");
  await db.query("ALTER TABLE training_courses ADD COLUMN IF NOT EXISTS duration TEXT NOT NULL DEFAULT ''");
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
      `SELECT e.*,c.name AS customer_name,c.email,c.phone,t.title AS course_title,t.price
       FROM training_enrollments e
       JOIN customers c ON c.id=e.customer_id
       JOIN training_courses t ON t.id=e.course_id
       ORDER BY e.created_at DESC`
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
  const price = Number(body.price || 0);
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
    const { rows } = await db.query(
      "UPDATE training_enrollments SET status=$1,admin_note=$2,updated_at=NOW() WHERE id=$3 RETURNING id,status,admin_note",
      [body.status, note, body.id]
    );
    if (rows[0] && body.status === "approved") {
      try { await syncEnrollmentById(String(body.id), true); }
      catch (error) { console.error("[systeme.io] Training approval sync failed:", error); }
    }
    return rows[0]
      ? NextResponse.json({ item: rows[0] })
      : NextResponse.json({ error: "Ombi halipo." }, { status: 404 });
  }

  const id = String(body.id || "");
  const draft = body.data || {};
  const title = String(draft.title || "").trim();
  const price = Number(draft.price || 0);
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
