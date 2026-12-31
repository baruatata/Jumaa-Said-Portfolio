import nodemailer from "nodemailer";

export async function sendDeliveryEmail(input: {
  to: string;
  customerName: string;
  service: string;
  fileName: string;
  link: string;
  message?: string;
}): Promise<"sent" | "not_configured" | "failed"> {
  const user = process.env.GMAIL_USER?.trim();
  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\\s/g, "");
  if (!user || !appPassword) return "not_configured";
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(input.to.trim())) return "failed";

  const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char] || char));
  const name = escapeHtml(input.customerName || "Mteja");
  const service = escapeHtml(input.service);
  const fileName = escapeHtml(input.fileName);
  const note = input.message ? escapeHtml(input.message).replace(/\\n/g, "<br>") : "";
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
      subject: "Kazi yako imekamilika – Lumbwa Digital",
      text: "Habari " + (input.customerName || "Mteja") + ",\\n\\nKazi yako ya " + input.service + " imekamilika. Faili: " + input.fileName + ".\\nFungua au pakua kazi yako hapa: " + input.link + (input.message ? "\\n\\nUjumbe: " + input.message : "") + "\\n\\nAsante kwa kuchagua Lumbwa Digital.",
      html: '<div style="font-family:Arial,sans-serif;line-height:1.6;color:#222;max-width:600px;margin:auto"><h2 style="color:#c71920">Lumbwa Digital</h2><p>Habari ' + name + ',</p><p>Kazi yako ya <strong>' + service + '</strong> imekamilika.</p><p>Faili: <strong>' + fileName + '</strong></p>' + (note ? '<p>' + note + '</p>' : '') + '<p><a href="' + escapeHtml(input.link) + '" style="display:inline-block;background:#c71920;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Fungua / Pakua kazi yako</a></p><p>Asante kwa kuchagua Lumbwa Digital.</p></div>',
    });
    return "sent";
  } catch (error) {
    console.error("[gmail] Delivery email failed:", error);
    return "failed";
  } finally {
    transporter.close();
  }
}
