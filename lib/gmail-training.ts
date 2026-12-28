import nodemailer from "nodemailer";

export async function sendTrainingPdfEmail(input: {
  to: string;
  customerName: string;
  courseTitle: string;
  pdfUrl: string;
  fileName?: string;
}): Promise<{ status: "sent" | "not_configured" | "failed" | "too_large" }> {
  const user = process.env.GMAIL_USER?.trim();
  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!user || !appPassword) return { status: "not_configured" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.to.trim())) return { status: "failed" };

  try {
    const url = new URL(input.pdfUrl);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".public.blob.vercel-storage.com")) {
      console.error("[gmail] Training PDF URL is not an allowed public Vercel Blob URL.");
      return { status: "failed" };
    }

    const pdfResponse = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20000) });
    if (!pdfResponse.ok) {
      console.error("[gmail] Training PDF fetch failed with status:", pdfResponse.status);
      return { status: "failed" };
    }
    const declaredSize = Number(pdfResponse.headers.get("content-length") || 0);
    if (declaredSize > 18 * 1024 * 1024) return { status: "too_large" };
    const bytes = Buffer.from(await pdfResponse.arrayBuffer());
    if (bytes.length > 18 * 1024 * 1024) return { status: "too_large" };
    if (bytes.length < 5 || bytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
      console.error("[gmail] Training file is not a valid PDF.");
      return { status: "failed" };
    }

    const filename = String(input.fileName || "mafunzo.pdf").replace(/[\r\n"]/g, "").slice(0, 150);
    const safeFilename = filename.toLowerCase().endsWith(".pdf") ? filename : filename + ".pdf";
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass: appPassword },
      connectionTimeout: 12000,
      greetingTimeout: 12000,
      socketTimeout: 30000,
    });
    try {
      await transporter.sendMail({
        from: { name: "Lumbwa Digital", address: user },
        to: input.to.trim(),
        subject: "PDF yako ya mafunzo – " + input.courseTitle,
        text: "Habari " + (input.customerName || "Mteja") + ",\n\nTumeambatanisha PDF ya mafunzo '" + input.courseTitle + "' kwenye barua pepe hii. Asante kwa kuchagua Lumbwa Digital.",
        attachments: [{ filename: safeFilename, content: bytes, contentType: "application/pdf" }],
      });
      return { status: "sent" };
    } finally {
      transporter.close();
    }
  } catch (error) {
    console.error("[gmail] Training PDF attachment email failed:", error);
    return { status: "failed" };
  }
}
