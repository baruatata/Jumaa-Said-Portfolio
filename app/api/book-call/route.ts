import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { db } from "@/lib/master-db";
import { dispatchActivepiecesEvent } from "@/lib/activepieces";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizePhone(value: unknown) {
  const digits = String(value ?? "").replace(/[^0-9]/g, "");
  if (digits.startsWith("0") && digits.length === 10) return "255" + digits.slice(1);
  if (digits.startsWith("255") && digits.length === 12) return digits;
  if (digits.length === 9) return "255" + digits;
  return "";
}

async function sendEhubSms(toValue: unknown, message: string) {
  const apiKey = process.env.EHUB_SMS_API_KEY;
  const secret = process.env.EHUB_SMS_API_SECRET;
  const senderId = process.env.EHUB_SMS_SENDER_ID;
  const to = normalizePhone(toValue);
  if (!apiKey || !secret || !senderId || !to) return { status: "not_configured", response: null };
  const path = "/api/v1/sms/send";
  const body = JSON.stringify({ to, message, sender_id: senderId });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const payload = [timestamp, "POST", path, body].join("\n");
  const signature = createHmac("sha256", secret).update(payload).digest("hex");
  const response = await fetch("https://sms.ehub.co.tz" + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "X-Timestamp": timestamp, "X-Signature": signature, "Content-Type": "application/json" },
    body, cache: "no-store", signal: AbortSignal.timeout(12000),
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.ok && data?.success ? "sent" : "failed", response: data };
}

async function enforceBookCallRateLimit(req:Request,phone:string,email:string){
  const secret=process.env.ADMIN_SESSION_SECRET;
  if(!secret)throw new Error("Rate-limit secret is not configured.");
  const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||req.headers.get("x-real-ip")||"unknown";
  const digest=(value:string)=>createHmac("sha256",secret).update(value).digest("hex");
  const keys=[digest("book-call-ip:"+ip),digest("book-call-phone:"+phone),digest("book-call-email:"+email.toLowerCase())];
  await db.query("CREATE TABLE IF NOT EXISTS public_request_rate_limits(fingerprint CHAR(64) PRIMARY KEY,attempts INTEGER NOT NULL DEFAULT 0,window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  const result=await db.query(`INSERT INTO public_request_rate_limits(fingerprint,attempts,window_started_at)
    SELECT value,1,NOW() FROM unnest($1::char(64)[]) AS value
    ON CONFLICT(fingerprint) DO UPDATE SET
      attempts=CASE WHEN public_request_rate_limits.window_started_at<NOW()-INTERVAL '15 minutes' THEN 1 ELSE public_request_rate_limits.attempts+1 END,
      window_started_at=CASE WHEN public_request_rate_limits.window_started_at<NOW()-INTERVAL '15 minutes' THEN NOW() ELSE public_request_rate_limits.window_started_at END
    RETURNING attempts`,[keys]);
  return result.rows.some((row:any)=>Number(row.attempts)>5);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body?.name ?? "").trim().slice(0, 120);
    const email = String(body?.email ?? "").trim().slice(0, 254);
    const phone = String(body?.phone ?? "").trim().slice(0, 40);
    const service = String(body?.service ?? "").trim().slice(0, 120);
    const message = String(body?.message ?? "").trim().slice(0, 3000);
    if (!name || !email || !phone || !service || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Jaza taarifa zote kwa usahihi." }, { status: 400 });
    }
    let limited=false;
    try{limited=await enforceBookCallRateLimit(req,normalizePhone(phone)||phone,email)}
    catch(error){console.error("[book-call] Rate limiter unavailable:",error);return NextResponse.json({error:"Uthibitisho wa usalama haupatikani kwa sasa. Jaribu tena baadaye."},{status:503})}
    if(limited)return NextResponse.json({error:"Maombi mengi yametumwa. Subiri dakika 15 kisha ujaribu tena."},{status:429});
    // Package selections are service requests, not Book a Call.
    const isPackage = /^(Starter|Growth|Scale AI)\s*\(TZS\s*[\d,]+\)$/i.test(service);
    if (isPackage) {
      await db.query("ALTER TABLE customer_service_requests ALTER COLUMN customer_id DROP NOT NULL, ADD COLUMN IF NOT EXISTS guest_name VARCHAR(120), ADD COLUMN IF NOT EXISTS guest_email VARCHAR(254), ADD COLUMN IF NOT EXISTS guest_phone VARCHAR(40), ADD COLUMN IF NOT EXISTS request_admin_sms_status VARCHAR(24), ADD COLUMN IF NOT EXISTS request_admin_sms_response JSONB, ADD COLUMN IF NOT EXISTS request_customer_sms_status VARCHAR(24), ADD COLUMN IF NOT EXISTS request_customer_sms_response JSONB");
      const savedPackage = await db.query("INSERT INTO customer_service_requests (customer_id,service,details,budget,guest_name,guest_email,guest_phone) VALUES (NULL,$1,$2,NULL,$3,$4,$5) RETURNING id,created_at", [service,message,name,email,phone]);
      const adminMessage = "LUMBWA DIGITAL: Ombi jipya la kifurushi/huduma. Mteja: " + name + " | Simu: " + phone + " | Email: " + email + " | Kifurushi: " + service + " | Maelezo: " + message.slice(0,180);
      const customerMessage = "LUMBWA DIGITAL: Habari " + name + ", tumepokea ombi lako la kifurushi " + service + ". Timu yetu itawasiliana nawe hivi karibuni. Asante."; 
      let adminSms = { status: "not_configured", response: null as unknown };
      let customerSms = { status: "not_configured", response: null as unknown };
      try { adminSms = await sendEhubSms(process.env.BOOKING_NOTIFICATION_PHONE, adminMessage); } catch (error) { adminSms = { status: "failed", response: { error: error instanceof Error ? error.message : "SMS request failed" } }; }
      try { customerSms = await sendEhubSms(phone, customerMessage); } catch (error) { customerSms = { status: "failed", response: { error: error instanceof Error ? error.message : "SMS request failed" } }; }
      await db.query("UPDATE customer_service_requests SET request_admin_sms_status=$1,request_admin_sms_response=$2,request_customer_sms_status=$3,request_customer_sms_response=$4 WHERE id=$5", [adminSms.status,JSON.stringify(adminSms.response),customerSms.status,JSON.stringify(customerSms.response),savedPackage.rows[0].id]);
      return NextResponse.json({ ok:true,id:savedPackage.rows[0].id,requestType:"service",smsStatus:adminSms.status,customerSmsStatus:customerSms.status }, { status:201,headers:{"Cache-Control":"no-store"} });
    }
    await db.query(`
      CREATE TABLE IF NOT EXISTS book_call_requests (
        id BIGSERIAL PRIMARY KEY, name VARCHAR(120) NOT NULL, email VARCHAR(254) NOT NULL,
        phone VARCHAR(40) NOT NULL, service VARCHAR(120) NOT NULL, message TEXT NOT NULL,
        status VARCHAR(24) NOT NULL DEFAULT 'pending', sms_status VARCHAR(24) NOT NULL DEFAULT 'pending',
        sms_response JSONB, customer_sms_status VARCHAR(24) NOT NULL DEFAULT 'pending',
        customer_sms_response JSONB, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await db.query("ALTER TABLE book_call_requests ADD COLUMN IF NOT EXISTS customer_sms_status VARCHAR(24) NOT NULL DEFAULT 'pending', ADD COLUMN IF NOT EXISTS customer_sms_response JSONB");
    const saved = await db.query(
      `INSERT INTO book_call_requests (name,email,phone,service,message) VALUES ($1,$2,$3,$4,$5) RETURNING id,created_at`,
      [name, email, phone, service, message]
    );
    const id = saved.rows[0].id;
    const automationPromise = dispatchActivepiecesEvent("book_call.created", { requestId: String(id), service });
    let smsStatus = "not_configured", customerSmsStatus = "not_configured";
    let smsResponse: unknown = null, customerSmsResponse: unknown = null;
    try {
      const sms = await sendEhubSms(process.env.BOOKING_NOTIFICATION_PHONE,
        "BOOK A CALL: " + name + " | " + phone + " | " + service + ". Email: " + email + ". Ujumbe: " + message.slice(0, 250));
      smsStatus = sms.status; smsResponse = sms.response;
    } catch (error) {
      console.error("[book-call] Admin eHub SMS error:", error);
      smsStatus = "failed"; smsResponse = { error: error instanceof Error ? error.message : "SMS request failed" };
    }
    try {
      const isPackage = /^(Starter|Growth|Scale AI)\s*\(TZS\s*[\d,]+\)$/i.test(service);
      const confirmation = isPackage
        ? `tumepokea ombi lako la kifurushi ${service}`
        : `tumepokea ombi lako la huduma ya ${service}`;
      const sms = await sendEhubSms(phone,
        `LUMBWA DIGITAL: Habari ${name}, ${confirmation}. Tutawasiliana nawe hivi karibuni. Asante.`);
      customerSmsStatus = sms.status; customerSmsResponse = sms.response;
    } catch (error) {
      console.error("[book-call] Customer eHub SMS error:", error);
      customerSmsStatus = "failed"; customerSmsResponse = { error: error instanceof Error ? error.message : "SMS request failed" };
    }
    await db.query(
      "UPDATE book_call_requests SET sms_status=$1,sms_response=$2,customer_sms_status=$3,customer_sms_response=$4,updated_at=NOW() WHERE id=$5",
      [smsStatus, JSON.stringify(smsResponse), customerSmsStatus, JSON.stringify(customerSmsResponse), id]
    );
    await automationPromise;
    return NextResponse.json({ ok: true, id, smsStatus, customerSmsStatus }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[book-call] Failed to save request:", error);
    return NextResponse.json({ error: "Imeshindikana kuhifadhi ombi. Tafadhali jaribu tena." }, { status: 500 });
  }
}
