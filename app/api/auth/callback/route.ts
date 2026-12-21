import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { createMasterSession, masterSessionCookie } from "@/lib/master-session";

export const runtime = "nodejs";

function clearState(response: NextResponse) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", "master_sso_state=; HttpOnly; Path=/api/auth/callback; SameSite=Lax; Max-Age=0" + secure);
  response.headers.append("Set-Cookie", "master_sso_next=; HttpOnly; Path=/api/auth/callback; SameSite=Lax; Max-Age=0" + secure);
  return response;
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const normalized = digits.startsWith("0") && digits.length === 10
    ? "255" + digits.slice(1)
    : digits.length === 9 ? "255" + digits : digits;
  return /^255[0-9]{9}$/.test(normalized) ? normalized : null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code") || "";
  const suppliedState = url.searchParams.get("state") || "";
  const cookieHeader = request.headers.get("cookie") || "";
  const cookie = (name: string) => cookieHeader.split(";").map(x => x.trim())
    .find(x => x.startsWith(name + "="))?.slice(name.length + 1) || "";
  const expectedState = cookie("master_sso_state");
  const stateA = Buffer.from(suppliedState);
  const stateB = Buffer.from(expectedState);
  const next = cookie("master_sso_next") === "/customer" ? "/customer" : "/ai";

  if (!code || code.length > 200 || stateA.length < 32 || stateA.length !== stateB.length ||
      !timingSafeEqual(stateA, stateB)) {
    return clearState(NextResponse.redirect(new URL("/login?error=sso", url.origin)));
  }

  const base = (process.env.LUMBWA_AI_BASE_URL || "https://lumbwadigital-ai.vercel.app").replace(/\/$/, "");
  const secret = process.env.MASTER_SSO_SHARED_SECRET;
  if (!secret || secret.length < 32) {
    return clearState(NextResponse.redirect(new URL("/login?error=setup", url.origin)));
  }

  try {
    const response = await fetch(base + "/api/sso/exchange", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + secret },
      body: JSON.stringify({ code }),
      cache: "no-store",
    });
    if (!response.ok) return clearState(NextResponse.redirect(new URL("/login?error=expired", url.origin)));
    const data = await response.json() as { ok?: boolean; customer?: { id: string; phone: string; name: string } };
    if (!data.ok || !data.customer?.id || !data.customer.phone || !data.customer.name) {
      return clearState(NextResponse.redirect(new URL("/login?error=invalid", url.origin)));
    }

    const phone = normalizePhone(data.customer.phone);
    if (!phone || !/^[0-9a-f-]{36}$/i.test(data.customer.id)) {
      return clearState(NextResponse.redirect(new URL("/login?error=invalid", url.origin)));
    }

    const client = await db.connect();
    let masterCustomer: { id: string; name: string; phone: string; lumbwa_customer_id: string } | null = null;
    try {
      await client.query("BEGIN");
      const linked = await client.query(
        "SELECT id,name,phone,phone_e164,lumbwa_customer_id FROM customers WHERE lumbwa_customer_id=$1 LIMIT 1 FOR UPDATE",
        [data.customer.id]
      );
      if (linked.rows[0]) {
        if (linked.rows[0].phone_e164 && linked.rows[0].phone_e164 !== phone) {
          throw new Error("identity_mismatch");
        }
        const updated = await client.query(
          "UPDATE customers SET phone_e164=COALESCE(phone_e164,$1), phone=COALESCE(phone,$1), updated_at=now() WHERE id=$2 RETURNING id,name,phone,lumbwa_customer_id",
          [phone, linked.rows[0].id]
        );
        masterCustomer = updated.rows[0];
      } else {
        const matches = await client.query(
          "SELECT id,name FROM customers WHERE phone_e164=$1 LIMIT 2 FOR UPDATE",
          [phone]
        );
        if (matches.rows.length > 1) throw new Error("phone_ambiguous");
        if (matches.rows.length === 1) {
          const updated = await client.query(
            "UPDATE customers SET lumbwa_customer_id=$1, phone_e164=$2, phone=COALESCE(phone,$2), updated_at=now() WHERE id=$3 RETURNING id,name,phone,lumbwa_customer_id",
            [data.customer.id, phone, matches.rows[0].id]
          );
          masterCustomer = updated.rows[0];
        } else {
          const created = await client.query(
            "INSERT INTO customers (name,email,phone,password_hash,phone_e164,lumbwa_customer_id) VALUES ($1,NULL,$2,NULL,$2,$3) RETURNING id,name,phone,lumbwa_customer_id",
            [data.customer.name.trim() || "Mteja", phone, data.customer.id]
          );
          masterCustomer = created.rows[0];
        }
      }
      if (!masterCustomer) throw new Error("customer_link_failed");
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    const session = createMasterSession({
      id: masterCustomer.id,
      phone,
      name: masterCustomer.name || data.customer.name || "Mteja",
      lumbwaCustomerId: data.customer.id,
    });
    const result = NextResponse.redirect(new URL(next, url.origin));
    result.headers.set("Set-Cookie", masterSessionCookie(session.token, session.maxAge));
    return clearState(result);
  } catch (error) {
    const reason = error instanceof Error && error.message === "phone_ambiguous" ? "link" :
      error instanceof Error && error.message === "identity_mismatch" ? "link" : "unavailable";
    return clearState(NextResponse.redirect(new URL("/login?error=" + reason, url.origin)));
  }
}
