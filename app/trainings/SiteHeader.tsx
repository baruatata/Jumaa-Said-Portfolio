"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [logged, setLogged] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    document.body.classList.toggle("training-inset-open", open);
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("training-inset-open");
    };
  }, [open]);

  useEffect(() => {
    let active = true;
    fetch("/api/customer/auth", { cache: "no-store", credentials: "same-origin" })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (active) setLogged(!!data?.authenticated); })
      .catch(() => { if (active) setLogged(false); });
    return () => { active = false; };
  }, []);

  function openAccount() {
    window.location.href = logged ? "/customer" : "/?account=login";
  }

  function toggleTheme() {
    const next = !document.body.classList.contains("dark");
    document.body.classList.toggle("dark", next);
    setDark(next);
  }

  const links = [
    ["Nyumbani", "/#top"], ["Kuhusu Sisi", "/#about"], ["Huduma", "/#services"],
    ["Mafunzo", "/trainings"], ["Lumbwa Digital AI", "/ai"], ["Teknolojia", "/#stack"],
    ["Miradi", "/#work"], ["Wasiliana", "/#contact"], ["Maswali (FAQ)", "/#faq"],
  ];

  return <>
    <header id="siteHeader" className="training-site-header">
      <div className="training-header-container">
        <div className="training-header-pill">
          <a href="/" className="training-brand" aria-label="Lumbwa Digital">
            <span className="training-wordmark">LUMBWA <b>DIGITAL.</b></span>
          </a>
          <div className="training-header-actions">
            <button type="button" onClick={toggleTheme} aria-label="Badili mwanga au giza" className="training-header-icon">
              {dark ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z"/></svg> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="4"/><path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>}
            </button>
            <button type="button" onClick={openAccount} aria-label="Fungua Akaunti" className="training-header-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/></svg>
            </button>
            <button type="button" onClick={() => setOpen(v => !v)} aria-label={open ? "Funga menyu" : "Fungua menyu"} aria-expanded={open} className="training-header-menu">
              {open ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path strokeLinecap="round" d="M6 6l12 12M18 6L6 18"/></svg> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h10"/></svg>}
            </button>
          </div>
        </div>
      </div>
    </header>
    {mounted && open && createPortal(
      <div className="training-inset-overlay" role="presentation" onClick={() => setOpen(false)}>
        <aside className="training-inset-panel" role="dialog" aria-modal="true" aria-label="Menyu kuu" onClick={event => event.stopPropagation()}>
          <div className="training-inset-heading"><span>MENU <b>01 / 09</b></span><span className="training-inset-mark">LUMBWA <b>DIGITAL.</b></span></div>
          <nav>
            {links.map(([label, href], index) => <a key={label} href={href} onClick={() => setOpen(false)}><span>{String(index + 1).padStart(2,"0")}</span><strong>{label}</strong><i>↗</i></a>)}
          </nav>
          <div className="training-inset-footer"><span>Tuanzishe mazungumzo</span><a href="mailto:info@lumbwadigital.com">info@lumbwadigital.com ↗</a><div><a href="https://www.instagram.com/" target="_blank" rel="noreferrer">Instagram</a><a href="https://www.linkedin.com/" target="_blank" rel="noreferrer">LinkedIn</a><a href="https://wa.me/" target="_blank" rel="noreferrer">WhatsApp</a></div></div>
        </aside>
      </div>,
      document.body
    )}
  </>;
}
