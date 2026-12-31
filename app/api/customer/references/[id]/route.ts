import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getCustomer } from "@/lib/customer-auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const customer = await getCustomer();
  if (!customer) return NextResponse.json({ error: "Ingia kwanza." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  try {
    const { rows } = await db.query(
      "SELECT m.file_name,m.mime_type,m.data_base64 FROM customer_service_requests r JOIN media_assets m ON m.id=r.reference_file_id WHERE r.id=$1 AND r.customer_id=$2 LIMIT 1",
      [id, customer.id]
    );
    if (!rows[0]) return new NextResponse("Not found", { status: 404 });
    const name = String(rows[0].file_name || "reference").replace(/[\\r\\n"]/g, "_");
    return new NextResponse(Buffer.from(rows[0].data_base64, "base64"), {
      headers: {
        "Content-Type": rows[0].mime_type || "application/octet-stream",
        "Content-Disposition": "inline; filename*=UTF-8''" + encodeURIComponent(name),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    console.error("[customer/references] Read failed:", error);
    return NextResponse.json({ error: "Imeshindikana kufungua reference." }, { status: 500 });
  }
}