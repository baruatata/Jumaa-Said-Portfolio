"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Step = "phone" | "otp";
export default function LoginPage() {
  const [target, setTarget] = useState("/ai");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("next") === "/customer") setTarget("/customer");
    const issue = params.get("error");
    if (issue) setError(
      issue === "setup" ? "Muunganisho wa akaunti bado haujakamilishwa." :
      issue === "expired" ? "Kiungo cha kuingia kimeisha muda. Jaribu tena." :
      issue === "link" ? "Namba hii inahitaji kuhakikiwa na msimamizi kabla ya kuunganisha akaunti ya zamani." :
      "Imeshindikana kuingia. Tafadhali jaribu tena."
    );
  }, []);

  async function startState() {
    const response = await fetch("/api/auth/sso/start", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ next: target }),
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error || "Imeshindikana kuanzisha kipindi cha kuingia.");
  }

  async function sendOtp() {
    setBusy(true); setError(""); setMessage("");
    try {
      await startState();
      const response = await fetch("/api/auth/sso/otp/send", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "register" ? { phone, fullName } : { phone }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "Imeshindikana kutuma OTP.");
      setStep("otp"); setMessage(data.message || "OTP imetumwa kwa simu yako.");
    } catch (e) { setError(e instanceof Error ? e.message : "Jaribu tena."); }
    finally { setBusy(false); }
  }

  async function verifyOtp() {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/auth/sso/otp/verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok || !data.redirectUrl) throw new Error(data.error || "OTP haikuthibitishwa.");
      window.location.assign(data.redirectUrl);
    } catch (e) { setError(e instanceof Error ? e.message : "Jaribu tena."); setBusy(false); }
  }

  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#07111f",color:"#f5f7fb",fontFamily:"Arial,sans-serif"}}>
    <section style={{width:"100%",maxWidth:440,padding:32,border:"1px solid #ffffff25",borderRadius:18,background:"#0d1b2b"}}>
      <p style={{color:"#f6a51b",letterSpacing:2,fontSize:12,fontWeight:700}}>JUMAA SAID · MASTER WEBSITE</p>
      <h1 style={{fontSize:30,margin:"14px 0"}}>{step === "phone" ? (mode === "login" ? "Ingia kwenye akaunti" : "Fungua akaunti") : "Thibitisha namba yako"}</h1>
      <p style={{color:"#b5c0ce",lineHeight:1.7}}>{step === "phone" ? "Weka namba yako ya simu. OTP itatumwa na kuthibitishwa hapa hapa ndani ya Master Website." : "Ingiza OTP ya tarakimu 6 tuliyotuma kwa " + phone + "."}</p>
      {step === "phone" ? <>
        {mode === "register" && <label style={{display:"block",marginTop:16,fontSize:14}}>Jina kamili<input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Jina lako kamili" autoComplete="name" style={fieldStyle}/></label>}
        <label style={{display:"block",marginTop:16,fontSize:14}}>Namba ya simu<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="07XXXXXXXX" inputMode="tel" autoComplete="tel" style={fieldStyle}/></label>
      </> : <label style={{display:"block",marginTop:16,fontSize:14}}>OTP<input value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="123456" inputMode="numeric" autoComplete="one-time-code" style={fieldStyle}/></label>}
      {error && <p role="alert" style={{color:"#ffb4a9",lineHeight:1.5}}>{error}</p>}
      {message && <p role="status" style={{color:"#b8e6c5",lineHeight:1.5}}>{message}</p>}
      {step === "phone" ? <>
        <button onClick={sendOtp} disabled={busy || phone.trim().length < 7 || (mode === "register" && fullName.trim().length < 2)} style={buttonStyle}>{busy ? "Inatuma OTP..." : "Tuma OTP"}</button>
        <button onClick={()=>{setMode(mode === "login" ? "register" : "login");setError("");setMessage("");}} disabled={busy} style={secondaryStyle}>{mode === "login" ? "Huna akaunti? Jisajili" : "Una akaunti tayari? Ingia"}</button>
      </> : <>
        <button onClick={verifyOtp} disabled={busy || code.length !== 6} style={buttonStyle}>{busy ? "Inathibitisha..." : "Thibitisha na uendelee"}</button>
        <button onClick={()=>{setStep("phone");setCode("");setMessage("");setError("");}} disabled={busy} style={secondaryStyle}>Badili namba</button>
        <button onClick={sendOtp} disabled={busy} style={secondaryStyle}>Tuma OTP mpya</button>
      </>}
      <Link href="/" style={{color:"#f6a51b",display:"inline-block",marginTop:18}}>← Rudi mwanzo</Link>
    </section>
  </main>;
}

const fieldStyle: React.CSSProperties = {width:"100%",boxSizing:"border-box",padding:14,marginTop:8,border:"1px solid #ffffff35",borderRadius:8,background:"#07111f",color:"#fff",fontSize:16};
const buttonStyle: React.CSSProperties = {width:"100%",padding:15,border:0,borderRadius:8,background:"#f6a51b",color:"#101827",fontWeight:700,fontSize:16,marginTop:18};
const secondaryStyle: React.CSSProperties = {width:"100%",padding:13,border:"1px solid #ffffff30",borderRadius:8,background:"transparent",color:"#f5f7fb",fontWeight:600,fontSize:14,marginTop:10};
