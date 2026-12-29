"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "./ai.module.css";

type Message = { role: "user" | "assistant"; content: string };
type Conversation = { id: string; title: string; updatedAt: number; messages: Message[] };

function readableError(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim()) return value;
  if (value && typeof value === "object") {
    const item = value as Record<string, unknown>;
    for (const key of ["message", "error_description", "detail", "error"]) {
      const candidate = item[key];
      if (typeof candidate === "string" && candidate.trim()) return candidate;
    }
    try { return JSON.stringify(value); } catch { return fallback; }
  }
  return fallback;
}

async function responseData(response: Response): Promise<Record<string, unknown>> {
  const raw = await response.text();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>;
    return { message: String(parsed) };
  } catch {
    return { error: raw.slice(0, 500) || response.statusText || "Jibu lisilotarajiwa kutoka server." };
  }
}

export default function LumbwaAIPage() {
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  async function loadConversations() {
    const response = await fetch("/api/lumbwa-ai/conversations", { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (response.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await responseData(response);
    if (!response.ok) throw new Error(readableError(data.error, "Mazungumzo hayakuweza kupakiwa."));
    const list = Array.isArray(data.conversations) ? data.conversations as Conversation[] : [];
    setConversations(list);
    if (list.length) setActiveId(list[0].id);
    setAuthenticated(true);
  }

  async function startSso() {
    const start = await fetch("/api/lumbwa-ai/start", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    const startData = await responseData(start);
    if (!start.ok || !startData.returnTo) throw new Error(readableError(startData.error, "Imeshindikana kuandaa kuingia."));
    const issue = await fetch("/api/lumbwa-ai/sso/issue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnTo: startData.returnTo }),
      signal: AbortSignal.timeout(7000),
    });
    const issueData = await responseData(issue);
    if (!issue.ok || !issueData.ok || typeof issueData.redirectUrl !== "string" || !issueData.redirectUrl) {
      throw new Error(readableError(issueData.error, "Imeshindikana kuunganisha akaunti."));
    }
    window.location.replace(issueData.redirectUrl);
  }

  useEffect(() => {
    let cancelled = false;
    async function initialise() {
      try {
        const status = await fetch("/api/lumbwa-ai/status", { cache: "no-store", signal: AbortSignal.timeout(5000) });
        const statusData = await responseData(status);
        if (cancelled) return;
        if (status.ok && statusData.linked) {
          // The customer is already authenticated. Do not hold the whole AI
          // workspace hostage while older conversations are restored.
          setAuthenticated(true);
          setReady(true);
          void loadConversations().catch((e) => {
            if (!cancelled) setError(e instanceof Error ? e.message : "Historia ya mazungumzo haikupatikana.");
          });
          return;
        }
        const session = await fetch("/api/lumbwa-ai/session", { cache: "no-store", signal: AbortSignal.timeout(5000) });
        const sessionData = await responseData(session);
        if (cancelled) return;
        if (session.ok && sessionData.authenticated) {
          await startSso();
          return;
        }
        setReady(true);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : readableError(e, "Imeshindikana kuanzisha Lumbwa AI."));
          setReady(true);
        }
      }
    }
    void initialise();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [conversations, sending]);

  const active = conversations.find(item => item.id === activeId) || conversations[0];

  async function sendOtp(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/lumbwa-ai/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "register" ? { phone, fullName } : { phone }),
      });
      const data = await responseData(response);
      if (!response.ok || !data.ok) throw new Error(readableError(data.error, "OTP haikutumwa."));
      setStep("otp");
      setNotice(typeof data.message === "string" ? data.message : "OTP imetumwa kwa SMS.");
    } catch (e) {
      setError(e instanceof Error ? e.message : readableError(e, "Imeshindikana kutuma OTP."));
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/lumbwa-ai/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code: otp }),
      });
      const data = await responseData(response);
      if (!response.ok || !data.ok) throw new Error(readableError(data.error, "OTP haikuthibitishwa."));
      setNotice("Akaunti imethibitishwa. Tunaunganisha na website...");
      await startSso();
    } catch (e) {
      setError(e instanceof Error ? e.message : readableError(e, "Imeshindikana kuthibitisha OTP."));
      setReady(true);
      setBusy(false);
    }
  }

  function newChat() {
    const id = crypto.randomUUID();
    const item: Conversation = { id, title: "Mazungumzo mapya", updatedAt: Date.now(), messages: [] };
    setConversations(current => [item, ...current]);
    setActiveId(id);
    setDraft("");
    setNotice("");
  }

  async function sendMessage() {
    const message = draft.trim();
    if (!message || sending) return;
    const current = active || { id: crypto.randomUUID(), title: "Mazungumzo mapya", updatedAt: Date.now(), messages: [] };
    if (!active) {
      setConversations(items => [current, ...items]);
      setActiveId(current.id);
    }
    setDraft("");
    setNotice("");
    setError("");
    setSending(true);
    setConversations(items => items.map(item => item.id === current.id
      ? { ...item, title: item.messages.length ? item.title : message.slice(0, 38), messages: [...item.messages, { role: "user", content: message }], updatedAt: Date.now() }
      : item));
    try {
      const response = await fetch("/api/lumbwa-ai/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, conversationId: current.id, language: "sw" }),
      });
      const data = await response.json();
      if (response.status === 401) {
        await startSso();
        return;
      }
      if (!response.ok || !data.ok) throw new Error(readableError(data.error, "Ujumbe haukutumwa."));
      setConversations(items => items.map(item => item.id === current.id
        ? { ...item, messages: [...item.messages, { role: "assistant", content: data.message }], updatedAt: Date.now() }
        : item));
    } catch (e) {
      setError(e instanceof Error ? e.message : readableError(e, "Mazungumzo yameshindwa."));
      setConversations(items => items.map(item => item.id === current.id
        ? { ...item, messages: item.messages.filter((entry, index) => !(entry.role === "user" && index === item.messages.length - 1 && entry.content === message)) }
        : item));
      setDraft(message);
    } finally {
      setSending(false);
    }
  }

  async function onComposerSubmit(event: FormEvent) {
    event.preventDefault();
    await sendMessage();
  }

  if (!ready) {
    return <main className={styles.shell}><div className={styles.loading}>Lumbwa Digital AI inafunguka...</div></main>;
  }

  if (!authenticated) {
    return (
      <main className={styles.shell}>
        <section className={styles.authCard}>
          <a href="/" className={styles.brand}>LUMBWA <span>DIGITAL.</span></a>
          <div className={styles.mark}>AI</div>
          <p className={styles.eyebrow}>LUMBWA DIGITAL AI</p>
          <h1>{step === "phone" ? (mode === "login" ? "Ingia kwenye Lumbwa AI" : "Fungua akaunti ya AI") : "Thibitisha namba yako"}</h1>
          <p className={styles.copy}>{step === "phone"
            ? "Tumia namba yako ya simu. OTP itatumwa kwa SMS; utaendelea kutumia AI ndani ya website hii."
            : "Ingiza OTP ya tarakimu 6 tuliyokutumia kwa SMS kwenye " + phone + "."}</p>
          {error && <div className={styles.error}>{error}</div>}
          {notice && <div className={styles.notice}>{notice}</div>}
          {step === "phone" ? (
            <form onSubmit={sendOtp} className={styles.form}>
              {mode === "register" && <label>Jina kamili<input value={fullName} onChange={e => setFullName(e.target.value)} autoComplete="name" required minLength={2} /></label>}
              <label>Namba ya simu<input value={phone} onChange={e => setPhone(e.target.value)} type="tel" inputMode="tel" placeholder="07XXXXXXXX" required minLength={7} /></label>
              <button disabled={busy || phone.trim().length < 7}>{busy ? "Inatuma OTP..." : "Tuma OTP"}</button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className={styles.form}>
              <label>OTP ya tarakimu 6<input value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="123456" required /></label>
              <button disabled={busy || otp.length !== 6}>{busy ? "Inathibitisha..." : "Thibitisha na endelea"}</button>
              <button type="button" className={styles.secondary} onClick={() => { setStep("phone"); setOtp(""); setNotice(""); }} disabled={busy}>Badili namba</button>
            </form>
          )}
          {step === "phone" && <button className={styles.switch} onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>{mode === "login" ? "Huna akaunti? Jisajili" : "Una akaunti? Ingia"}</button>}
          <a href="/" className={styles.back}>← Rudi kwenye website</a>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.app}>
      <aside className={styles.sidebar}>
        <a href="/" className={styles.brand}>LUMBWA <span>DIGITAL.</span></a>
        <div className={styles.sidebarTitle}>LUMBWA DIGITAL AI</div>
        <button className={styles.newChat} onClick={newChat}>＋ Mazungumzo mapya</button>
        <div className={styles.historyLabel}>MAZUNGUMZO YA KARIBUNI</div>
        <div className={styles.history}>
          {conversations.filter(item => item.messages.length).map(item => (
            <button key={item.id} className={item.id === activeId ? styles.selected : ""} onClick={() => setActiveId(item.id)}>{item.title}</button>
          ))}
        </div>
        <div className={styles.sidebarBottom}>
          <a href="/customer">Akaunti ya mteja</a>
          <a href="/">Rudi website</a>
        </div>
      </aside>
      <section className={styles.panel}>
        <header className={styles.header}>
          <a href="/" className={styles.mobileBrand}>LUMBWA <span>AI</span></a>
          <span>Msaidizi wako wa kidijitali</span>
        </header>
        <div className={styles.messages}>
          {!active?.messages.length && <div className={styles.welcome}><small>LUMBWA DIGITAL AI</small><h1>Karibu. Tuanze kufanya kazi.</h1><p>Uliza swali, andika ujumbe, panga wazo au tuandae brief ya ubunifu.</p><div className={styles.starters}>{["Nisaidie kuandika tangazo", "Nataka kuboresha brand yangu", "Nahitaji wazo la biashara", "Nisaidie kupanga mradi"].map(text => <button key={text} onClick={() => setDraft(text)}>{text} ↗</button>)}</div></div>}
          {active?.messages.map((message, index) => <article key={index} className={message.role === "user" ? styles.userMessage : styles.aiMessage}><b>{message.role === "user" ? "WEWE" : "LUMBWA AI"}</b><p>{message.content}</p></article>)}
          {sending && <div className={styles.typing}>Lumbwa AI inafikiria...</div>}
          <div ref={endRef} />
        </div>
        <div className={styles.composerWrap}>
          {error && <div className={styles.error}>{error}</div>}
          {notice && <div className={styles.notice}>{notice}</div>}
          <form className={styles.composer} onSubmit={onComposerSubmit}>
            <textarea value={draft} onChange={e => setDraft(e.target.value)} placeholder="Andika ujumbe wako hapa..." rows={2} />
            <button disabled={!draft.trim() || sending}>{sending ? "..." : "Tuma ↑"}</button>
          </form>
          <small>Majibu ya AI yanaweza kuwa na makosa. Hakiki taarifa muhimu.</small>
        </div>
      </section>
    </main>
  );
}