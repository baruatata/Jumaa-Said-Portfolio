"use client";
import {createElement,useEffect,useRef,useState} from "react";
import "./trainings.css";
import SiteHeader from "./SiteHeader";

type Course={id:string;title:string;description:string;content_type:string;body:string;video_url:string;pdf_url:string;pdf_file_name:string;price:string|number;mux_ready?:boolean};
type Access={course_id:string;status:string;admin_note?:string};

function MuxVideo({courseId,title}:{courseId:string;title:string}){
 const host=useRef<HTMLDivElement>(null);
 const [playback,setPlayback]=useState<{playback_id:string;token:string}|null>(null);
 const [error,setError]=useState("");
 const [scriptReady,setScriptReady]=useState(false);
 useEffect(()=>{
  let active=true;
  fetch("/api/trainings/"+courseId+"/playback",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Imeshindikana kufungua video.");return d;}).then(d=>{if(active)setPlayback(d);}).catch(e=>{if(active)setError(e.message||"Imeshindikana kufungua video.");});
  return ()=>{active=false;};
 },[courseId]);
 useEffect(()=>{
  if(!playback)return;
  const existing=document.querySelector('script[data-mux-player="true"]') as HTMLScriptElement|null;
  if((window as any).customElements?.get("mux-player")){setScriptReady(true);return;}
  const script=existing||document.createElement("script");
  if(!existing){script.src="https://cdn.jsdelivr.net/npm/@mux/mux-player@3";script.async=true;script.dataset.muxPlayer="true";document.head.appendChild(script);}
  const ready=()=>setScriptReady(true);
  script.addEventListener("load",ready);
  if((window as any).customElements?.get("mux-player"))ready();
  return ()=>script.removeEventListener("load",ready);
 },[playback]);
 useEffect(()=>{
  if(!playback||!scriptReady||!host.current)return;
  const player=createElement("mux-player" as any,{"playback-id":playback.playback_id,"playback-token":playback.token,"metadata-video-title":title,controls:true,style:{width:"100%",aspectRatio:"16 / 9",display:"block"}});
  host.current.replaceChildren(player);
  return ()=>{host.current?.replaceChildren();};
 },[playback,scriptReady,title]);
 return <div className="training-mux-player">{error?<p className="training-status rejected">{error}</p>:!playback||!scriptReady?<p className="training-loading">Inaandaa video...</p>:null}<div ref={host}/></div>;
}
\nfunction videoEmbed(url:string){try{const u=new URL(url);if(u.hostname==="youtu.be")return "https://www.youtube.com/embed/"+u.pathname.slice(1);if(u.hostname.endsWith("youtube.com")){const id=u.searchParams.get("v");return id?"https://www.youtube.com/embed/"+id:url;}if(u.hostname==="player.vimeo.com")return url;if(u.hostname.endsWith("vimeo.com"))return "https://player.vimeo.com/video/"+u.pathname.split("/").filter(Boolean).pop();return "";}catch{return "";}}
export default function Trainings(){
 const [courses,setCourses]=useState<Course[]>([]);
 const [access,setAccess]=useState<Access[]>([]);
 const [settings,setSettings]=useState<any>({});
 const [selected,setSelected]=useState<Course|null>(null);
 const [form,setForm]=useState({transaction_id:"",payer_name:"",payer_phone:""});
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [logged,setLogged]=useState(false);
 const [loading,setLoading]=useState(true);
 const [loadError,setLoadError]=useState("");
 async function load(){
  setLoading(true);setLoadError("");
  try{
   const r=await fetch("/api/trainings",{cache:"no-store"});
   if(!r.ok)throw new Error("Imeshindikana kupakia mafunzo.");
   const d=await r.json();setCourses(Array.isArray(d.courses)?d.courses:[]);setAccess(Array.isArray(d.access)?d.access:[]);setSettings(d.settings||{});
  }catch(e:any){setLoadError(e.message||"Hitilafu ya mtandao.");}
  finally{setLoading(false);}
 }
 useEffect(()=>{
  load();
  fetch("/api/customer/auth").then(r=>r.json()).then(d=>setLogged(!!d.authenticated)).catch(()=>setLogged(false));
 },[]);
 async function submit(e:any){
  e.preventDefault();if(!selected)return;setBusy(true);setMessage("");
  try{
   const r=await fetch("/api/trainings/enroll",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,course_id:selected.id})});
   const d=await r.json();if(!r.ok)throw Error(d.error||"Imeshindikana kutuma ombi.");
   setMessage(d.message+(d.notification==="sent"?" SMS imetumwa kwa Admin.":d.notification==="failed"?" Tahadhari: SMS haijathibitishwa kutumwa; Admin anaweza kuona ombi kwenye dashboard.":""));
   setAccess(prev=>[...prev.filter(x=>x.course_id!==selected.id),{course_id:selected.id,status:"pending"}]);
   setSelected(null);setForm({transaction_id:"",payer_name:"",payer_phone:""});
  }catch(e:any){setMessage(e.message||"Hitilafu imetokea.");}
  finally{setBusy(false);}
 }
 return <main className="training-page"><SiteHeader/><div className="training-wrap">
  <section className="training-intro"><span className="training-kicker">Jifunze · Jenga · Endelea</span><h1 className="training-title">Mafunzo</h1><p className="training-description">Jifunze kupitia mafunzo ya kawaida, video na vitabu vya PDF. Chagua somo linalokufaa na anza kujifunza.</p></section>
  {message&&<div className="training-message" role="status">{message}</div>}
  {loading?<p className="training-loading">Inapakia mafunzo...</p>:loadError?<div className="training-empty">{loadError} <button className="training-action" onClick={load}>Jaribu tena</button></div>:<section className="training-grid" aria-label="Orodha ya mafunzo">
   {courses.map(c=>{
    const a=access.find(x=>x.course_id===c.id),free=Number(c.price)===0,unlocked=free||a?.status==="approved";
    return <article key={c.id} className="training-card">
     <span className="training-type">{c.content_type==="video"?"MAFUNZO YA VIDEO":c.content_type==="pdf"?"KITABU CHA PDF":"MAFUNZO YA KAWAIDA"}</span>
     <h2>{c.title}</h2><p>{c.description}</p>
     <div className="training-price">{free?"BURE":"TSh "+Number(c.price).toLocaleString("en-US")}</div>
     {unlocked?<div className="training-open-content">{c.content_type==="video"?(c.mux_ready?<MuxVideo courseId={c.id} title={c.title}/>:<iframe className="training-video" src={videoEmbed(c.video_url)} title={c.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/>):c.content_type==="pdf"?<div className="training-pdf-reader"><iframe src={"/api/trainings/"+c.id+"/pdf"} title={c.pdf_file_name||c.title} loading="lazy"/><a href={"/api/trainings/"+c.id+"/pdf"} target="_blank" rel="noreferrer">Fungua PDF kwenye ukurasa mzima</a></div>:<div style={{whiteSpace:"pre-wrap"}}>{c.body}</div>}</div>:a?.status==="pending"?<p className="training-status pending">Malipo yanasubiri uthibitisho wa Admin.</p>:a?.status==="rejected"?<p className="training-status rejected">Ombi limekataliwa. {a.admin_note||""}</p>:<button className="training-action" onClick={()=>{if(!logged){location.href="/?account=login";return;}setSelected(c);}}>Omba kujiunga</button>}
    </article>;
   })}
   {!courses.length&&<div className="training-empty"><strong>Hakuna mafunzo yaliyowekwa kwa sasa.</strong><br/>Mafunzo yataonekana hapa baada ya Admin kuyaongeza na kuyachapisha.</div>}
  </section>}
 </div>
 {selected&&<div className="training-modal" onClick={e=>{if(e.target===e.currentTarget)setSelected(null);}}><form onSubmit={submit} className="training-form">
  <button type="button" className="training-close" aria-label="Funga" onClick={()=>setSelected(null)}>×</button>
  <h2>Ombi la malipo</h2><p>{selected.title} · TSh {Number(selected.price).toLocaleString("en-US")}</p>
  <div className="training-payment-details">{[settings.instructions,settings.payment_details].filter(Boolean).join("\n\n")||"Maelekezo ya malipo bado hayajawekwa. Tafadhali wasiliana na Admin."}</div>
  {(["transaction_id","payer_name","payer_phone"] as const).map(k=><label key={k} className="training-field">{k==="transaction_id"?"Transaction ID":k==="payer_name"?"Jina la aliyelipa":"Namba aliyotumia kulipa"}<input required value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})} /></label>)}
  <button disabled={busy} className="training-submit">{busy?"Inatuma...":"Tuma ombi"}</button>
 </form></div>}
 </main>;
}
