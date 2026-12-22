"use client";
import {useEffect,useMemo,useState} from "react";
import {ArrowLeft,RefreshCw,Users,BriefcaseBusiness,CalendarDays,Search,Phone,Mail,MessageSquareText,CheckCircle2,Clock3,Filter} from "lucide-react";
import s from "./customers.module.css";
type Data={customers:any[];requests:any[];bookings:any[]};
type View="bookings"|"requests"|"customers";
const date=(value:string)=>value?new Date(value).toLocaleString("sw-TZ",{dateStyle:"medium",timeStyle:"short"}):"—";
export default function AdminCustomers(){
 const [data,setData]=useState<Data>({customers:[],requests:[],bookings:[]}),[error,setError]=useState(""),[busy,setBusy]=useState(false),[view,setView]=useState<View>("bookings"),[query,setQuery]=useState("");
 async function load(){setBusy(true);setError("");try{const r=await fetch("/api/admin/customers",{cache:"no-store"});const d=await r.json();if(!r.ok)throw Error(d.error||"Imeshindikana kupata taarifa.");setData({customers:d.customers||[],requests:d.requests||[],bookings:d.bookings||[]})}catch(e:any){setError(e.message||"Hitilafu imetokea.")}finally{setBusy(false)}}
 useEffect(()=>{load()},[]);
 async function update(id:string,status:string){setError("");try{const r=await fetch("/api/admin/customers",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});const d=await r.json();if(!r.ok)throw Error(d.error||"Imeshindikana kusasisha hali.");await load()}catch(e:any){setError(e.message)}}
 async function deliver(e:React.FormEvent<HTMLFormElement>,id:string){e.preventDefault();const form=e.currentTarget;const fd=new FormData(form);fd.set("requestId",id);setError("");setBusy(true);try{const r=await fetch("/api/admin/deliveries",{method:"POST",body:fd});const d=await r.json();if(!r.ok)throw Error(d.error||"Imeshindikana kutuma kazi.");form.reset();await load()}catch(e:any){setError(e.message||"Imeshindikana kutuma kazi.")}finally{setBusy(false)}}
 const bookings=useMemo(()=>data.bookings.filter(x=>[x.name,x.email,x.phone,x.service,x.message].join(" ").toLowerCase().includes(query.toLowerCase())),[data.bookings,query]);
 const requests=useMemo(()=>data.requests.filter(x=>[x.name,x.email,x.service,x.details].join(" ").toLowerCase().includes(query.toLowerCase())),[data.requests,query]);
 const customers=useMemo(()=>data.customers.filter(x=>[x.name,x.email,x.phone].join(" ").toLowerCase().includes(query.toLowerCase())),[data.customers,query]);
 const pending=data.requests.filter(x=>x.status==="pending").length;
 return <main className={s.shell}>
  <header className={s.topbar}><a className={s.brand} href="/">JUMAA<span>SAID.</span></a><div className={s.topActions}><span>ADMIN WORKSPACE</span><a href="/admin"><ArrowLeft size={16}/> Dashboard kuu</a><button onClick={load} disabled={busy}><RefreshCw size={16}/> {busy?"Inapakia":"Sasisha"}</button></div></header>
  <div className={s.wrap}>
   <div className={s.heading}><div><small>USIMAMIZI WA WATEJA</small><h1>Wateja na maombi</h1><p>Fuatilia maombi ya mazungumzo, huduma na akaunti za wateja sehemu moja.</p></div><div className={s.live}><i/> Data ya mfumo</div></div>
   {error&&<div className={s.error}>{error}</div>}
   <section className={s.stats}>
    <article><span className={s.statIcon}><Users/></span><div><small>WATEJA</small><b>{data.customers.length}</b><span>Akaunti zilizosajiliwa</span></div></article>
    <article><span className={s.statIcon}><CalendarDays/></span><div><small>BOOK A CALL</small><b>{data.bookings.length}</b><span>Maombi ya mazungumzo</span></div></article>
    <article><span className={s.statIcon}><BriefcaseBusiness/></span><div><small>MAOMBI YA HUDUMA</small><b>{data.requests.length}</b><span>Maombi yote ya huduma</span></div></article>
    <article><span className={s.statIcon}><Clock3/></span><div><small>YANAYOSUBIRI</small><b>{pending}</b><span>Yanahitaji kufuatiliwa</span></div></article>
   </section>
   <section className={s.workspace}>
    <div className={s.toolbar}><div className={s.tabs}>
     <button className={view==="bookings"?s.selected:""} onClick={()=>setView("bookings")}>Book a Call <span>{data.bookings.length}</span></button>
     <button className={view==="requests"?s.selected:""} onClick={()=>setView("requests")}>Maombi ya huduma <span>{data.requests.length}</span></button>
     <button className={view==="customers"?s.selected:""} onClick={()=>setView("customers")}>Wateja <span>{data.customers.length}</span></button>
    </div><label className={s.search}><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tafuta jina, simu, email..."/></label></div>
    {view==="bookings"&&<><div className={s.sectionHead}><div><h2>Maombi ya Book a Call</h2><p>Maombi yaliyotumwa kupitia fomu ya website.</p></div><span>{bookings.length} maombi</span></div>{busy?<div className={s.empty}>Inapakia taarifa...</div>:bookings.length===0?<div className={s.empty}><CalendarDays/><b>Hakuna maombi yaliyopatikana</b><span>Maombi mapya ya Book a Call yataonekana hapa.</span></div>:<div className={s.cards}>{bookings.map(x=><article className={s.booking} key={x.id}><div className={s.bookingTop}><div><small>OMBI #{x.id}</small><h3>{x.name||"Jina halijawekwa"}</h3></div><span className={s.date}>{date(x.created_at)}</span></div><div className={s.contact}><span><Mail size={15}/>{x.email}</span><span><Phone size={15}/>{x.phone}</span></div><div className={s.service}><small>HUDUMA INAYOHITAJIKA</small><b>{x.service}</b></div><div className={s.message}><MessageSquareText size={16}/><p>{x.message}</p></div><div className={s.bookingBottom}><span className={x.sms_status==="sent"?s.smsSent:x.sms_status==="failed"?s.smsFailed:s.smsPending}><i/>{x.sms_status==="sent"?"SMS imetumwa":x.sms_status==="failed"?"SMS imeshindwa":x.sms_status==="not_configured"?"SMS haijaunganishwa":"SMS inasubiri"}</span><span className={s.received}><CheckCircle2 size={15}/> Limepokelewa</span></div></article>)}</div>}</>}
    {view==="requests"&&<><div className={s.sectionHead}><div><h2>Maombi ya huduma</h2><p>Badilisha hatua ya kila ombi kulingana na maendeleo yake.</p></div><span>{requests.length} maombi</span></div>{requests.length===0?<div className={s.empty}>Hakuna maombi yaliyopatikana.</div>:<div className={s.list}>{requests.map(x=><article key={x.id}><div className={s.listMain}><small>{date(x.created_at)}</small><h3>{x.name} <span>· {x.service}</span></h3><p>{x.details}</p><small>{x.email}{x.phone?" · "+x.phone:""}</small>{x.delivery_file_name&&<p><b>Kazi iliyotumwa:</b> {x.delivery_file_name}</p>}</div><div style={{display:"grid",gap:10,minWidth:240}}><label className={s.statusSelect}>Hali ya ombi<select value={x.status} onChange={e=>update(x.id,e.target.value)}><option value="pending">Inasubiri</option><option value="reviewing">Inapitiwa</option><option value="approved">Imekubaliwa</option><option value="completed">Imekamilika</option><option value="declined">Haijakubaliwa</option></select></label><form onSubmit={e=>deliver(e,x.id)} style={{display:"grid",gap:8,padding:12,border:"1px solid var(--line,#ddd)",borderRadius:12}}><b>Tuma kazi iliyokamilika</b><input name="file" type="file" required accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.txt,.csv"/><textarea name="message" rows={2} placeholder="Ujumbe mfupi kwa mteja (si lazima)"/><button type="submit" disabled={busy}>Tuma kazi kwa mteja</button></form></div></article>)}</div>}</>}
    {view==="customers"&&<><div className={s.sectionHead}><div><h2>Akaunti za wateja</h2><p>Orodha ya watumiaji waliojisajili kwenye website.</p></div><span>{customers.length} wateja</span></div>{customers.length===0?<div className={s.empty}>Hakuna akaunti zilizopatikana.</div>:<div className={s.list}>{customers.map(x=><article key={x.id}><div className={s.avatar}>{(x.name||"W").slice(0,1).toUpperCase()}</div><div className={s.listMain}><h3>{x.name||"Jina halipo"}</h3><p>{x.email} {x.phone&&" · "+x.phone}</p><small>Alijiunga: {date(x.created_at)}</small></div><span className={s.customerStatus}>Mteja</span></article>)}</div>}</>}
   </section>
   <footer className={s.footer}>JUMAA SAID · LUMBWA DIGITAL <span>Customer Management</span></footer>
  </div>
 </main>
}