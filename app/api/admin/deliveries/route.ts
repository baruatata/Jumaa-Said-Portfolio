import {NextResponse} from "next/server";
import {createHmac} from "node:crypto";
import {db} from "@/lib/master-db";
import {getAdminEmail} from "@/lib/admin-auth";
export const runtime="nodejs";
export const dynamic="force-dynamic";
function normalizePhone(value:unknown){const digits=String(value??"").replace(/[^0-9]/g,"");if(digits.startsWith("0")&&digits.length===10)return "255"+digits.slice(1);if(digits.startsWith("255")&&digits.length===12)return digits;if(digits.length===9)return "255"+digits;return ""}
async function sendSms(to:string,message:string){
 const apiKey=process.env.EHUB_SMS_API_KEY,secret=process.env.EHUB_SMS_API_SECRET,senderId=process.env.EHUB_SMS_SENDER_ID;
 if(!apiKey||!secret||!senderId||!to)return {status:"not_configured",response:null};
 const path="/api/v1/sms/send",body=JSON.stringify({to,message,sender_id:senderId}),timestamp=String(Math.floor(Date.now()/1000));
 const signature=createHmac("sha256",secret).update([timestamp,"POST",path,body].join("\n")).digest("hex");
 const response=await fetch("https://sms.ehub.co.tz"+path,{method:"POST",headers:{Authorization:"Bearer "+apiKey,"X-Timestamp":timestamp,"X-Signature":signature,"Content-Type":"application/json"},body,cache:"no-store",signal:AbortSignal.timeout(12000)});
 const data=await response.json().catch(()=>({}));
 return {status:response.ok&&data?.success?"sent":"failed",response:data};
}
const allowed=new Set(["application/pdf","image/jpeg","image/png","image/webp","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.ms-excel","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","application/vnd.ms-powerpoint","application/vnd.openxmlformats-officedocument.presentationml.presentation","application/zip","text/plain","text/csv","application/x-zip-compressed"]);
export async function POST(req:Request){
 const actor=await getAdminEmail();if(!actor)return NextResponse.json({error:"Haujathibitishwa."},{status:401});
 try{
  const form=await req.formData(),requestId=String(form.get("requestId")||""),message=String(form.get("message")||"").trim().slice(0,2000),file=form.get("file");
  if(!requestId||!(file instanceof File))return NextResponse.json({error:"Chagua faili la kazi na ombi husika."},{status:400});
  if(!allowed.has(file.type)||file.size===0||file.size>15*1024*1024)return NextResponse.json({error:"Tumia PDF, picha, Word, Excel, PowerPoint, ZIP, TXT au CSV isiyozidi 15MB."},{status:400});
  await db.query("ALTER TABLE customer_service_requests ADD COLUMN IF NOT EXISTS delivery_file_id UUID REFERENCES media_assets(id), ADD COLUMN IF NOT EXISTS delivery_file_name VARCHAR(255), ADD COLUMN IF NOT EXISTS delivery_message TEXT, ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS delivery_sms_status VARCHAR(24), ADD COLUMN IF NOT EXISTS delivery_sms_response JSONB");
  const {rows:requests}=await db.query("SELECT r.id,r.service,c.name,c.phone FROM customer_service_requests r JOIN customers c ON c.id=r.customer_id WHERE r.id=$1 LIMIT 1",[requestId]);
  if(!requests[0])return NextResponse.json({error:"Ombi la mteja halijapatikana."},{status:404});
  const bytes=Buffer.from(await file.arrayBuffer());
  const {rows:media}=await db.query("INSERT INTO media_assets(file_name,mime_type,data_base64,alt_text) VALUES($1,$2,$3,$4) RETURNING id",[file.name.slice(0,255),file.type,bytes.toString("base64"),"Kazi iliyokamilika kwa ombi "+requestId]);
  const mediaId=media[0].id;
  await db.query("UPDATE customer_service_requests SET delivery_file_id=$1,delivery_file_name=$2,delivery_message=$3,status='completed',completed_at=NOW(),updated_at=NOW() WHERE id=$4",[mediaId,file.name.slice(0,255),message||null,requestId]);
  let sms={status:"not_configured",response:null as unknown};
  try{const to=normalizePhone(requests[0].phone);sms=await sendSms(to,"JUMAA SAID - LUMBWA DIGITAL: Habari "+requests[0].name+", kazi yako ya "+requests[0].service+" imekamilika. Ingia kwenye dashboard yako kupakua kazi. Asante.");}
  catch(error){sms={status:"failed",response:{error:error instanceof Error?error.message:"SMS imeshindwa"}};console.error("[admin/deliveries] SMS error",error)}
  await db.query("UPDATE customer_service_requests SET delivery_sms_status=$1,delivery_sms_response=$2 WHERE id=$3",[sms.status,JSON.stringify(sms.response),requestId]);
  await db.query("INSERT INTO admin_audit_log(action,entity_type,entity_id,actor_email) VALUES($1,$2,$3,$4)",["deliver","customer_request",requestId,actor]);
  return NextResponse.json({ok:true,requestId,fileName:file.name,smsStatus:sms.status});
 }catch(error){console.error("[admin/deliveries] Failed:",error);return NextResponse.json({error:"Imeshindikana kuhifadhi au kutuma kazi. Jaribu tena."},{status:500})}
}
