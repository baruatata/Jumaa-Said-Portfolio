import { NextResponse } from "next/server";
import { createSign } from "node:crypto";
import { db } from "@/lib/master-db";
import { getCustomer } from "@/lib/customer-auth";

export const runtime = "nodejs";

function base64url(value: string | Buffer) {
  return Buffer.from(value).toString("base64url");
}

function getMuxPrivateKey() {
  const configured = process.env.MUX_PRIVATE_KEY?.trim();
  if (!configured) throw new Error("Mux signing is not configured.");

  // Mux provides the signing key as a base64-encoded PEM. Some deployments
  // store the decoded PEM (sometimes with escaped newlines) instead.
  const normalized = configured.replace(/\\n/g, "\n");
  if (normalized.includes("-----BEGIN")) return normalized;

  const decoded = Buffer.from(normalized, "base64").toString("utf8").trim();
  if (decoded.includes("-----BEGIN") && decoded.includes("PRIVATE KEY-----")) {
    return decoded.replace(/\\n/g, "\n");
  }

  throw new Error("Mux private key is not a supported PEM or base64-encoded PEM.");
}

function createMuxPlaybackToken(playbackId: string) {
  const keyId = process.env.MUX_SIGNING_KEY_ID;
  const privateKey = getMuxPrivateKey();
  if (!keyId) throw new Error("Mux signing is not configured.");

  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid: keyId }));
  const payload = base64url(JSON.stringify({ sub: playbackId, aud: "v", iat: now, exp: now + 60 * 60 * 6 }));
  const unsigned = header + "." + payload;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  return unsigned + "." + signer.sign(privateKey).toString("base64url");
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const { rows } = await db.query(
      "SELECT id,price,content_type,video_url,is_published FROM training_courses WHERE id=$1 LIMIT 1",
      [id]
    );
    const course = rows[0];
    if (!course || !course.is_published || course.content_type !== "video") {
      return NextResponse.json({ error: "Video halipatikani." }, { status: 404 });
    }

    const customer = await getCustomer();
    if (!customer) return NextResponse.json({ error: "Ingia kwenye akaunti yako kwanza." }, { status: 401 });
    if (Number(course.price) > 0) {
      const access = await db.query(
        "SELECT 1 FROM training_lifetime_enrollments WHERE customer_id=$1 AND status='approved' LIMIT 1",
        [customer.id]
      );
      if (!access.rows.length) return NextResponse.json({ error: "Unahitaji kifurushi cha Lifetime kilichoidhinishwa kutazama video hii." }, { status: 403 });
    }

    const source = String(course.video_url || "");
    let playbackId = "";
    try {
      const url = new URL(source);
      if (url.protocol === "https:" && url.hostname === "stream.mux.com") {
        playbackId = url.pathname.split("/").filter(Boolean)[0]?.replace(/\.m3u8$/, "") || "";
      }
    } catch {}
    if (!playbackId || !/^[A-Za-z0-9_-]+$/.test(playbackId)) {
      return NextResponse.json({ authorized: true }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
    }

    const token = createMuxPlaybackToken(playbackId);
    return NextResponse.json(
      { url: `https://stream.mux.com/${playbackId}.m3u8?token=${token}` },
      { headers: { "Cache-Control": "private, no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("[training-playback] Unable to issue playback token:", error);
    return NextResponse.json({ error: "Imeshindikana kufungua video salama kwa sasa." }, { status: 503 });
  }
}
