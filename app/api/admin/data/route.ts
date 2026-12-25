import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getAdminEmail } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tables: Record<string, string> = {
  content: "admin_content",
  announcements: "announcements",
  projects: "portfolio_projects",
};

const fields: Record<string, string[]> = {
  content: ["section", "title", "body", "image_url", "is_published"],
  announcements: ["title", "body", "image_url", "starts_at", "ends_at", "is_published"],
  projects: ["title", "description", "category", "image_url", "project_url", "is_published", "sort_order"],
};

async function readBody(req: Request) {
  try {
    const body = await req.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const actor = await getAdminEmail();
  if (!actor) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });

  const key = new URL(req.url).searchParams.get("type") || "content";
  const table = tables[key];
  if (!table) return NextResponse.json({ error: "Aina haijulikani." }, { status: 400 });

  try {
    const { rows } = await db.query(`SELECT * FROM ${table} ORDER BY created_at DESC NULLS LAST`);
    return NextResponse.json({ items: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[admin/data] Failed to load:", error);
    return NextResponse.json({ error: "Imeshindikana kupakia taarifa. Jaribu tena." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const actor = await getAdminEmail();
  if (!actor) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });

  const body = await readBody(req);
  const type = body?.type;
  const data = body?.data;
  const table = tables[type];
  const allowed = fields[type];

  if (!table || !allowed || !data || typeof data !== "object" || Array.isArray(data)) {
    return NextResponse.json({ error: "Ombi si sahihi." }, { status: 400 });
  }

  const values = allowed.filter((key) => data[key] !== undefined);
  if (!values.length) return NextResponse.json({ error: "Hakuna taarifa." }, { status: 400 });

  if (type === "content" && (typeof data.section !== "string" || !data.section.trim())) {
    return NextResponse.json({ error: "Chagua sehemu ya taarifa kabla ya kuhifadhi." }, { status: 400 });
  }

  try {
    const params = values.map((key) => data[key]);
    const columns = values.map((key) => `"${key}"`).join(",");
    const placeholders = values.map((_, index) => `$${index + 1}`).join(",");

    let rows;
    let auditAction = "create";

    if (type === "content") {
      // Each content section (Home, About, Services, Contact) is a single record.
      // Saving an existing section updates it instead of triggering a duplicate-key error.
      const updates = values
        .filter((key) => key !== "section")
        .map((key) => `"${key}" = EXCLUDED."${key}"`);

      if (!updates.length) {
        return NextResponse.json({ error: "Weka kichwa au maudhui kabla ya kuhifadhi." }, { status: 400 });
      }

      const result = await db.query(
        `INSERT INTO ${table} (${columns}) VALUES (${placeholders})
         ON CONFLICT ("section") DO UPDATE SET ${updates.join(", ")}, updated_at = NOW()
         RETURNING *, (xmax = 0) AS inserted`,
        params
      );
      rows = result.rows;
      auditAction = rows[0]?.inserted ? "create" : "update";
    } else {
      const result = await db.query(
        `INSERT INTO ${table} (${columns}) VALUES (${placeholders}) RETURNING * `,
        params
      );
      rows = result.rows;
    }

    if (!rows[0]) throw new Error("No row returned after save.");

    await db.query(
      "INSERT INTO admin_audit_log(action,entity_type,entity_id,actor_email) VALUES($1,$2,$3,$4)",
      [auditAction, type, rows[0].id, actor]
    );

    const { inserted: _inserted, ...item } = rows[0];
    return NextResponse.json({ item }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[admin/data] Failed to save:", error);
    return NextResponse.json({ error: "Imeshindikana kuhifadhi taarifa. Hakikisha sehemu na taarifa ulizojaza ni sahihi." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const actor = await getAdminEmail();
  if (!actor) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });

  const body = await readBody(req);
  const type = body?.type;
  const id = body?.id;
  const data = body?.data;
  const table = tables[type];
  const allowed = fields[type];

  if (!table || !allowed || !id || !data || typeof data !== "object" || Array.isArray(data)) {
    return NextResponse.json({ error: "Ombi si sahihi." }, { status: 400 });
  }

  const values = allowed.filter((key) => data[key] !== undefined);
  if (!values.length) return NextResponse.json({ error: "Hakuna mabadiliko." }, { status: 400 });

  try {
    const params = values.map((key) => data[key]);
    params.push(id);
    const sets = values.map((key, index) => `"${key}" = $${index + 1}`).join(", ");
    const { rows } = await db.query(
      `UPDATE ${table} SET ${sets}, updated_at = NOW() WHERE id = $${params.length} RETURNING *`,
      params
    );

    if (!rows[0]) return NextResponse.json({ error: "Taarifa haipo." }, { status: 404 });

    await db.query(
      "INSERT INTO admin_audit_log(action,entity_type,entity_id,actor_email) VALUES($1,$2,$3,$4)",
      ["update", type, id, actor]
    );

    return NextResponse.json({ item: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[admin/data] Failed to update:", error);
    return NextResponse.json({ error: "Imeshindikana kusasisha taarifa. Jaribu tena." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const actor = await getAdminEmail();
  if (!actor) return NextResponse.json({ error: "Haujathibitishwa." }, { status: 401 });

  const body = await readBody(req);
  const type = body?.type;
  const id = body?.id;
  const table = tables[type];

  if (!table || !id) return NextResponse.json({ error: "Ombi si sahihi." }, { status: 400 });

  try {
    const { rowCount } = await db.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
    if (!rowCount) return NextResponse.json({ error: "Taarifa haipo." }, { status: 404 });

    await db.query(
      "INSERT INTO admin_audit_log(action,entity_type,entity_id,actor_email) VALUES($1,$2,$3,$4)",
      ["delete", type, id, actor]
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/data] Failed to delete:", error);
    return NextResponse.json({ error: "Imeshindikana kufuta taarifa. Jaribu tena." }, { status: 500 });
  }
}
