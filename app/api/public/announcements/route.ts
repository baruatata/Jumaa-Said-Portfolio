import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const { rows } = await db.query(
      `SELECT id, title, body, image_url, starts_at, ends_at
       FROM announcements
       WHERE is_published = true
         AND (starts_at IS NULL OR starts_at <= now())
         AND (ends_at IS NULL OR ends_at >= now())
       ORDER BY created_at DESC
       LIMIT 6`
    );
    return NextResponse.json(
      { items: rows },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" } }
    );
  } catch (error) {
    console.error("[public/announcements] Failed to load announcements:", error);
    return NextResponse.json(
      { error: "Imeshindikana kupakia matangazo." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
