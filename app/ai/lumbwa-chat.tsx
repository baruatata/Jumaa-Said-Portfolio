"use client";

import Link from "next/link";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import styles from "./lumbwa-ai.module.css";

type Message = { role: "user" | "assistant"; content: string };
type Mode = "chat" | "task";
function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "chat-" + Date.now();
}

export default function LumbwaChat({ customerName }: { customerName: string }) {
  const [mode, setMode] = useState<Mode>("chat");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Habari! Karibu Lumbwa Digital AI. Naweza kukusaidia kupanga mawazo, kuandika maudhui, kujibu maswali na kuandaa brief ya design. Ungependa tufanye nini leo?" },
  ]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [conversationId] = useState(makeId);
  const [designType, setDesignType] = useState("poster");
  const [brandName, setBrandName] = useState("");
  const [brief, setBrief] = useState("");
  const [audience, setAudience] = useState("");
  const [copyText, setCopyText] = useState("");
  const [format, setFormat] = useState("square");
  const [submittedId, setSubmittedId] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, busy]);

  async function sendMessage(value?: string) {
    const text = (value ?? draft).trim();
    if (!text || busy) return;
    setDraft("");
    setNotice("");
    setMessages(current => [...current, { role: "user", content: text }]);
    setBusy(true);
    try {
      const response = await fetch("/api/lumbwa/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, conversationId, language: "sw" }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok || typeof data.message !== "string") throw new Error(data.error || "Imeshindikana kupata jibu. Jaribu tena.");
      setMessages(current => [...current, { role: "assistant", content: data.message }]);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Hitilafu imetokea. Jaribu tena.");
      setMessages(current => current.slice(0, -1));
      setDraft(text);
    } finally { setBusy(false); }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); }
  }

  async function submitDesign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(""); setSubmittedId("");
    try {
      const response = await fetch("/api/lumbwa/design-requests", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: "website", designType, brandName, brief, targetAudience: audience, copyText, outputFormat: format }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok || !data.request?.id) throw new Error(data.error || "Ombi halijahifadhiwa. Jaribu tena.");
      setSubmittedId(data.request.id);
      setBrandName(""); setBrief(""); setAudience(""); setCopyText("");
      setNotice("Ombi lako limehifadhiwa na limewasilishwa kwa timu ya Lumbwa Digital.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Imeshindikana kutuma ombi."); }
    finally { setBusy(false); }
  }

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>JUMAA<span>SAID.</span></Link>
        <div className={styles.headerRight}><span className={styles.customer}>Karibu, {customerName}</span><Link href="/" className={styles.back}>← Master Website</Link></div>
      </header>
      <section className={styles.workspace}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>LUMBWA DIGITAL AI · CREATIVE ASSISTANT</p>
          <h1>Msaidizi wako wa <span>kidijitali.</span></h1>
          <p>Uliza swali, andaa wazo au tuma brief ya design kwa timu ya Lumbwa Digital — bila kutoka Master Website.</p>
        </div>
        <div className={styles.tabs}>
          <button type="button" className={mode === "chat" ? styles.activeTab : ""} onClick={() => { setMode("chat"); setNotice(""); }}>Chat na AI</button>
          <button type="button" className={mode === "task" ? styles.activeTab : ""} onClick={() => { setMode("task"); setNotice(""); }}>Tuma ombi la design</button>
        </div>
        {mode === "chat" ? (
          <section className={styles.chatCard} aria-label="Mazungumzo na Lumbwa AI">
            <div className={styles.messages}>
              {messages.map((message, index) => <div className={message.role === "user" ? styles.userRow : styles.aiRow} key={index}>
                {message.role === "assistant" && <span className={styles.aiAvatar}>L</span>}
                <div className={message.role === "user" ? styles.userBubble : styles.aiBubble}>{message.content}</div>
              </div>)}
              {busy && <div className={styles.aiRow}><span className={styles.aiAvatar}>L</span><div className={styles.aiBubble}>Lumbwa AI inafikiri…</div></div>}
              <div ref={endRef} />
            </div>
            {notice && <p className={styles.notice} role="alert">{notice}</p>}
            <div className={styles.composer}>
              <textarea value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={onKeyDown} rows={2} placeholder="Andika ujumbe wako hapa…" aria-label="Andika ujumbe" />
              <button type="button" onClick={() => void sendMessage()} disabled={busy || !draft.trim()}>{busy ? "..." : "Tuma ↑"}</button>
            </div>
            <p className={styles.disclaimer}>AI inaweza kukosea. Hakiki taarifa muhimu kabla ya kuzitumia.</p>
          </section>
        ) : (
          <form className={styles.taskCard} onSubmit={submitDesign}>
            <h2>Eleza design unayohitaji</h2><p>Taarifa zako zitaingia kwenye mfumo wa Lumbwa Digital na timu itaandaa kazi yako.</p>
            <div className={styles.formGrid}>
              <label>Aina ya design<select value={designType} onChange={event => setDesignType(event.target.value)}><option value="poster">Poster</option><option value="logo">Logo</option><option value="flyer">Flyer</option><option value="social_media">Tangazo la mitandao</option><option value="advertisement">Advertisement</option><option value="other">Nyingine</option></select></label>
              <label>Jina la biashara / brand<input value={brandName} onChange={event => setBrandName(event.target.value)} required minLength={2} maxLength={160} placeholder="Mfano: Lumbwa Digital" /></label>
              <label className={styles.full}>Eleza kwa kina unachohitaji<textarea value={brief} onChange={event => setBrief(event.target.value)} required minLength={10} maxLength={5000} rows={4} placeholder="Eleza ujumbe, rangi, mtindo na maelezo muhimu…" /></label>
              <label>Walengwa wa tangazo<input value={audience} onChange={event => setAudience(event.target.value)} maxLength={500} placeholder="Mfano: Wateja wa biashara" /></label>
              <label>Ukubwa / format<select value={format} onChange={event => setFormat(event.target.value)}><option value="square">Square (1:1)</option><option value="portrait">Portrait (4:5)</option><option value="story">Story (9:16)</option><option value="landscape">Landscape (16:9)</option><option value="a4">A4</option></select></label>
              <label className={styles.full}>Maneno ya kuweka kwenye design (hiari)<textarea value={copyText} onChange={event => setCopyText(event.target.value)} rows={3} maxLength={3000} placeholder="Andika maandishi yatakayoonekana kwenye poster…" /></label>
            </div>
            {notice && <p className={styles.notice} role="status">{notice}</p>}
            {submittedId && <p className={styles.requestId}>Namba ya ombi: {submittedId}</p>}
            <button className={styles.submit} type="submit" disabled={busy}>{busy ? "Inatuma…" : "Wasilisha ombi"}</button>
          </form>
        )}
      </section>
    </main>
  );
}
