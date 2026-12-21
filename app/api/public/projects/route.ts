import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const headers = { "Cache-Control": "no-store, max-age=0" };

export async function GET() {
  try {
    const { rows } = await db.query(
      "SELECT id,title,description,category,image_url,project_url,is_published,sort_order FROM portfolio_projects WHERE is_published=true ORDER BY sort_order ASC,created_at DESC"
    );
    return NextResponse.json({ items: rows }, { headers });
  } catch (error) {
    console.error("Public projects query failed:", error);
    return NextResponse.json(
      { items: [], error: "Miradi haikuweza kupakiwa kwa sasa." },
      { status: 500, headers }
    );
  }
}
