import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
const COOKIE = "master_admin_session";
function sign(value: string) { return createHmac("sha256", process.env.ADMIN_SESSION_SECRET || "").update(value).digest("hex"); }
export function credentialsReady() { return !!(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET); }
export function verifyCredentials(email: string, password: string) {
  if (!credentialsReady()) return false;
  const a = Buffer.from(email.trim().toLowerCase()), b = Buffer.from(process.env.ADMIN_EMAIL!.trim().toLowerCase());
  const p = Buffer.from(password), q = Buffer.from(process.env.ADMIN_PASSWORD!);
  return a.length === b.length && p.length === q.length && timingSafeEqual(a,b) && timingSafeEqual(p,q);
}
export async function createAdminSession() {
  const payload = `${process.env.ADMIN_EMAIL!.trim().toLowerCase()}:${Date.now()+365*24*60*60*1000}`;
  const jar = await cookies();
  jar.set(COOKIE, `${Buffer.from(payload).toString("base64url")}.${sign(payload)}`, { httpOnly:true, secure:process.env.NODE_ENV==="production", sameSite:"lax", path:"/", maxAge:365*24*60*60 });
}
export async function clearAdminSession() { (await cookies()).delete(COOKIE); }
export async function getAdminEmail(): Promise<string|null> {
  if (!credentialsReady()) return null;
  const token=(await cookies()).get(COOKIE)?.value; if(!token) return null;
  const [encoded,mac]=token.split("."); if(!encoded||!mac) return null;
  try {
    const payload=Buffer.from(encoded,"base64url").toString(), expected=sign(payload);
    const x=Buffer.from(mac), y=Buffer.from(expected);
    if(x.length!==y.length||!timingSafeEqual(x,y)) return null;
    const [email,expiry]=payload.split(":");
    if(email!==process.env.ADMIN_EMAIL!.trim().toLowerCase()||Number(expiry)<Date.now()) return null;
    // Extend the admin session during use; it ends when the admin explicitly logs out.
    await createAdminSession();
    return email;
  } catch { return null; }
}
