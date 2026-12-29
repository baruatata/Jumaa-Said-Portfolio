"use client";
import { useEffect, useState } from "react";

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [logged, setLogged] = useState(false);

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

  return <header id="siteHeader" className="training-site-header">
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
          <button type="button" onClick={() => setOpen(v => !v)} aria-label="Fungua menyu" aria-expanded={open} className="training-header-menu">
            {open ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path strokeLinecap="round" d="M6 6l12 12M18 6L6 18"/></svg> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h10"/></svg>}
          </button>
        </div>
      </div>
      {open && <div className="training-nav-drawer"><nav>
        {links.map(([label, href]) => <a key={label} href={href} onClick={() => setOpen(false)}>{label}</a>)}
        <a className="training-nav-account" href={logged ? "/customer" : "/?account=login"} onClick={() => setOpen(false)}>Akaunti</a>
      </nav></div>}
    </div>
  </header>;
}
