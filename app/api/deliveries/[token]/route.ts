import {NextResponse} from "next/server";
import {createHash} from "node:crypto";
import {db} from "@/lib/master-db";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(_r:Request,c:{params:Promise<{token:string}>}){
 const {token}=await c.params;
 if(!/^[A-Za-z0-9_-]{40,50}$/.test(token))return new NextResponse("Kiungo si sahihi au muda wake umeisha.",{status:404});
 try{
  const hash=createHash("sha256").update(token).digest("hex");
  let result=await db.query("SELECT m.file_name,m.mime_type,m.data_base64 FROM customer_delivery_links l JOIN customer_service_requests r ON r.id=l.request_id JOIN media_assets m ON m.id=r.delivery_file_id WHERE l.token_hash=$1 AND l.revoked_at IS NULL AND l.expires_at>NOW() LIMIT 1",[hash]);
  if(!result.rows[0])result=await db.query("SELECT m.file_name,m.mime_type,m.data_base64 FROM book_call_delivery_links l JOIN book_call_requests b ON b.id=l.booking_id JOIN media_assets m ON m.id=b.delivery_file_id WHERE l.token_hash=$1 AND l.revoked_at IS NULL AND l.expires_at>NOW() LIMIT 1",[hash]);
  if(!result.rows[0])return new NextResponse("Kiungo si sahihi au muda wake umeisha.",{status:404});
  const name=String(result.rows[0].file_name||"kazi").replace(/[\r\n"]/g,"_");
  return new NextResponse(Buffer.from(result.rows[0].data_base64,"base64"),{headers:{"Content-Type":result.rows[0].mime_type||"application/octet-stream","Content-Disposition":"attachment; filename*=UTF-8''"+encodeURIComponent(name),"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
 }catch(e){console.error("[public-delivery]",e);return new NextResponse("Imeshindikana kufungua kazi.",{status:500})}
}