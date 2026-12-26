import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getAdminEmail } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await getAdminEmail())) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });
  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.toLowerCase().endsWith(".pdf")) throw new Error("Faili lazima liwe PDF.");
        return {
          allowedContentTypes: ["application/pdf"],
          maximumSizeInBytes: 25 * 1024 * 1024,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ purpose: "lumbwa-training-pdf" }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        if (!tokenPayload || JSON.parse(tokenPayload).purpose !== "lumbwa-training-pdf") throw new Error("Upload haikuthibitishwa.");
        if (!blob.pathname.toLowerCase().endsWith(".pdf")) throw new Error("Faili si PDF.");
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Imeshindikana kuanzisha upload." }, { status: 400 });
  }
}
