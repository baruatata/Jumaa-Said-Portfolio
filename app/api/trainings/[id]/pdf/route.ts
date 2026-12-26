import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getCustomer } from "@/lib/customer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const customer = await getCustomer();
  if (!customer?.id) return NextResponse.json({ error: "Ingia kwenye akaunti yako kwanza." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  const { rows } = await db.query(
    "SELECT c.price,c.pdf_url,c.pdf_file_name,e.status FROM training_courses c LEFT JOIN training_enrollments e ON e.course_id=c.id AND e.customer_id=$2 WHERE c.id=$1 AND c.is_published=true LIMIT 1",
    [id, customer.id]
  );
  const course = rows[0];
  if (!course?.pdf_url) return new NextResponse("PDF haipatikani.", { status: 404 });
  if (Number(course.price) > 0 && course.status !== "approved") return NextResponse.json({ error: "Malipo hayajathibitishwa." }, { status: 403 });
  let url: URL;
  try { url = new URL(course.pdf_url); } catch { return new NextResponse("PDF URL si sahihi.", { status: 404 }); }
  if (url.protocol !== "https:" || !url.hostname.endsWith(".public.blob.vercel-storage.com")) return new NextResponse("PDF source si salama.", { status: 404 });
  const upstream = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  if (!upstream.ok || !upstream.body) return new NextResponse("PDF haipatikani kwa sasa.", { status: 502 });
  const filename = String(course.pdf_file_name || "mafunzo.pdf").replace(/[\r\n"]/g, "").slice(0, 180);
  return new NextResponse(upstream.body, { headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": 'inline; filename="' + (filename.endsWith(".pdf") ? filename : filename + ".pdf") + '"',
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  }});
}
