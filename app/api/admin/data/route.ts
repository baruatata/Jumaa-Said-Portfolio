import { NextResponse } from "next/server";
import { db } from "@/lib/master-db";
import { getAdminEmail } from "@/lib/admin-auth";
export const runtime="nodejs";
const tables:Record<string,string>={content:"admin_content",announcements:"announcements",projects:"portfolio_projects"};
const fields:Record<string,string[]>={content:["section","title","body","image_url","is_published"],announcements:["title","body","image_url","starts_at","ends_at","is_published"],projects:["title","description","category","image_url","project_url","is_published","sort_order"]};
export async function GET(req:Request){
 const actor=await getAdminEmail(); if(!actor)return NextResponse.json({error:"Haujathibitishwa."},{status:401});
 const key=new URL(req.url).searchParams.get("type")||"content",table=tables[key]; if(!table)return NextResponse.json({error:"Aina haijulikani."},{status:400});
 const {rows}=await db.query(`SELECT * FROM ${table} ORDER BY created_at DESC NULLS LAST`);
 return NextResponse.json({items:rows});
}
export async function POST(req:Request){
 const actor=await getAdminEmail(); if(!actor)return NextResponse.json({error:"Haujathibitishwa."},{status:401});
 const {type,data}=await req.json(),table=tables[type],allowed=fields[type]; if(!table||!allowed)return NextResponse.json({error:"Aina haijulikani."},{status:400});
 const values=allowed.filter(k=>data?.[k]!==undefined); if(!values.length)return NextResponse.json({error:"Hakuna taarifa."},{status:400});
 const params=values.map(k=>data[k]), cols=values.map((k:string)=>`"${k}"`).join(","), marks=values.map((_:string,i:number)=>`$${i+1}`).join(",");
 const {rows}=await db.query(`INSERT INTO ${table} (${cols}) VALUES (${marks}) RETURNING *`,params);
 await db.query("INSERT INTO admin_audit_log(action,entity_type,entity_id,actor_email) VALUES($1,$2,$3,$4)",["create",type,rows[0].id,actor]);
 return NextResponse.json({item:rows[0]});
}
export async function PATCH(req:Request){
 const actor=await getAdminEmail(); if(!actor)return NextResponse.json({error:"Haujathibitishwa."},{status:401});
 const {type,id,data}=await req.json(),table=tables[type],allowed=fields[type]; if(!table||!allowed||!id)return NextResponse.json({error:"Ombi si sahihi."},{status:400});
 const values=allowed.filter(k=>data?.[k]!==undefined); if(!values.length)return NextResponse.json({error:"Hakuna mabadiliko."},{status:400});
 const params=values.map(k=>data[k]); params.push(id);
 const sets=values.map((k:string,i:number)=>`"${k}"=$${i+1}`).join(",");
 const {rows}=await db.query(`UPDATE ${table} SET ${sets},updated_at=now() WHERE id=$${params.length} RETURNING *`,params);
 if(!rows[0])return NextResponse.json({error:"Taarifa haipo."},{status:404});
 await db.query("INSERT INTO admin_audit_log(action,entity_type,entity_id,actor_email) VALUES($1,$2,$3,$4)",["update",type,id,actor]);
 return NextResponse.json({item:rows[0]});
}
export async function DELETE(req:Request){
 const actor=await getAdminEmail(); if(!actor)return NextResponse.json({error:"Haujathibitishwa."},{status:401});
 const {type,id}=await req.json(),table=tables[type]; if(!table||!id)return NextResponse.json({error:"Ombi si sahihi."},{status:400});
 await db.query(`DELETE FROM ${table} WHERE id=$1`,[id]);
 await db.query("INSERT INTO admin_audit_log(action,entity_type,entity_id,actor_email) VALUES($1,$2,$3,$4)",["delete",type,id,actor]);
 return NextResponse.json({ok:true});
}
