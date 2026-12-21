"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Menu, X, Sun, Moon, ArrowUpRight, Code2, Workflow, Smartphone, Palette, Mail, CalendarDays } from "lucide-react";

const S = [["Web Development","Tovuti na mifumo ya biashara.",Code2],["AI Automation","Workflows janja.",Workflow],["Digital Products","Bidhaa za kidijitali.",Smartphone],["Graphic Design","Utambulisho wa chapa.",Palette]] as const;
const P = [["MakaziFlow","Mfumo wa nyumba na wapangaji.","https://makaziflow.vercel.app"],["Youflix Tanzania","Jukwaa la video.","https://youflixtz.vercel.app"],["Maarifabooks","Vitabu vya kidijitali.","https://maarifabooks.vercel.app"]] as const;

export default function Home() {
  const [menuOpen,setMenuOpen] = useState(false);
  const [bookingOpen,setBookingOpen] = useState(false);
  const [dark,setDark] = useState(false);
  useEffect(() => {
    const items = [...document.querySelectorAll(".reveal")];
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    items.forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, []);
  function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const body = ["Booking request — Jumaa Said Portfolio","",`Name: ${values.get("name")}`,`Email: ${values.get("email")}`,`Phone: ${values.get("phone")}`,`Service: ${values.get("service")}`,"",`Message: ${values.get("message")}`].join("\n");
    window.location.href = "mailto:baruatata@proton.me?subject=" + encodeURIComponent("Book a call — Jumaa Said") + "&body=" + encodeURIComponent(body);
  }
  return <main className={dark ? "site dark" : "site"}>
    <header className="header">
      <a className="brand" href="#home">JUMAA<span>SAID.</span></a>
      <nav className={menuOpen ? "nav open" : "nav"}>{[["Home","home"],["About","about"],["Services","services"],["Projects","projects"],["Contact","contact"]].map(([label,id]) => <a href={"#"+id} onClick={() => setMenuOpen(false)} key={id}>{label}</a>)}</nav>
      <button className="header-talk" onClick={() => setBookingOpen(true)}>Let’s talk <ArrowUpRight/></button><div className="header-actions"><button className="theme-toggle" aria-label="Badili mwonekano" onClick={() => setDark(!dark)}>{dark ? <Moon/> : <Sun/>}</button><button className="menu-toggle" aria-label="Fungua menyu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X/> : <Menu/>}</button></div>
    </header>

    <section id="home" className="hero">
      <div className="hero-photo" aria-hidden="true"/>
      <div className="hero-overlay" aria-hidden="true"/>
      <div className="hero-copy">
        <h1>Jumaa Said<span className="hero-period">.</span></h1>
        <div className="hero-role">
          <span className="hero-starburst" aria-hidden="true">✳</span>
          <p>AI Automation Engineer<br/>&amp; Software Developer</p>
        </div>
        <p className="hero-lead">Ninabuni mifumo ya kidijitali, tovuti na suluhisho janja zinazosaidia biashara kukua.</p>
        <button className="primary-button" onClick={() => setBookingOpen(true)}>Let’s talk <ArrowUpRight/></button>
      </div>
      <div className="booking-card">
        <span className="booking-kicker">LET’S WORK TOGETHER</span>
        <h2>Book a call</h2>
        <p>Schedule a consultation to discuss your project and automation needs.</p>
        <button className="booking-button" onClick={() => setBookingOpen(true)}>Book a call <ArrowUpRight/></button>
      </div>
      <span className="availability"><i/> Available for projects</span>
    </section>

    <section id="about" className="section">
      <small className="section-label reveal">01 — ABOUT ME</small>
      <div className="two-column"><h2 className="reveal">Technology meets<br/><em>creative thinking.</em></h2><div className="reveal"><p>Mimi ni Jumaa Said, CEO &amp; Manager wa Lumbwa Digital. Natumia teknolojia kutatua changamoto za watu na biashara.</p><p>Ninaunganisha ubunifu na teknolojia kujenga bidhaa za kidijitali zenye matumizi halisi.</p><a className="text-link" href="#contact">Tuzungumze <ArrowUpRight/></a></div></div>
    </section>

    <section id="services" className="section section-soft">
      <small className="section-label reveal">02 — WHAT I DO</small><h2 className="reveal">Services built for<br/><em>what’s next.</em></h2>
      <div className="service-grid">{S.map(([title,desc,Icon]) => <div className="service-card reveal" key={title}><Icon/><h3>{title}</h3><p>{desc}</p></div>)}</div>
    </section>

    <section id="projects" className="section">
      <small className="section-label reveal">03 — SELECTED WORK</small><h2 className="reveal">Projects I’m<br/><em>proud of.</em></h2>
      {P.map(([name,desc,url],i) => <a className="project-row reveal" href={url} target="_blank" rel="noreferrer" key={name}><small>0{i+1}</small><div><h3>{name}</h3><p>{desc}</p></div><ArrowUpRight/></a>)}
    </section>

    <section className="contact-banner reveal"><small>HAVE A PROJECT IN MIND?</small><h2>Let’s make something<br/><em>meaningful.</em></h2><button className="primary-button" onClick={() => setBookingOpen(true)}>Book a call <ArrowUpRight/></button></section>

    <section id="contact" className="section">
      <small className="section-label reveal">04 — GET IN TOUCH</small><div className="two-column"><h2 className="reveal">Let’s start a<br/><em>conversation.</em></h2><div className="contact-card reveal"><Mail/><p>EMAIL ME</p><a href="mailto:baruatata@proton.me">baruatata@proton.me <ArrowUpRight/></a><hr/><span>Dar es Salaam, Tanzania</span></div></div>
    </section>

    <footer><a className="footer-brand" href="#home">JUMAA SAID.</a><span>© {new Date().getFullYear()} · Lumbwa Digital</span><a href="#home">Back to top ↑</a></footer>

    {bookingOpen && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setBookingOpen(false); }}><section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title"><button className="modal-close" aria-label="Funga" onClick={() => setBookingOpen(false)}><X/></button><small className="section-label">BOOK A CONSULTATION</small><h2 id="booking-title">Let’s talk about<br/><em>your project.</em></h2><p>Jaza taarifa hizi, kisha tutaandaa ujumbe wa kutuma kwa barua pepe.</p><form onSubmit={submitBooking}><label>Jina lako<input name="name" required placeholder="Jina kamili"/></label><label>Email<input name="email" type="email" required placeholder="you@example.com"/></label><label>Namba ya simu<input name="phone" type="tel" required placeholder="+255..."/></label><label>Huduma unayohitaji<select name="service" defaultValue="Web Development"><option>Web Development</option><option>AI Automation</option><option>Digital Products</option><option>Graphic Design</option><option>Other</option></select></label><label>Ujumbe<textarea name="message" rows={3} required placeholder="Tuambie kuhusu mradi wako..."/></label><button className="primary-button submit-button" type="submit">Endelea kutuma <ArrowUpRight/></button></form></section></div>}
  </main>;
}
