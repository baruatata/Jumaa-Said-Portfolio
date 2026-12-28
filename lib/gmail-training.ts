import nodemailer from "nodemailer";
import { createHmac } from "node:crypto";

export async function sendTrainingPdfEmail(input: { to: string; customerName: string; courseId: string; customerId: string; courseTitle: string }): Promise<{ status: "sent" | "not_configured" | "failed" }> {
  const user = process.env.GMAIL_USER;
  const appPassword = process.env.GMAIL_APP_PASSWORD;
  const linkSecret = process.env.GMAIL_PDF_LINK_SECRET;
  if (!user || !appPassword || !linkSecret) return { status: "not_configured" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.to)) return { status: "failed" };

  const expiresAt = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;
  const payload = Buffer.from(JSON.stringify({ courseId: input.courseId, customerId: input.customerId, expiresAt })).toString("base64url");
  const signature = createHmac("sha256", linkSecret).update(payload).digest("base64url");
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://jumaasaidi.vercel.app").replace(/\/$/, "");
  const downloadUrl = baseUrl + "/api/trainings/download?token=" + encodeURIComponent(payload + "." + signature);
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass: appPassword.replace(/\s/g, "") },
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 20000,
  });

  try {
    await transporter.sendMail({
      from: { name: "Lumbwa Digital", address: user },
      to: input.to,
      subject: "Mafunzo yako ya PDF – Lumbwa Digital",
      text: "Habari " + (input.customerName || "Mteja") + ",\n\nMalipo yako ya mafunzo " + input.courseTitle + " yamethibitishwa. Fungua PDF yako kupitia kiungo hiki salama:\n" + downloadUrl + "\n\nKiungo kitaisha muda baada ya siku 7. Asante kwa kuchagua Lumbwa Digital.",
    });
    return { status: "sent" };
  } catch (error) {
    console.error("[gmail] Training PDF email failed:", error);
    return { status: "failed" };
  } finally {
    transporter.close();
  }
}
