"use client";
import {Suspense,useState,type FormEvent} from "react";
import {useSearchParams} from "next/navigation";

function ResetPasswordForm(){
 const params=useSearchParams(),token=params.get("token")||"";
 const [password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[message,setMessage]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
 async function submit(e:FormEvent){e.preventDefault();setError("");setMessage("");if(password!==confirm){setError("Nenosiri halifanani.");return}setBusy(true);try{const r=await fetch("/api/customer/password-reset",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"reset",token,password})});const d=await r.json();if(!r.ok)throw new Error(d.error);setMessage(d.message);setDone(true)}catch(e:any){setError(e.message)}finally{setBusy(false)}}
 return <main className="customer-shell"><header className="customer-header"><a className="brand" href="/">LUMBWA<span> DIGITAL.</span></a><a href="/customer" className="customer-back">Ingia</a></header><section className="customer-auth"><small>LUMBWA DIGITAL</small><h1>Weka nenosiri jipya</h1><p>Chagua nenosiri jipya la akaunti yako.</p>{error&&<div className="customer-error">{error}</div>}{message&&<div className="customer-success">{message}</div>}{!done&&token&&<form onSubmit={submit}><label>Nenosiri jipya<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required autoComplete="new-password"/></label><label>Rudia nenosiri<input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} minLength={8} required autoComplete="new-password"/></label><button className="customer-primary" disabled={busy}>{busy?"Subiri...":"Badilisha nenosiri"}</button></form>}{done&&<a className="customer-primary" href="/customer">Rudi kuingia</a>}{!token&&<p>Kiungo hakipo. <a href="/customer/forgot-password">Omba kiungo kipya</a>.</p>}</section></main>
}

export default function ResetPasswordPage(){
 return <Suspense fallback={<main className="customer-shell"><section className="customer-auth"><p>Inapakia...</p></section></main>}><ResetPasswordForm/></Suspense>;
}
