import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getAdminEmail } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);

export async function POST(req: Request) {
  if (!(await getAdminEmail())) {
    return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });
  }

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Chagua picha kwanza." }, { status: 400 });
    }
    if (!allowedTypes.has(file.type) || file.size === 0 || file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Tumia picha ya JPG, PNG, WEBP, GIF au AVIF isiyozidi 5MB." }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const { rows } = await db.query(
      "INSERT INTO media_assets(file_name,mime_type,data_base64,alt_text) VALUES($1,$2,$3,$4) RETURNING id",
      [file.name.slice(0, 255), file.type, bytes.toString("base64"), String(form.get("alt") || "").slice(0, 300)]
    );

    return NextResponse.json({ url: "/api/media/" + rows[0].id, id: rows[0].id }, { status: 201 });
  } catch (error) {
    console.error("[admin/upload] Upload failed:", error);
    return NextResponse.json({ error: "Imeshindikana kuhifadhi picha. Jaribu tena." }, { status: 500 });
  }
}
