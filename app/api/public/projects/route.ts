import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
export const runtime="nodejs";
export async function GET(){
 try{const {rows}=await db.query("SELECT id,title,description,category,image_url,project_url,is_published,sort_order FROM portfolio_projects WHERE is_published=true ORDER BY sort_order ASC,created_at DESC");return NextResponse.json({items:rows});}
 catch{return NextResponse.json({items:[]},{status:200});}
}