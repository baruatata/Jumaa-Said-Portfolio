import { NextResponse } from "next/server";
import { createSign } from "node:crypto";
import { db } from "@/lib/master-db";
import { getCustomer } from "@/lib/customer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function base64url(value: string) {
  return Buffer.from(value).toString("base64").replaceAll("=", "").replaceAll("+", "-").replaceAll("/", "_");
}

function makePlaybackToken(playbackId: string) {
  const keyId = process.env.MUX_SIGNING_KEY_ID;
  let privateKey = process.env.MUX_PRIVATE_KEY;
  if (!keyId || !privateKey) throw new Error("Mux signing keys hazijawekwa.");
  privateKey = privateKey.replaceAll("\\n", "\n");
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid: keyId }));
  const payload = base64url(JSON.stringify({ sub: playbackId, aud: "v", exp: now + 3600 }));
  const input = header + "." + payload;
  const signer = createSign("RSA-SHA256");
  signer.update(input);
  signer.end();
  return input + "." + signer.sign(privateKey, "base64url");
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const customer = await getCustomer();
  if (!customer) return NextResponse.json({ error: "Ingia kwanza." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Somo halipo." }, { status: 404 });

  const { rows } = await db.query(
    `SELECT c.mux_playback_id,c.price,e.status
     FROM training_courses c
     LEFT JOIN training_enrollments e ON e.course_id=c.id AND e.customer_id=$2
     WHERE c.id=$1 AND c.is_published=true LIMIT 1`,
    [id, customer.id]
  );
  const course = rows[0];
  if (!course?.mux_playback_id) return NextResponse.json({ error: "Video bado inachakatwa." }, { status: 404 });
  if (Number(course.price) > 0 && course.status !== "approved") return NextResponse.json({ error: "Hujaruhusiwa kutazama video hii." }, { status: 403 });
  try {
    const token = makePlaybackToken(course.mux_playback_id);
    return NextResponse.json({ playback_id: course.mux_playback_id, token }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[mux-playback] signing failed", error);
    return NextResponse.json({ error: "Imeshindikana kuandaa video." }, { status: 503 });
  }
}
