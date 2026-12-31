import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const { rows } = await db.query(
      "SELECT id, section, title, body, image_url, is_published FROM admin_content WHERE is_published = true ORDER BY updated_at DESC NULLS LAST, created_at DESC"
    );
    return NextResponse.json(
      { items: rows },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" } }
    );
  } catch (error) {
    console.error("[public/content] Failed to load published content:", error);
    return NextResponse.json(
      { error: "Imeshindikana kupakia maudhui ya umma." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
