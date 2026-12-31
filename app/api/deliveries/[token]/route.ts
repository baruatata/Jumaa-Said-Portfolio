import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { db } from "@/lib/master-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token)) return new NextResponse("Kiungo si sahihi au muda wake umeisha.", { status: 404 });
  try {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const { rows } = await db.query(
      `SELECT m.file_name,m.mime_type,m.data_base64
       FROM customer_delivery_links l
       JOIN customer_service_requests r ON r.id=l.request_id
       JOIN media_assets m ON m.id=r.delivery_file_id
       WHERE l.token_hash=$1 AND l.revoked_at IS NULL AND l.expires_at>NOW()
       LIMIT 1`,
      [tokenHash]
    );
    if (!rows[0]) return new NextResponse("Kiungo si sahihi au muda wake umeisha.", { status: 404 });
    const name = String(rows[0].file_name || "kazi").replace(/[\\r\\n"]/g, "_");
    return new NextResponse(Buffer.from(rows[0].data_base64, "base64"), {
      headers: {
        "Content-Type": rows[0].mime_type || "application/octet-stream",
        "Content-Disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(name),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (error) {
    console.error("[public-delivery] Download failed:", error);
    return new NextResponse("Imeshindikana kufungua kazi. Jaribu tena baadaye.", { status: 500 });
  }
}
