import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getCustomer } from "@/lib/customer-auth";
import { dispatchActivepiecesEvent } from "@/lib/activepieces";

export const runtime = "nodejs";

export async function GET() {
  const customer = await getCustomer();
  if (!customer) return NextResponse.json({ error: "Ingia kwanza." }, { status: 401 });
  await db.query("ALTER TABLE customer_service_requests ADD COLUMN IF NOT EXISTS delivery_file_id UUID REFERENCES media_assets(id), ADD COLUMN IF NOT EXISTS delivery_file_name VARCHAR(255), ADD COLUMN IF NOT EXISTS delivery_message TEXT, ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS delivery_sms_status VARCHAR(24), ADD COLUMN IF NOT EXISTS delivery_sms_response JSONB");
  const { rows } = await db.query("SELECT id,service,details,budget,status,admin_note,created_at,delivery_file_id,delivery_file_name,delivery_message,completed_at,delivery_sms_status FROM customer_service_requests WHERE customer_id=$1 ORDER BY created_at DESC", [customer.id]);
  return NextResponse.json({ items: rows });
}

export async function POST(req: Request) {
  const customer = await getCustomer();
  if (!customer) return NextResponse.json({ error: "Ingia kwanza." }, { status: 401 });
  const body = await req.json();
  const service = String(body.service || "").trim();
  const details = String(body.details || "").trim();
  const budget = String(body.budget || "").trim();
  if (!service || details.length < 8) return NextResponse.json({ error: "Chagua huduma na eleza hitaji lako kwa ufupi." }, { status: 400 });
  const { rows } = await db.query(
    "INSERT INTO customer_service_requests(customer_id,service,details,budget) VALUES($1,$2,$3,$4) RETURNING id,service,details,budget,status,created_at",
    [customer.id, service, details, budget || null]
  );
  const item = rows[0];
  await dispatchActivepiecesEvent("customer_service_request.created", { requestId: String(item.id), service: item.service });
  return NextResponse.json({ item }, { status: 201 });
}
