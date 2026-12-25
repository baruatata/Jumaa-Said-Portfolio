import {NextResponse} from "next/server";
import {createHash,randomBytes,scrypt as scryptCallback,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {db} from "@/lib/master-db";
export const runtime="nodejs";
const scrypt=promisify(scryptCallback);
const hashToken=(v:string)=>createHash("sha256").update(v).digest("hex");
async function hashPassword(password:string){const salt=randomBytes(16).toString("hex");const key=await scrypt(password,salt,64) as Buffer;return salt+":"+key.toString("hex")}
async function ensureTable(){await db.query(`CREATE TABLE IF NOT EXISTS customer_password_resets (id BIGSERIAL PRIMARY KEY, customer_id TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`)}
async function sendResetEmail(to:string,link:string){
 const apiKey=process.env.BREVO_API_KEY, sender=process.env.BREVO_SENDER_EMAIL||process.env.ADMIN_EMAIL;
 if(!apiKey||!sender) throw new Error("EMAIL_SENDER_NOT_CONFIGURED");
 const response=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"accept":"application/json","api-key":apiKey,"content-type":"application/json"},body:JSON.stringify({sender:{name:"Lumbwa Digital",email:sender},to:[{email:to}],subject:"Badilisha nenosiri la akaunti yako - Lumbwa Digital",htmlContent:`<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#171717"><h2>Umeomba kubadilisha nenosiri</h2><p>Bonyeza kitufe hapa chini kuweka nenosiri jipya. Kiungo hiki kitaisha muda baada ya dakika 30.</p><p><a href="${link}" style="display:inline-block;background:#c90024;color:#fff;padding:14px 22px;text-decoration:none;border-radius:8px;font-weight:bold">Badilisha nenosiri</a></p><p>Kama hukuomba mabadiliko haya, puuza barua pepe hii.</p><p>Lumbwa Digital</p></div>`})});
 if(!response.ok) throw new Error("EMAIL_SEND_FAILED");
}
export async function POST(req:Request){
 try{
  const body=await req.json(), action=String(body.action||"request");
  await ensureTable();
  if(action==="request"){
   const email=String(body.email||"").trim().toLowerCase();
   if(!/^\\S+@\\S+\\.\\S+$/.test(email)) return NextResponse.json({error:"Weka barua pepe sahihi."},{status:400});
   const {rows}=await db.query("SELECT id,email FROM customers WHERE email=$1",[email]);
   if(rows[0]){
    const token=randomBytes(32).toString("base64url"), tokenHash=hashToken(token);
    await db.query("UPDATE customer_password_resets SET used_at=NOW() WHERE customer_id=$1 AND used_at IS NULL",[rows[0].id]);
    await db.query("INSERT INTO customer_password_resets(customer_id,token_hash,expires_at) VALUES($1,$2,NOW()+INTERVAL '30 minutes')",[rows[0].id,tokenHash]);
    const origin=new URL(req.url).origin, link=origin+"/customer/reset-password?token="+encodeURIComponent(token);
    await sendResetEmail(rows[0].email,link);
   }
   return NextResponse.json({ok:true,message:"Kama barua pepe imesajiliwa, utapokea kiungo cha kubadilisha nenosiri."});
  }
  if(action==="reset"){
   const token=String(body.token||""),password=String(body.password||"");
   if(token.length<30||password.length<8) return NextResponse.json({error:"Weka nenosiri lenye angalau herufi 8 na kiungo sahihi."},{status:400});
   const {rows}=await db.query("SELECT id,customer_id FROM customer_password_resets WHERE token_hash=$1 AND used_at IS NULL AND expires_at>NOW() LIMIT 1",[hashToken(token)]);
   if(!rows[0]) return NextResponse.json({error:"Kiungo hiki si sahihi au muda wake umeisha. Omba kiungo kipya."},{status:400});
   const passwordHash=await hashPassword(password);
   const client=await db.connect();
   try{
    await client.query("BEGIN");
    await client.query("UPDATE customers SET password_hash=$1 WHERE id::text=$2",[passwordHash,rows[0].customer_id]);
    await client.query("UPDATE customer_password_resets SET used_at=NOW() WHERE customer_id=$1 AND used_at IS NULL",[rows[0].customer_id]);
    await client.query("COMMIT");
   }catch(error){await client.query("ROLLBACK");throw error}finally{client.release()}
   return NextResponse.json({ok:true,message:"Nenosiri limebadilishwa. Sasa unaweza kuingia."});
  }
  return NextResponse.json({error:"Ombi halitambuliki."},{status:400});
 }catch(error:any){
  console.error("Customer password reset error:",error?.message||error);
  if(error?.message==="EMAIL_SENDER_NOT_CONFIGURED") return NextResponse.json({error:"Huduma ya kutuma email haijaunganishwa bado. Tafadhali wasiliana na timu ya Lumbwa Digital."},{status:503});
  return NextResponse.json({error:"Imeshindikana kutuma ombi. Jaribu tena baadaye."},{status:500});
 }
}
