"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [target, setTarget] = useState("/ai");
  const [error, setError] = useState("");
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

  async function continueToOtp() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/sso/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ next: target }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok || !data.loginUrl) throw new Error("Imeshindikana kuanzisha kuingia. Jaribu tena.");
      window.location.assign(data.loginUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Jaribu tena.");
      setBusy(false);
    }
  }

  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#07111f",color:"#f5f7fb",fontFamily:"Arial,sans-serif"}}>
    <section style={{width:"100%",maxWidth:440,padding:32,border:"1px solid #ffffff25",borderRadius:18,background:"#0d1b2b"}}>
      <p style={{color:"#f6a51b",letterSpacing:2,fontSize:12,fontWeight:700}}>JUMAA SAID · MASTER WEBSITE</p>
      <h1 style={{fontSize:32,margin:"14px 0"}}>Ingia kwenye akaunti yako</h1>
      <p style={{color:"#b5c0ce",lineHeight:1.7}}>Tumia namba yako ya simu na OTP ya Lumbwa Digital AI. Akaunti hii itatumika pia kwenye huduma za Master Website.</p>
      {error && <p role="alert" style={{color:"#ffb4a9",lineHeight:1.5}}>{error}</p>}
      <button onClick={continueToOtp} disabled={busy} style={{width:"100%",padding:15,border:0,borderRadius:8,background:"#f6a51b",color:"#101827",fontWeight:700,fontSize:16,marginTop:18,opacity:busy?0.7:1}}>
        {busy ? "Tafadhali subiri..." : "Endelea kwa OTP"}
      </button>
      <p style={{fontSize:13,color:"#a8b3c3",marginTop:22}}>Usajili mpya na kuingia kwa wateja hufanyika kwa OTP.</p>
      <Link href="/" style={{color:"#f6a51b",display:"inline-block",marginTop:12}}>← Rudi mwanzo</Link>
    </section>
  </main>;
}
