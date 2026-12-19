import {NextResponse} from "next/server";
import {db} from "@/lib/master-db";
export const runtime="nodejs";
export async function GET(){
 const [content,announcements,projects]=await Promise.all([
  db.query("SELECT section,title,body,image_url FROM admin_content WHERE is_published=true"),
  db.query("SELECT id,title,body,image_url,starts_at,ends_at FROM announcements WHERE is_published=true AND (starts_at IS NULL OR starts_at<=now()) AND (ends_at IS NULL OR ends_at>=now()) ORDER BY created_at DESC"),
  db.query("SELECT id,title,description,category,image_url,project_url FROM portfolio_projects WHERE is_published=true ORDER BY sort_order ASC,created_at DESC")
 ]);
 return NextResponse.json({content:Object.fromEntries(content.rows.map(r=>[r.section,r])),announcements:announcements.rows,projects:projects.rows},{headers:{"Cache-Control":"no-store"}});
}