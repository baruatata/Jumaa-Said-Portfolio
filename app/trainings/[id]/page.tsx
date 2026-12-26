"use client";
import {createElement,useEffect,useMemo,useRef,useState} from "react";
import {useParams} from "next/navigation";
import "../trainings.css";
import SiteHeader from "../SiteHeader";

type Course={id:string;title:string;description:string;content_type:string;body:string;video_url:string;pdf_file_name:string;price:string|number;mux_ready?:boolean};
type Access={course_id:string;status:string;admin_note?:string};

function MuxLesson({courseId,title}:{courseId:string;title:string}){
 const host=useRef<HTMLDivElement>(null);
 const [playback,setPlayback]=useState<{playback_id:string;token:string}|null>(null);
 const [error,setError]=useState("");
 const [ready,setReady]=useState(false);
 useEffect(()=>{let active=true;fetch("/api/trainings/"+courseId+"/playback",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Imeshindikana kufungua video.");return d;}).then(d=>{if(active)setPlayback(d);}).catch(e=>{if(active)setError(e.message||"Hitilafu ya video.");});return()=>{active=false;};},[courseId]);
 useEffect(()=>{if(!playback)return;const existing=document.querySelector('script[data-mux-player="true"]') as HTMLScriptElement|null;if((window as any).customElements?.get("mux-player")){setReady(true);return;}const script=existing||document.createElement("script");if(!existing){script.src="https://cdn.jsdelivr.net/npm/@mux/mux-player@3";script.async=true;script.dataset.muxPlayer="true";document.head.appendChild(script);}const done=()=>setReady(true);script.addEventListener("load",done);return()=>script.removeEventListener("load",done);},[playback]);
 useEffect(()=>{if(!playback||!ready||!host.current)return;const player=createElement("mux-player" as any,{"playback-id":playback.playback_id,"playback-token":playback.token,"metadata-video-title":title,controls:true,style:{width:"100%",aspectRatio:"16 / 9",display:"block"}});host.current.replaceChildren(player);return()=>{host.current?.replaceChildren();};},[playback,ready,title]);
 return <div className="lesson-player">{error?<p className="training-status rejected">{error}</p>:!playback||!ready?<p className="training-loading">Inaandaa video...</p>:null}<div ref={host}/></div>;
}
function embed(url:string){try{const u=new URL(url);if(u.hostname==="youtu.be")return "https://www.youtube.com/embed/"+u.pathname.slice(1);if(u.hostname.endsWith("youtube.com")){const id=u.searchParams.get("v");return id?"https://www.youtube.com/embed/"+id:url;}if(u.hostname==="player.vimeo.com")return url;if(u.hostname.endsWith("vimeo.com"))return "https://player.vimeo.com/video/"+u.pathname.split("/").filter(Boolean).pop();return "";}catch{return "";}}
export default function TrainingLesson(){
 const params=useParams();const id=String(params.id||"");
 const [courses,setCourses]=useState<Course[]>([]);const [access,setAccess]=useState<Access[]>([]);
 const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [menuOpen,setMenuOpen]=useState(false);
 useEffect(()=>{fetch("/api/trainings",{cache:"no-store"}).then(async r=>{if(!r.ok)throw new Error("Imeshindikana kupakia somo.");return r.json();}).then(d=>{setCourses(Array.isArray(d.courses)?d.courses:[]);setAccess(Array.isArray(d.access)?d.access:[]);}).catch(e=>setError(e.message||"Hitilafu ya mtandao.")).finally(()=>setLoading(false));},[]);
 const index=courses.findIndex(c=>c.id===id);const course=index>=0?courses[index]:null;const enrollment=access.find(a=>a.course_id===id);const unlocked=!!course&&(Number(course.price)===0||enrollment?.status==="approved");
 const previous= index>0?courses[index-1]:null;const next=index>=0&&index<courses.length-1?courses[index+1]:null;
 return <main className="training-page lesson-page"><SiteHeader/><div className="training-wrap">
  <div className="lesson-topline"><a href="/trainings" className="lesson-back">← Rudi kwenye Mafunzo</a><span className="training-kicker">LUMBWA DIGITAL ACADEMY</span></div>
  {loading?<p className="training-loading">Inapakia somo...</p>:error?<div className="training-empty">{error}</div>:!course?<div className="training-empty">Somo hili halijapatikana. <a href="/trainings">Rudi kwenye mafunzo</a></div>:<div className="lesson-layout">
   <section className="lesson-main">
    <div className="lesson-heading"><span className="training-type">{course.content_type==="video"?"MAFUNZO YA VIDEO":course.content_type==="pdf"?"KITABU CHA PDF":"MAFUNZO YA KAWAIDA"}</span><h1 className="lesson-title">{course.title}</h1><p>{course.description}</p></div>
    {!unlocked?<div className="lesson-locked"><h2>{enrollment?.status==="pending"?"Ombi lako linasubiri uthibitisho":"Mafunzo haya yanahitaji malipo"}</h2>{enrollment?.status==="rejected"?<p>Ombi limekataliwa. {enrollment.admin_note||""}</p>:enrollment?.status==="pending"?<p>Admin akithibitisha malipo, somo litafunguliwa hapa.</p>:<><p>Rudi kwenye orodha ya mafunzo ili kutuma ombi la kujiunga na kukamilisha malipo.</p><a className="training-action" href="/trainings">Rudi kuomba kujiunga</a></>}</div>:<article className="lesson-content">
     {course.content_type==="video"?(course.mux_ready?<MuxLesson courseId={course.id} title={course.title}/>:<iframe className="training-video" src={embed(course.video_url)} title={course.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/>):course.content_type==="pdf"?<div className="training-pdf-reader"><iframe src={"/api/trainings/"+course.id+"/pdf"} title={course.pdf_file_name||course.title} loading="lazy"/><a href={"/api/trainings/"+course.id+"/pdf"} target="_blank" rel="noreferrer">Fungua PDF kwenye ukurasa mzima</a></div>:<div className="lesson-text">{course.body}</div>}
    </article>}
    <nav className="lesson-pagination" aria-label="Urambazaji wa masomo">{previous?<a href={"/trainings/"+previous.id}>← Somo lililopita</a>:<span/>}{next?<a href={"/trainings/"+next.id}>Somo linalofuata →</a>:<span/>}</nav>
   </section>
   <aside className={"lesson-sidebar"+(menuOpen?" is-open":"")}><button className="lesson-menu-toggle" onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?"Ficha orodha ya masomo":"Orodha ya masomo"} <span>{menuOpen?"−":"+"}</span></button><div className="lesson-list"><h2>MAFUNZO YOTE</h2>{courses.map((c,i)=>{const a=access.find(x=>x.course_id===c.id);const allowed=Number(c.price)===0||a?.status==="approved";return <a key={c.id} className={"lesson-list-item"+(c.id===id?" active":"")} href={"/trainings/"+c.id}><span className="lesson-number">{String(i+1).padStart(2,"0")}</span><span className="lesson-list-copy"><strong>{c.title}</strong><small>{c.content_type==="video"?"Video":c.content_type==="pdf"?"PDF":"Somo la kawaida"}</small></span><span className="lesson-lock">{allowed?"›":"🔒"}</span></a>;})}</div></aside>
  </div>}
 </div></main>;
}
