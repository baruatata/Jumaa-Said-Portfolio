import nodemailer from "nodemailer";
export async function sendDeliveryEmail(i:{to:string;customerName:string;service:string;fileName:string;link:string;message?:string}):Promise<"sent"|"not_configured"|"failed">{
 const user=process.env.GMAIL_USER?.trim(),pass=process.env.GMAIL_APP_PASSWORD?.replace(/\s/g,"");
 if(!user||!pass)return "not_configured";if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.to.trim()))return "failed";
 const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
 const t=nodemailer.createTransport({service:"gmail",auth:{user,pass},connectionTimeout:12000,greetingTimeout:12000,socketTimeout:30000});
 try{await t.sendMail({from:{name:"Lumbwa Digital",address:user},to:i.to.trim(),subject:"Kazi yako imekamilika – Lumbwa Digital",text:"Habari "+i.customerName+",\n\nKazi yako ya "+i.service+" imekamilika.\nFungua au pakua hapa: "+i.link+(i.message?"\n\nUjumbe: "+i.message:""),html:'<h2>Lumbwa Digital</h2><p>Habari '+esc(i.customerName)+', kazi yako ya <b>'+esc(i.service)+'</b> imekamilika.</p><p>'+esc(i.message||"")+'</p><p><a href="'+esc(i.link)+'">Fungua / Pakua kazi yako</a></p>'});return "sent"}catch(e){console.error("[gmail] Delivery email failed",e);return "failed"}finally{t.close()}
}