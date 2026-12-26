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
    const { course_id, video_url } = await request.json();
    if (!course_id || typeof video_url !== "string") return NextResponse.json({ error: "Weka somo na URL ya video." }, { status: 400 });
    let parsed: URL;
    try { parsed = new URL(video_url); } catch { return NextResponse.json({ error: "Video URL si sahihi." }, { status: 400 }); }
    if (parsed.protocol !== "https:") return NextResponse.json({ error: "URL lazima itumie HTTPS." }, { status: 400 });
    const course = await db.query("SELECT id FROM training_courses WHERE id=$1", [course_id]);
    if (!course.rows[0]) return NextResponse.json({ error: "Somo halipo." }, { status: 404 });

    await db.query(`ALTER TABLE training_courses
      ADD COLUMN IF NOT EXISTS mux_upload_id TEXT,
      ADD COLUMN IF NOT EXISTS mux_asset_id TEXT,
      ADD COLUMN IF NOT EXISTS mux_playback_id TEXT,
      ADD COLUMN IF NOT EXISTS mux_video_status TEXT`);

    const response = await fetch("https://api.mux.com/video/v1/assets", {
      method: "POST",
      headers: { Authorization: muxAuth(), "Content-Type": "application/json" },
      body: JSON.stringify({
        inputs: [{ url: video_url }],
        playback_policies: ["signed"],
        video_quality: "basic",
        passthrough: String(course_id),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result?.data?.id) {
      console.error("[mux-url] create asset failed", response.status, result?.error?.messages || result?.error);
      return NextResponse.json({ error: "Mux imeshindwa kuingiza video kutoka URL hiyo." }, { status: 502 });
    }
    await db.query(
      "UPDATE training_courses SET mux_asset_id=$1,mux_playback_id=NULL,mux_video_status='processing',video_url='',updated_at=NOW() WHERE id=$2",
      [result.data.id, course_id]
    );
    return NextResponse.json({ asset_id: result.data.id, status: "processing" }, { status: 202 });
  } catch (error) {
    console.error("[mux-url] error", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Imeshindikana kuanzisha video." }, { status: 500 });
  }
}
