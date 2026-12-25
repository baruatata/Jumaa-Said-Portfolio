import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/master-db";

const SETTING_KEY = "activepieces_webhook_url";
function encryptionKey() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("ADMIN_SESSION_SECRET haijasanidiwa kwa usalama.");
  return createHash("sha256").update(secret).digest();
}
function encrypt(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
}
function decrypt(value: string) {
  const [ivText, tagText, dataText] = value.split(".");
  if (!ivText || !tagText || !dataText) throw new Error("Taarifa za muunganisho hazisomeki.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(dataText, "base64url")), decipher.final()]).toString("utf8");
}
async function ensureTable() {
  await db.query(`CREATE TABLE IF NOT EXISTS admin_integrations (
    integration_key VARCHAR(80) PRIMARY KEY,
    encrypted_value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
}
export function validateActivepiecesWebhook(value: unknown) {
  try {
    const url = new URL(String(value || "").trim());
    return url.protocol === "https:" &&
      url.hostname === "cloud.activepieces.com" &&
      !url.username && !url.password && !url.port &&
      url.pathname.startsWith("/api/v1/webhooks/");
  } catch { return false; }
}
export async function saveActivepiecesWebhook(value: string) {
  await ensureTable();
  await db.query(
    `INSERT INTO admin_integrations(integration_key,encrypted_value,updated_at)
     VALUES($1,$2,NOW())
     ON CONFLICT(integration_key) DO UPDATE SET encrypted_value=EXCLUDED.encrypted_value,updated_at=NOW()`,
    [SETTING_KEY, encrypt(value)]
  );
}
export async function getActivepiecesWebhook() {
  await ensureTable();
  const { rows } = await db.query("SELECT encrypted_value FROM admin_integrations WHERE integration_key=$1", [SETTING_KEY]);
  return rows[0]?.encrypted_value ? decrypt(rows[0].encrypted_value) : null;
}
export async function dispatchActivepiecesEvent(event: string, data: Record<string, unknown>) {
  try {
    const webhook = await getActivepiecesWebhook();
    if (!webhook) return { status: "not_configured" as const };
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, occurredAt: new Date().toISOString(), data }),
      cache: "no-store",
      signal: AbortSignal.timeout(1800),
    });
    if (!response.ok) {
      console.error("[activepieces] webhook returned", response.status);
      return { status: "failed" as const };
    }
    return { status: "sent" as const };
  } catch (error) {
    console.error("[activepieces] dispatch failed:", error);
    return { status: "failed" as const };
  }
}
