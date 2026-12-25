import { NextResponse } from "next/server";
import { getAdminEmail } from "@/lib/admin-auth";
import { getActivepiecesWebhook, saveActivepiecesWebhook, validateActivepiecesWebhook } from "@/lib/activepieces";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminEmail())) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });
  try {
    return NextResponse.json({ configured: !!(await getActivepiecesWebhook()) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[admin/automation] read failed:", error);
    return NextResponse.json({ error: "Imeshindikana kusoma mipangilio ya automation." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await getAdminEmail())) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });
  try {
    const body = await req.json();
    if (body?.action === "save") {
      const webhookUrl = String(body?.webhookUrl || "").trim();
      if (!validateActivepiecesWebhook(webhookUrl)) {
        return NextResponse.json({ error: "Weka Webhook URL halali ya Activepieces Cloud (https://cloud.activepieces.com/api/v1/webhooks/...)."} , { status: 400 });
      }
      await saveActivepiecesWebhook(webhookUrl);
      return NextResponse.json({ ok: true, configured: true });
    }
    if (body?.action === "test") {
      const webhookUrl = await getActivepiecesWebhook();
      if (!webhookUrl) return NextResponse.json({ error: "Hifadhi Webhook URL kwanza." }, { status: 400 });
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "website.connection_test", occurredAt: new Date().toISOString(), data: { source: "Lumbwa Digital Admin Preview", test: true } }),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return NextResponse.json({ error: "Activepieces imerudisha HTTP " + response.status + ". Hakikisha flow imechapishwa na Webhook URL ni sahihi." }, { status: 502 });
      return NextResponse.json({ ok: true, message: "Jaribio limetumwa kwa Activepieces." });
    }
    return NextResponse.json({ error: "Kitendo hakitambuliki." }, { status: 400 });
  } catch (error) {
    console.error("[admin/automation] action failed:", error);
    return NextResponse.json({ error: "Imeshindikana kuunganisha Activepieces. Jaribu tena." }, { status: 500 });
  }
}
