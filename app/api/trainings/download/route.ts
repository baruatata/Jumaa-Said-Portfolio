import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/master-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validToken(token: string) {
  const secret = process.env.GMAIL_PDF_LINK_SECRET;
  if (!secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, supplied] = parts;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const left = Buffer.from(supplied);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data.courseId !== "string" || !/^[0-9a-f-]{36}$/i.test(data.courseId)) return null;
    if (typeof data.customerId !== "string" || !/^[0-9a-f-]{36}$/i.test(data.customerId)) return null;
    if (!Number.isInteger(data.expiresAt) || data.expiresAt < Math.floor(Date.now() / 1000)) return null;
    return data as { courseId: string; customerId: string; expiresAt: number };
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const data = validToken(new URL(request.url).searchParams.get("token") || "");
  if (!data) return NextResponse.json({ error: "Kiungo si sahihi au muda wake umeisha." }, { status: 403 });

  const { rows } = await db.query("SELECT pdf_url,pdf_file_name FROM training_courses WHERE id=$1 AND is_published=true AND content_type='pdf' LIMIT 1", [data.courseId]);
  const course = rows[0];
  const access = await db.query("SELECT 1 FROM training_enrollments WHERE course_id=$1 AND customer_id=$2 AND status='approved' LIMIT 1", [data.courseId, data.customerId]);
  if (!access.rows[0]) return NextResponse.json({ error: "Ruhusa ya PDF haipo tena." }, { status: 403 });
  if (!course?.pdf_url) return new NextResponse("PDF haipatikani.", { status: 404 });

  let url: URL;
  try { url = new URL(course.pdf_url); } catch { return new NextResponse("PDF URL si sahihi.", { status: 404 }); }
  if (url.protocol !== "https:" || !url.hostname.endsWith(".public.blob.vercel-storage.com")) return new NextResponse("PDF source si salama.", { status: 404 });

  const upstream = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  if (!upstream.ok || !upstream.body) return new NextResponse("PDF haipatikani kwa sasa.", { status: 502 });
  const filename = String(course.pdf_file_name || "mafunzo.pdf").replace(/[\r\n"]/g, "").slice(0, 180);
  return new NextResponse(upstream.body, { headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": "attachment",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Download-Filename": filename,
  }});
}
