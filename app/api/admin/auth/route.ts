import { NextResponse } from "next/server";
import { clearAdminSession, createAdminSession, verifyCredentials, getAdminEmail, credentialsReady } from "@/lib/admin-auth";
export const runtime="nodejs";
export async function GET(){ return NextResponse.json({authenticated:!!(await getAdminEmail()),configured:credentialsReady()}); }
export async function POST(req:Request){
 const {email,password}=await req.json();
 if(!credentialsReady()) return NextResponse.json({error:"Admin credentials hazijawekwa kwenye Vercel Environment Variables."},{status:503});
 if(!verifyCredentials(String(email||""),String(password||""))) return NextResponse.json({error:"Barua pepe au nenosiri si sahihi."},{status:401});
 await createAdminSession(); return NextResponse.json({ok:true});
}
export async function DELETE(){ await clearAdminSession(); return NextResponse.json({ok:true}); }
