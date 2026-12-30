"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import "./site-header.css";

const links = [
  ["Nyumbani", "/#hero"],
  ["Huduma", "/#huduma"],
  ["Mafunzo", "/trainings"],
  ["Lumbwa AI", "/ai"],
  ["Miradi & Wateja", "/#biashara"],
  ["Matangazo", "/#matangazo"],
  ["Vifurushi", "/#bei"],
  ["Maswali FAQ", "/#faq"],
] as const;

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [logged, setLogged] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    document.body.classList.toggle("zip-menu-open", open);
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("zip-menu-open");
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

  return <>
    <header className="zip-site-header">
      <div className="zip-header-inner">
        <a href="/" className="zip-brand" aria-label="Lumbwa Digital">
          <span className="zip-brand-name">lumbwa<span>digital</span></span><span className="zip-brand-subtitle">Innovative digital solution</span>
        </a>
        <div className="zip-header-actions">
          <a className="zip-start-link" href="/#contact"><span>Anza Sasa</span><i>↗</i></a>
          <a className="zip-account-link" href={logged ? "/customer" : "/?account=login"} aria-label="Panel ya mteja" title="Panel ya mteja">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 21a8 8 0 0 0-16 0M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z"/></svg>
          </a>
          <button type="button" className="zip-menu-toggle" aria-label={open ? "Funga menyu" : "Fungua menyu"} aria-expanded={open} onClick={() => setOpen(value => !value)}>
            {open
              ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
              : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>}
          </button>
        </div>
      </div>
    </header>
    {mounted && open && createPortal(
      <div className="zip-menu-backdrop" onClick={() => setOpen(false)}>
        <aside className="zip-nav-drawer" role="dialog" aria-modal="true" aria-label="Menyu kuu" onClick={event => event.stopPropagation()}>
          <div className="zip-menu-top">
            <span className="zip-menu-wordmark">LUMBWA <b>DIGITAL.</b></span>
            <button type="button" className="zip-menu-close" aria-label="Funga menyu" onClick={() => setOpen(false)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>
          </div>
          <nav className="zip-menu-links" aria-label="Menu kuu">
            {links.map(([label, href], index) => (
              <a key={label} href={href} onClick={() => setOpen(false)}>
                <span>{String(index + 1).padStart(2, "0")}</span><strong>{label}</strong><i>↗</i>
              </a>
            ))}
          </nav>
          <div className="zip-menu-footer">
            <strong>Teknolojia inayobadilisha mawazo kuwa matokeo.</strong>
          </div>
        </aside>
      </div>,
      document.body
    )}
  </>;
}
