import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Training PDFs must be delivered as email attachments through /api/trainings/email.
// This endpoint intentionally does not stream or expose PDF files in the browser.
export async function GET() {
  return NextResponse.json(
    { error: "PDF za Mafunzo hutumwa kwenye barua pepe. Tumia fomu ya kutuma PDF kwa email." },
    {
      status: 410,
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
