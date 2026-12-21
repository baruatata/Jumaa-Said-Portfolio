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

  function readableError(value: unknown, fallback: string): string {
    if (typeof value === "string" && value.trim()) return value;
    if (value && typeof value === "object") {
      const item = value as Record<string, unknown>;
      for (const key of ["message", "error", "detail", "description"]) {
        const found = item[key];
        if (typeof found === "string" && found.trim()) return found;
      }
      try { return JSON.stringify(value); } catch { return fallback; }
    }
    return fallback;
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
      if (!response.ok || !data.ok) {
        if (data.needsName) { setMode("register"); setError("Akaunti hii haijafunguliwa bado. Jaza jina lako kamili kisha tuma OTP."); return; }
        throw new Error(readableError(data.error, "Imeshindikana kutuma OTP."));
      }
      setStep("otp"); setMessage(data.message || "OTP imetumwa kwa simu yako.");
    } catch (e) { setError(e instanceof Error ? e.message : readableError(e, "Jaribu tena.")); }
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
      if (!response.ok || !data.ok || !data.redirectUrl) throw new Error(readableError(data.error, "OTP haikuthibitishwa."));
      window.location.assign(data.redirectUrl);
    } catch (e) { setError(e instanceof Error ? e.message : "Jaribu tena."); setBusy(false); }
  }

  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#f6f6f6",color:"#101010",fontFamily:"Ubuntu,Arial,sans-serif"}}>
    <section style={{width:"100%",maxWidth:440,padding:32,border:"1px solid #e7e7e7",borderRadius:18,background:"#101010fff",boxShadow:"0 18px 60px #00000012"}}>
      <p style={{color:"#d71920",letterSpacing:2,fontSize:12,fontWeight:700}}>JUMAA SAID · MASTER WEBSITE</p>
      <h1 style={{fontSize:30,margin:"14px 0"}}>{step === "phone" ? (mode === "login" ? "Ingia kwenye akaunti" : "Fungua akaunti") : "Thibitisha namba yako"}</h1>
      <p style={{color:"#686868",lineHeight:1.7}}>{step === "phone" ? "Weka namba yako ya simu. OTP itatumwa na kuthibitishwa hapa hapa ndani ya Master Website." : "Ingiza OTP ya tarakimu 6 tuliyotuma kwa " + phone + "."}</p>
      {step === "phone" ? <>
        {mode === "register" && <label style={{display:"block",marginTop:16,fontSize:14}}>Jina kamili<input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Jina lako kamili" autoComplete="name" style={fieldStyle}/></label>}
        <label style={{display:"block",marginTop:16,fontSize:14}}>Namba ya simu<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="07XXXXXXXX" inputMode="tel" autoComplete="tel" style={fieldStyle}/></label>
      </> : <label style={{display:"block",marginTop:16,fontSize:14}}>OTP<input value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="123456" inputMode="numeric" autoComplete="one-time-code" style={fieldStyle}/></label>}
      {error && <p role="alert" style={{color:"#b71920",lineHeight:1.5}}>{error}</p>}
      {message && <p role="status" style={{color:"#257344",lineHeight:1.5}}>{message}</p>}
      {step === "phone" ? <>
        <button onClick={sendOtp} disabled={busy || phone.trim().length < 7 || (mode === "register" && fullName.trim().length < 2)} style={buttonStyle}>{busy ? "Inatuma OTP..." : "Tuma OTP"}</button>
        <button onClick={()=>{setMode(mode === "login" ? "register" : "login");setError("");setMessage("");}} disabled={busy} style={secondaryStyle}>{mode === "login" ? "Huna akaunti? Jisajili" : "Una akaunti tayari? Ingia"}</button>
      </> : <>
        <button onClick={verifyOtp} disabled={busy || code.length !== 6} style={buttonStyle}>{busy ? "Inathibitisha..." : "Thibitisha na uendelee"}</button>
        <button onClick={()=>{setStep("phone");setCode("");setMessage("");setError("");}} disabled={busy} style={secondaryStyle}>Badili namba</button>
        <button onClick={sendOtp} disabled={busy} style={secondaryStyle}>Tuma OTP mpya</button>
      </>}
      <Link href="/" style={{color:"#d71920",display:"inline-block",marginTop:18}}>← Rudi mwanzo</Link>
    </section>
  </main>;
}

const fieldStyle: React.CSSProperties = {width:"100%",boxSizing:"border-box",padding:14,marginTop:8,border:"1px solid #d5d5d5",borderRadius:8,background:"#101010fff",color:"#101010",fontSize:16};
const buttonStyle: React.CSSProperties = {width:"100%",padding:15,border:0,borderRadius:8,background:"#d71920",color:"#101827",fontWeight:700,fontSize:16,marginTop:18};
const secondaryStyle: React.CSSProperties = {width:"100%",padding:13,border:"1px solid #d5d5d5",borderRadius:8,background:"transparent",color:"#f5f7fb",fontWeight:600,fontSize:14,marginTop:10};
