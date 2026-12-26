import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getAdminEmail } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function muxAuth() {
  const id = process.env.MUX_TOKEN_ID;
  const secret = process.env.MUX_TOKEN_SECRET;
  if (!id || !secret) throw new Error("Mux API credentials hazijawekwa.");
  return "Basic " + Buffer.from(id + ":" + secret).toString("base64");
}

export async function POST(request: Request) {
  if (!(await getAdminEmail())) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });
  try {
    const { course_id } = await request.json();
    if (!course_id) return NextResponse.json({ error: "Chagua somo kwanza." }, { status: 400 });
    const course = await db.query("SELECT id FROM training_courses WHERE id=$1", [course_id]);
    if (!course.rows[0]) return NextResponse.json({ error: "Somo halipo." }, { status: 404 });

    await db.query(`ALTER TABLE training_courses
      ADD COLUMN IF NOT EXISTS mux_upload_id TEXT,
      ADD COLUMN IF NOT EXISTS mux_asset_id TEXT,
      ADD COLUMN IF NOT EXISTS mux_playback_id TEXT,
      ADD COLUMN IF NOT EXISTS mux_video_status TEXT`);

    const origin = new URL(request.url).origin;
    const response = await fetch("https://api.mux.com/video/v1/uploads", {
      method: "POST",
      headers: { Authorization: muxAuth(), "Content-Type": "application/json" },
      body: JSON.stringify({
        cors_origin: origin,
        timeout: 86400,
        new_asset_settings: {
          playback_policies: ["signed"],
          video_quality: "basic",
          passthrough: String(course_id),
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result?.data?.id || !result?.data?.url) {
      console.error("[mux-upload] create direct upload failed", response.status, result?.error?.messages || result?.error);
      return NextResponse.json({ error: "Mux imeshindwa kuanzisha upload. Hakiki API credentials." }, { status: 502 });
    }

    await db.query(
      "UPDATE training_courses SET mux_upload_id=$1,mux_video_status='waiting_upload',mux_asset_id=NULL,mux_playback_id=NULL,video_url='',updated_at=NOW() WHERE id=$2",
      [result.data.id, course_id]
    );
    return NextResponse.json({ upload_url: result.data.url, upload_id: result.data.id });
  } catch (error) {
    console.error("[mux-upload] error", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Imeshindikana kuanzisha upload." }, { status: 500 });
  }
}
