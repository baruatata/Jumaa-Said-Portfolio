import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getAdminEmail } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);

function matchesImageSignature(bytes: Buffer, mime: string) {
  if (mime === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === "image/gif") return bytes.length >= 6 && ["GIF87a", "GIF89a"].includes(bytes.subarray(0, 6).toString("ascii"));
  if (mime === "image/webp") return bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  if (mime === "image/avif") {
    if (bytes.length < 12 || bytes.subarray(4, 8).toString("ascii") !== "ftyp") return false;
    const brands = bytes.subarray(8, Math.min(bytes.length, 64)).toString("ascii");
    return brands.includes("avif") || brands.includes("avis");
  }
  return false;
}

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
    if (!matchesImageSignature(bytes, file.type)) {
      return NextResponse.json({ error: "Aina ya faili haifanani na maudhui halisi ya picha." }, { status: 400 });
    }

    const { rows } = await db.query(
      "INSERT INTO media_assets(file_name,mime_type,data_base64,alt_text) VALUES($1,$2,$3,$4) RETURNING id",
      [file.name.replace(/[\\/\\r\\n]/g, "_").slice(0, 255), file.type, bytes.toString("base64"), String(form.get("alt") || "").slice(0, 300)]
    );

    return NextResponse.json({ url: "/api/media/" + rows[0].id, id: rows[0].id }, { status: 201 });
  } catch (error) {
    console.error("[admin/upload] Upload failed:", error);
    return NextResponse.json({ error: "Imeshindikana kuhifadhi picha. Jaribu tena." }, { status: 500 });
  }
}
