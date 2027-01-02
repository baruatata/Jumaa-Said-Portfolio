import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// This endpoint is intentionally public only for website images.
// Customer deliverables share the media_assets table but must be fetched
// through /api/customer/deliveries/[id], which verifies ownership.
const publicImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const { rows } = await db.query(
      `SELECT m.mime_type, m.data_base64
       FROM media_assets m
       WHERE m.id = $1
         AND m.mime_type = ANY($2::text[])
         AND COALESCE(m.alt_text, '') NOT LIKE 'Reference ya ombi la huduma%'
         AND NOT EXISTS (
           SELECT 1
           FROM customer_service_requests r
           WHERE r.delivery_file_id = m.id
              OR r.reference_file_id = m.id
         )
       LIMIT 1`,
      [id, publicImageTypes]
    );
    if (!rows[0]) return new NextResponse("Not found", { status: 404 });

    return new NextResponse(Buffer.from(rows[0].data_base64, "base64"), {
      headers: {
        "Content-Type": rows[0].mime_type,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline",
      },
    });
  } catch (error) {
    console.error("[media] Read failed:", error);
    return new NextResponse("Media unavailable", { status: 500 });
  }
}
