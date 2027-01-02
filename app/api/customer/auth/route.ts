import {NextResponse} from "next/server";
import {createHmac,randomBytes,randomInt,scrypt as scryptCallback,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {db} from "@/lib/master-db";
import {createCustomerSession,clearCustomerSession,getCustomer} from "@/lib/customer-auth";
export const runtime="nodejs";
const scrypt=promisify(scryptCallback);
async function hash(password:string){const salt=randomBytes(16).toString("hex");const key=await scrypt(password,salt,64) as Buffer;return salt+":"+key.toString("hex")}
async function verify(password:string,stored:string){const [salt,key]=stored.split(":");if(!salt||!key)return false;const actual=await scrypt(password,salt,64) as Buffer,expected=Buffer.from(key,"hex");return actual.length===expected.length&&timingSafeEqual(actual,expected)}
function normalizePhone(value:unknown){const digits=String(value??"").replace(/[^0-9]/g,"");if(digits.startsWith("0")&&digits.length===10)return "255"+digits.slice(1);if(digits.startsWith("255")&&digits.length===12)return digits;if(digits.length===9)return "255"+digits;return ""}
async function customerRateLimitKeys(req:Request,email:string){
 const secret=process.env.CUSTOMER_SESSION_SECRET||process.env.ADMIN_SESSION_SECRET;
 if(!secret)throw new Error("Customer session secret is not configured.");
 const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||req.headers.get("x-real-ip")||"unknown";
 const digest=(value:string)=>createHmac("sha256",secret).update(value).digest("hex");
 return [digest("customer-ip:"+ip),digest("customer-email:"+email.trim().toLowerCase())];
}
async function ensureCustomerRateLimitTable(){
 await db.query("CREATE TABLE IF NOT EXISTS customer_login_attempt_limits(fingerprint CHAR(64) PRIMARY KEY,attempts INTEGER NOT NULL DEFAULT 0,window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),blocked_until TIMESTAMPTZ)");
}
async function customerLoginBlocked(keys:string[]){
 await ensureCustomerRateLimitTable();
 const result=await db.query("SELECT 1 FROM customer_login_attempt_limits WHERE fingerprint=ANY($1::char(64)[]) AND blocked_until>NOW() LIMIT 1",[keys]);
 return result.rows.length>0;
}
async function recordCustomerLoginFailure(keys:string[]){
 await db.query("INSERT INTO customer_login_attempt_limits(fingerprint,attempts,window_started_at) SELECT value,1,NOW() FROM unnest($1::char(64)[]) AS value ON CONFLICT(fingerprint) DO UPDATE SET attempts=CASE WHEN customer_login_attempt_limits.window_started_at<NOW()-INTERVAL '15 minutes' THEN 1 ELSE customer_login_attempt_limits.attempts+1 END,window_started_at=CASE WHEN customer_login_attempt_limits.window_started_at<NOW()-INTERVAL '15 minutes' THEN NOW() ELSE customer_login_attempt_limits.window_started_at END,blocked_until=CASE WHEN (CASE WHEN customer_login_attempt_limits.window_started_at<NOW()-INTERVAL '15 minutes' THEN 1 ELSE customer_login_attempt_limits.attempts+1 END)>=5 THEN NOW()+INTERVAL '15 minutes' ELSE NULL END",[keys]);
}
async function clearCustomerLoginFailures(keys:string[]){
 await db.query("DELETE FROM customer_login_attempt_limits WHERE fingerprint=ANY($1::char(64)[])",[keys]);
}
function otpSecret(){return process.env.CUSTOMER_OTP_SECRET||process.env.CUSTOMER_SESSION_SECRET||process.env.ADMIN_SESSION_SECRET||""}
function otpDigest(code:string){return createHmac("sha256",otpSecret()).update(code).digest("hex")}
async function ensureOtpTable(){await db.query(`CREATE TABLE IF NOT EXISTS customer_registration_otps(email VARCHAR(254) PRIMARY KEY,phone VARCHAR(20) NOT NULL,name VARCHAR(120) NOT NULL,password_hash TEXT NOT NULL,otp_hash VARCHAR(64) NOT NULL,expires_at TIMESTAMPTZ NOT NULL,last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),attempts INTEGER NOT NULL DEFAULT 0,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);await db.query("CREATE INDEX IF NOT EXISTS customer_registration_otps_phone_idx ON customer_registration_otps(phone)")}
async function enforceOtpRequestLimit(req:Request,email:string,phone:string){
 const secret=process.env.CUSTOMER_OTP_SECRET||process.env.CUSTOMER_SESSION_SECRET||process.env.ADMIN_SESSION_SECRET||"";
 if(!secret)throw new Error("OTP rate-limit secret is not configured.");
 const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||req.headers.get("x-real-ip")||"unknown";
 const digest=(value:string)=>createHmac("sha256",secret).update(value).digest("hex");
 const keys=[digest("otp-ip:"+ip),digest("otp-email:"+email),digest("otp-phone:"+phone)];
 await db.query("CREATE TABLE IF NOT EXISTS customer_otp_request_limits(fingerprint CHAR(64) PRIMARY KEY,attempts INTEGER NOT NULL DEFAULT 0,window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
 const result=await db.query(`INSERT INTO customer_otp_request_limits(fingerprint,attempts,window_started_at)
 SELECT value,1,NOW() FROM unnest($1::char(64)[]) AS value
 ON CONFLICT(fingerprint) DO UPDATE SET
 attempts=CASE WHEN customer_otp_request_limits.window_started_at<NOW()-INTERVAL '1 hour' THEN 1 ELSE customer_otp_request_limits.attempts+1 END,
 window_started_at=CASE WHEN customer_otp_request_limits.window_started_at<NOW()-INTERVAL '1 hour' THEN NOW() ELSE customer_otp_request_limits.window_started_at END
 RETURNING attempts`,[keys]);
 return result.rows.some((row:any)=>Number(row.attempts)>5);
}

async function sendRegistrationOtp(to:string,code:string){const apiKey=process.env.EHUB_SMS_API_KEY,secret=process.env.EHUB_SMS_API_SECRET,senderId=process.env.EHUB_SMS_SENDER_ID;if(!apiKey||!secret||!senderId)return {status:"not_configured"};const path="/api/v1/sms/send",message="LUMBWA DIGITAL: OTP yako ya kuthibitisha usajili ni "+code+". Itatumika ndani ya dakika 5. Usiishirikishe na mtu yeyote.",body=JSON.stringify({to,message,sender_id:senderId}),timestamp=String(Math.floor(Date.now()/1000)),payload=[timestamp,"POST",path,body].join("\n"),signature=createHmac("sha256",secret).update(payload).digest("hex");const response=await fetch("https://sms.ehub.co.tz"+path,{method:"POST",headers:{Authorization:"Bearer "+apiKey,"X-Timestamp":timestamp,"X-Signature":signature,"Content-Type":"application/json"},body,cache:"no-store",signal:AbortSignal.timeout(12000)});const data=await response.json().catch(()=>({}));return {status:response.ok&&data?.success?"sent":"failed"}}
export async function GET(){const customer=await getCustomer();return NextResponse.json({authenticated:!!customer,customer},{headers:{"Cache-Control":"no-store"}})}
export async function POST(req:Request){
 try{
  const body=await req.json(),action=String(body.action||"login"),email=String(body.email||"").trim().toLowerCase(),password=String(body.password||"");
  if(!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<8)return NextResponse.json({error:"Weka barua pepe sahihi na nenosiri lenye angalau herufi 8."},{status:400});
  if(action==="request-register-otp"){
   const name=String(body.name||"").trim(),phone=normalizePhone(body.phone);
   if(name.length<2)return NextResponse.json({error:"Weka jina lako kamili."},{status:400});
   if(!phone)return NextResponse.json({error:"Weka namba sahihi ya simu ya Tanzania, mfano 07XXXXXXXX au +2557XXXXXXXX."},{status:400});
   if(!otpSecret())return NextResponse.json({error:"Uthibitisho wa OTP haujaandaliwa kwenye mfumo."},{status:503});
   let otpLimited=false;
   try{otpLimited=await enforceOtpRequestLimit(req,email,phone)}catch(error){console.error("[customer-auth] OTP rate limiter unavailable:",error);return NextResponse.json({error:"Uthibitisho wa usalama haupatikani kwa sasa. Jaribu tena baadaye."},{status:503})}
   if(otpLimited)return NextResponse.json({error:"Umefikia kikomo cha maombi ya OTP. Subiri saa moja kisha ujaribu tena."},{status:429});
   await ensureOtpTable();
   const existing=await db.query("SELECT id,email,phone FROM customers WHERE lower(email)=lower($1) OR phone=$2 LIMIT 1",[email,phone]);
   if(existing.rows[0])return NextResponse.json({error:existing.rows[0].email?.toLowerCase()===email?"Barua pepe hii tayari imesajiliwa. Ingia badala yake.":"Namba hii ya simu tayari imetumika kwenye akaunti nyingine."},{status:409});
   const recent=await db.query("SELECT last_sent_at FROM customer_registration_otps WHERE email=$1 OR phone=$2 ORDER BY last_sent_at DESC LIMIT 1",[email,phone]);
   if(recent.rows[0]&&Date.now()-new Date(recent.rows[0].last_sent_at).getTime()<60000)return NextResponse.json({error:"Subiri dakika moja kabla ya kuomba OTP nyingine."},{status:429});
   const code=String(randomInt(100000,1000000)),password_hash=await hash(password);
   await db.query("INSERT INTO customer_registration_otps(email,phone,name,password_hash,otp_hash,expires_at,last_sent_at,attempts) VALUES($1,$2,$3,$4,$5,NOW()+INTERVAL '5 minutes',NOW(),0) ON CONFLICT(email) DO UPDATE SET phone=EXCLUDED.phone,name=EXCLUDED.name,password_hash=EXCLUDED.password_hash,otp_hash=EXCLUDED.otp_hash,expires_at=EXCLUDED.expires_at,last_sent_at=NOW(),attempts=0",[email,phone,name,password_hash,otpDigest(code)]);
   let sms;
   try{sms=await sendRegistrationOtp(phone,code)}catch(error){sms={status:"failed"}}
   if(sms.status!=="sent"){await db.query("DELETE FROM customer_registration_otps WHERE email=$1",[email]);return NextResponse.json({error:sms.status==="not_configured"?"Huduma ya SMS ya OTP haijaunganishwa. Hakuna akaunti iliyofunguliwa.":"OTP haikutumwa. Hakuna akaunti iliyofunguliwa; jaribu tena baadaye."},{status:502})}
   return NextResponse.json({otpRequired:true,message:"Tumetuma OTP kwa SMS kwenye namba yako. Ingiza tarakimu 6 kuthibitisha usajili."},{status:200});
  }
  if(action==="verify-register-otp"){
   const code=String(body.otp||"").replace(/\D/g,"");
   if(!/^\d{6}$/.test(code))return NextResponse.json({error:"Ingiza OTP yenye tarakimu 6."},{status:400});
   await ensureOtpTable();
   const client=await db.connect();
   let customer:any=null;
   try{
    await client.query("BEGIN");
    const pending=await client.query("SELECT email,phone,name,password_hash,otp_hash,expires_at,attempts FROM customer_registration_otps WHERE email=$1 FOR UPDATE",[email]);
    const row=pending.rows[0];
    if(!row||new Date(row.expires_at).getTime()<=Date.now()){await client.query("ROLLBACK");return NextResponse.json({error:"OTP imeisha muda au haipo. Omba OTP mpya."},{status:400})}
    if(row.attempts>=5){await client.query("DELETE FROM customer_registration_otps WHERE email=$1",[email]);await client.query("COMMIT");return NextResponse.json({error:"Umefikia idadi ya majaribio. Omba OTP mpya."},{status:429})}
    const actual=Buffer.from(otpDigest(code),"hex"),expected=Buffer.from(row.otp_hash,"hex");
    if(actual.length!==expected.length||!timingSafeEqual(actual,expected)){
     const attempts=row.attempts+1;
     if(attempts>=5)await client.query("DELETE FROM customer_registration_otps WHERE email=$1",[email]);else await client.query("UPDATE customer_registration_otps SET attempts=$1 WHERE email=$2",[attempts,email]);
     await client.query("COMMIT");
     return NextResponse.json({error:attempts>=5?"OTP si sahihi. Umefikia majaribio 5; omba OTP mpya.":"OTP si sahihi. Hakikisha umeingiza tarakimu 6 ulizotumiwa kwa SMS."},{status:attempts>=5?429:400});
    }
    const created=await client.query("INSERT INTO customers(name,email,phone,password_hash) VALUES($1,$2,$3,$4) RETURNING id,name,email,phone,created_at",[row.name,row.email,row.phone,row.password_hash]);
    customer=created.rows[0];
    await client.query("DELETE FROM customer_registration_otps WHERE email=$1",[email]);
    await client.query("COMMIT");
   }catch(error){await client.query("ROLLBACK").catch(()=>{});throw error}finally{client.release()}
   await createCustomerSession(customer.id,customer.email);
   return NextResponse.json({customer},{status:201});
  }
  if(action==="register")return NextResponse.json({error:"Usajili mpya unahitaji uthibitisho wa OTP kwa SMS."},{status:400});
  let loginKeys:string[];
  try{loginKeys=await customerRateLimitKeys(req,email);if(await customerLoginBlocked(loginKeys))return NextResponse.json({error:"Majaribio mengi ya kuingia. Subiri dakika 15 kisha ujaribu tena."},{status:429})}
  catch(error){console.error("[customer-auth] Rate limiter unavailable:",error);return NextResponse.json({error:"Uthibitisho wa usalama haupatikani kwa sasa. Jaribu tena baadaye."},{status:503})}
  const {rows}=await db.query("SELECT id,name,email,phone,password_hash FROM customers WHERE email=$1",[email]);
  if(!rows[0]||!(await verify(password,rows[0].password_hash))){
   try{await recordCustomerLoginFailure(loginKeys)}catch(error){console.error("[customer-auth] Failed to record login attempt:",error);return NextResponse.json({error:"Uthibitisho wa usalama haupatikani kwa sasa. Jaribu tena baadaye."},{status:503})}
   return NextResponse.json({error:"Barua pepe au nenosiri si sahihi."},{status:401});
  }
  try{await clearCustomerLoginFailures(loginKeys)}catch(error){console.error("[customer-auth] Failed to clear login attempts:",error)}
  await createCustomerSession(rows[0].id,rows[0].email);const {password_hash,...customer}=rows[0];return NextResponse.json({customer},{headers:{"Cache-Control":"no-store"}});
 }catch(e:any){if(e?.code==="23505")return NextResponse.json({error:"Barua pepe au namba hii tayari imesajiliwa."},{status:409});console.error("[customer-auth] Authentication failed:",e);return NextResponse.json({error:"Imeshindikana kuhifadhi taarifa. Jaribu tena."},{status:500})}
}
export async function DELETE(){
 await clearCustomerSession();
 const response=NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store, max-age=0"}});
 response.cookies.set("lumbwa_ai_session","",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:0});
 return response;
}
