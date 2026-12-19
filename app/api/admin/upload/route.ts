import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { getAdminEmail } from "@/lib/admin-auth";
export const runtime="nodejs";
export async function POST(req:Request){
 if(!(await getAdminEmail()))return NextResponse.json({error:"Haujathibitishwa."},{status:401});
 const form=await req.formData(),file=form.get("file");
 if(!(file instanceof File))return NextResponse.json({error:"Chagua picha kwanza."},{status:400});
 if(!file.type.startsWith("image/")||file.size>5*1024*1024)return NextResponse.json({error:"Picha iwe chini ya 5MB."},{status:400});
 const blob=await put(`master-media/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"-")}`,file,{access:"public",addRandomSuffix:true});
 return NextResponse.json({url:blob.url});
}
