import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const { rows } = await db.query(
      "SELECT mime_type, data_base64 FROM media_assets WHERE id=$1 LIMIT 1",
      [id]
    );
    if (!rows[0]) return new NextResponse("Not found", { status: 404 });

    return new NextResponse(Buffer.from(rows[0].data_base64, "base64"), {
      headers: {
        "Content-Type": rows[0].mime_type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[media] Read failed:", error);
    return new NextResponse("Media unavailable", { status: 500 });
  }
}
