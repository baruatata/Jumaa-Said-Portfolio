import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const { rows } = await db.query(
      `SELECT id, title, description, category, image_url, project_url, is_published, sort_order
       FROM portfolio_projects
       WHERE is_published = true
       ORDER BY sort_order ASC NULLS LAST, created_at DESC`
    );
    return NextResponse.json(
      { items: rows },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" } }
    );
  } catch (error) {
    console.error("[public/projects] Failed to load published projects:", error);
    return NextResponse.json(
      { error: "Imeshindikana kupakia miradi iliyochapishwa." },
      { status: 500, headers: { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" } }
    );
  }
}
