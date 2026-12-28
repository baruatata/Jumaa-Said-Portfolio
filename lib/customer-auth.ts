import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/master-db";
const COOKIE = "master_customer_session";
const secret = () => process.env.CUSTOMER_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET || "";
const sign = (value:string) => createHmac("sha256",secret()).update(value).digest("hex");
export async function createCustomerSession(id:string,email:string){
 const payload = JSON.stringify({id,email,exp:Date.now()+1000*60*60*24*365});
 (await cookies()).set(COOKIE,Buffer.from(payload).toString("base64url")+"."+sign(payload),{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:60*60*24*365});
}
export async function clearCustomerSession(){(await cookies()).delete(COOKIE)}
export async function getCustomer(){
 if(!secret()) return null;
 const token=(await cookies()).get(COOKIE)?.value;if(!token)return null;
 const [encoded,mac]=token.split(".");if(!encoded||!mac)return null;
 try{
  const payload=Buffer.from(encoded,"base64url").toString(),expected=sign(payload),a=Buffer.from(mac),b=Buffer.from(expected);
  if(a.length!==b.length||!timingSafeEqual(a,b))return null;
  const data=JSON.parse(payload);if(!data.exp||data.exp<Date.now())return null;
  const {rows}=await db.query("SELECT id,name,email,phone,created_at FROM customers WHERE id=$1",[data.id]);
  if(!rows[0])return null;
  // Refresh the persistent cookie whenever an authenticated customer uses the system.
  await createCustomerSession(rows[0].id,rows[0].email);
  return rows[0];
 }catch{return null}
}
