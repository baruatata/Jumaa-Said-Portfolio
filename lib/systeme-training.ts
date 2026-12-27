import { db } from "@/lib/master-db";

const API = "https://api.systeme.io/api";

async function request(path: string, init: RequestInit = {}) {
  const key = process.env.SYSTEME_API_KEY;
  if (!key) throw new Error("Systeme.io API haijawekwa.");
  const response = await fetch(API + path, {
    ...init,
    headers: {
      "X-API-Key": key,
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error("Systeme.io API imerudisha HTTP " + response.status);
    (error as any).status = response.status;
    throw error;
  }
  return data;
}

async function ensureTag(name: string): Promise<number> {
  const data = await request("/tags?limit=100");
  const list = Array.isArray(data) ? data : data.items || data.collection || [];
  const existing = list.find((tag: any) => String(tag.name || "").toLowerCase() === name.toLowerCase());
  if (existing?.id) return Number(existing.id);
  const created = await request("/tags", { method: "POST", body: JSON.stringify({ name }) });
  if (!created?.id) throw new Error("Systeme.io haikurudisha kitambulisho cha tag.");
  return Number(created.id);
}

export async function syncTrainingContact(input: {
  email?: string | null;
  name?: string | null;
  phone?: string | null;
  approved: boolean;
}) {
  if (!process.env.SYSTEME_API_KEY) return { status: "not_configured" as const };
  const email = String(input.email || "").trim().toLowerCase();
  if (!email) return { status: "skipped" as const, reason: "Mwanafunzi hana barua pepe." };

  const query = new URLSearchParams({ limit: "100", query: email });
  const found = await request("/contacts?" + query.toString());
  const contacts = Array.isArray(found) ? found : found.items || found.collection || [];
  let contact = contacts.find((item: any) => String(item.email || "").toLowerCase() === email);

  if (!contact) {
    const nameParts = String(input.name || "").trim().split(/\\s+/).filter(Boolean);
    const fields: { slug: string; value: string }[] = [];
    if (nameParts[0]) fields.push({ slug: "first_name", value: nameParts[0] });
    if (nameParts.length > 1) fields.push({ slug: "surname", value: nameParts.slice(1).join(" ") });
    if (input.phone) fields.push({ slug: "phone_number", value: String(input.phone) });
    try {
      contact = await request("/contacts", {
        method: "POST",
        body: JSON.stringify({ email, locale: "en", fields }),
      });
    } catch (error: any) {
      if (error?.status !== 409) throw error;
      const retry = await request("/contacts?" + query.toString());
      const retryList = Array.isArray(retry) ? retry : retry.items || retry.collection || [];
      contact = retryList.find((item: any) => String(item.email || "").toLowerCase() === email);
    }
  }
  if (!contact?.id) throw new Error("Systeme.io haikupata au kuunda contact ya mwanafunzi.");

  const pendingTag = await ensureTag("Lumbwa Digital - Ombi la Mafunzo");
  const approvedTag = await ensureTag("Lumbwa Digital - Mafunzo Yameidhinishwa");
  if (input.approved) {
    await request("/contacts/" + contact.id + "/tags", {
      method: "POST", body: JSON.stringify({ tagId: approvedTag }),
    });
    try {
      await request("/contacts/" + contact.id + "/tags/" + pendingTag, { method: "DELETE" });
    } catch {}
  } else {
    await request("/contacts/" + contact.id + "/tags", {
      method: "POST", body: JSON.stringify({ tagId: pendingTag }),
    });
  }
  return { status: "synced" as const, contactId: contact.id };
}

export async function syncEnrollmentById(enrollmentId: string, approved: boolean) {
  const { rows } = await db.query(
    `SELECT c.email,c.name,c.phone
     FROM training_enrollments e
     JOIN customers c ON c.id=e.customer_id
     WHERE e.id=$1 LIMIT 1`,
    [enrollmentId]
  );
  if (!rows[0]) return { status: "missing" as const };
  return syncTrainingContact({ ...rows[0], approved });
}
