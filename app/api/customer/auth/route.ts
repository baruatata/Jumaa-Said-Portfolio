import {NextResponse} from "next/server";
import {randomBytes,scrypt as scryptCallback,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {db} from "@/lib/master-db";
import {createCustomerSession,clearCustomerSession,getCustomer} from "@/lib/customer-auth";
export const runtime="nodejs";
const scrypt=promisify(scryptCallback);
async function hash(password:string){const salt=randomBytes(16).toString("hex");const key=await scrypt(password,salt,64) as Buffer;return salt+":"+key.toString("hex")}
async function verify(password:string,stored:string){const [salt,key]=stored.split(":");if(!salt||!key)return false;const actual=await scrypt(password,salt,64) as Buffer,expected=Buffer.from(key,"hex");return actual.length===expected.length&&timingSafeEqual(actual,expected)}
export async function GET(){const customer=await getCustomer();if(customer)await createCustomerSession(customer.id,customer.email);return NextResponse.json({authenticated:!!customer,customer})}
export async function POST(req:Request){
 try{
  const body=await req.json(),action=String(body.action||"login"),email=String(body.email||"").trim().toLowerCase(),password=String(body.password||"");
  if(!email||!/^\S+@\S+\.\S+$/.test(email)||password.length<8)return NextResponse.json({error:"Weka barua pepe sahihi na nenosiri lenye angalau herufi 8."},{status:400});
  if(action==="register"){
   const name=String(body.name||"").trim(),phone=String(body.phone||"").trim();if(name.length<2)return NextResponse.json({error:"Weka jina lako kamili."},{status:400});
   const password_hash=await hash(password);
   const {rows}=await db.query("INSERT INTO customers(name,email,phone,password_hash) VALUES($1,$2,$3,$4) RETURNING id,name,email,phone,created_at",[name,email,phone,password_hash]);
   await createCustomerSession(rows[0].id,rows[0].email);return NextResponse.json({customer:rows[0]},{status:201});
  }
  const {rows}=await db.query("SELECT id,name,email,phone,password_hash FROM customers WHERE email=$1",[email]);
  if(!rows[0]||!(await verify(password,rows[0].password_hash)))return NextResponse.json({error:"Barua pepe au nenosiri si sahihi."},{status:401});
  await createCustomerSession(rows[0].id,rows[0].email);const {password_hash,...customer}=rows[0];return NextResponse.json({customer});
 }catch(e:any){if(e?.code==="23505")return NextResponse.json({error:"Barua pepe hii tayari imesajiliwa. Ingia badala yake."},{status:409});return NextResponse.json({error:"Imeshindikana kuhifadhi taarifa. Jaribu tena."},{status:500})}
}
export async function DELETE(){await clearCustomerSession();return NextResponse.json({ok:true})}
