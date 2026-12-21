import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

const COOKIE_NAME = "master_sso_customer_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

export type MasterCustomer = {
  id: string;
  phone: string;
  name: string;
  lumbwaCustomerId: string;
};

function secret() {
  const value = process.env.MASTER_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("MASTER_SESSION_SECRET must contain at least 32 characters.");
  return value;
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function createMasterSession(customer: MasterCustomer) {
  const payload = Buffer.from(JSON.stringify({
    ...customer,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  })).toString("base64url");
  return { token: payload + "." + sign(payload), maxAge: SESSION_TTL_SECONDS };
}

export function readMasterSessionToken(token?: string | null): MasterCustomer | null {
  try {
    if (!token) return null;
    const [payload, signature, extra] = token.split(".");
    if (!payload || !signature || extra) return null;
    const expected = Buffer.from(sign(payload));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as MasterCustomer & { exp: number };
    if (!data.id || !data.phone || !data.name || !data.lumbwaCustomerId ||
        !Number.isInteger(data.exp) || data.exp <= Math.floor(Date.now() / 1000)) return null;
    return { id: data.id, phone: data.phone, name: data.name, lumbwaCustomerId: data.lumbwaCustomerId };
  } catch {
    return null;
  }
}

export function readMasterSession(request: Request | NextRequest): MasterCustomer | null {
  const token = (request.headers.get("cookie") || "").split(";").map(x => x.trim())
    .find(x => x.startsWith(COOKIE_NAME + "="))?.slice(COOKIE_NAME.length + 1);
  return readMasterSessionToken(token);
}

export function masterSessionCookie(token: string, maxAge: number) {
  return COOKIE_NAME + "=" + token + "; HttpOnly; Path=/; SameSite=Lax; Max-Age=" + maxAge +
    (process.env.NODE_ENV === "production" ? "; Secure" : "");
}

export function clearMasterSessionCookie() {
  return COOKIE_NAME + "=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0" +
    (process.env.NODE_ENV === "production" ? "; Secure" : "");
}
