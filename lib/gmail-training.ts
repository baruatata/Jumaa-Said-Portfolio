import nodemailer from "nodemailer";

export async function sendTrainingPdfEmail(input: {
  to: string;
  customerName: string;
  courseTitle: string;
  pdfUrl: string;
  fileName?: string;
}): Promise<{ status: "sent" | "not_configured" | "failed" | "too_large" }> {
  const user = process.env.GMAIL_USER;
  const appPassword = process.env.GMAIL_APP_PASSWORD;
  if (!user || !appPassword) return { status: "not_configured" };
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(input.to)) return { status: "failed" };

  let url: URL;
  try { url = new URL(input.pdfUrl); } catch { return { status: "failed" }; }
  if (url.protocol !== "https:" || !url.hostname.endsWith(".public.blob.vercel-storage.com")) return { status: "failed" };

  const pdfResponse = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  if (!pdfResponse.ok) return { status: "failed" };
  const contentType = pdfResponse.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("pdf")) return { status: "failed" };
  const declaredSize = Number(pdfResponse.headers.get("content-length") || 0);
  if (declaredSize > 18 * 1024 * 1024) return { status: "too_large" };
  const bytes = Buffer.from(await pdfResponse.arrayBuffer());
  if (!bytes.length || bytes.length > 18 * 1024 * 1024) return { status: "too_large" };

  const filename = String(input.fileName || "mafunzo.pdf").replace(/[\\r\\n"]/g, "").slice(0, 150);
  const safeFilename = filename.toLowerCase().endsWith(".pdf") ? filename : filename + ".pdf";
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass: appPassword.replace(/\\s/g, "") },
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 30000,
  });
  try {
    await transporter.sendMail({
      from: { name: "Lumbwa Digital", address: user },
      to: input.to,
      subject: "PDF yako ya mafunzo – " + input.courseTitle,
      text: "Habari " + (input.customerName || "Mteja") + ",\\n\\nTumeambatanisha PDF ya mafunzo '" + input.courseTitle + "' kwenye barua pepe hii. Asante kwa kuchagua Lumbwa Digital.",
      attachments: [{ filename: safeFilename, content: bytes, contentType: "application/pdf" }],
    });
    return { status: "sent" };
  } catch (error) {
    console.error("[gmail] Training PDF attachment email failed:", error);
    return { status: "failed" };
  } finally {
    transporter.close();
  }
}
