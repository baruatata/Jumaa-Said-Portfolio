"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Menu,
  X,
  ChevronDown,
  Sparkles,
  CodeXml,
  Smartphone,
  Palette,
  Layers,
} from "lucide-react";

const skills = [
  "Web Design & Development",
  "Next.js & React",
  "UI / UX Design",
  "Supabase & Databases",
  "Digital Branding",
  "AI & Automation",
  "Product Thinking",
  "Business Solutions",
];

const projects = [
  {
    name: "MakaziFlow",
    type: "Rental Management System",
    description: "Mfumo wa kusimamia nyumba, wapangaji, mikataba na malipo ya kodi.",
    stack: "Next.js · Supabase",
    url: "https://makaziflow.vercel.app",
  },
  {
    name: "Youflix Tanzania",
    type: "Digital Streaming Platform",
    description: "Jukwaa la maudhui ya video lililolengwa kwa watazamaji wa Tanzania.",
    stack: "Web App · Streaming",
    url: "https://youflixtz.vercel.app",
  },
  {
    name: "Maarifabooks",
    type: "Digital Book Platform",
    description: "Mfumo wa vitabu vya kidijitali kwa wasomaji na wapenzi wa maarifa.",
    stack: "Digital Publishing · Books",
    url: "#",
  },
];

const services = [
  {
    icon: CodeXml,
    title: "Web Development",
    description: "Tovuti na mifumo ya biashara inayofanya kazi kwenye simu na kompyuta.",
  },
  {
    icon: Smartphone,
    title: "Digital Products",
    description: "Bidhaa za kidijitali zinazorahisisha huduma na shughuli za kila siku.",
  },
  {
    icon: Palette,
    title: "Graphic Design",
    description: "Utambulisho wa chapa, matangazo na miundo ya biashara.",
  },
  {
    icon: Layers,
    title: "Business Systems",
    description: "Mifumo ya kusimamia wateja, mauzo na shughuli za biashara.",
  },
];

const navigation = [
  ["Kuhusu", "about"],
  ["Ujuzi", "skills"],
  ["Miradi", "projects"],
  ["Huduma", "services"],
  ["Mawasiliano", "contact"],
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingStep, setBookingStep] = useState(1);
  const [interests, setInterests] = useState<string[]>([]);
  const [booking, setBooking] = useState({ name: "", business: "", email: "", phone: "", details: "", timeline: "" });

  const toggleInterest = (value: string) => {
    setInterests((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  };

  const submitBooking = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = [
      "PROFESSIONAL CONSULTATION REQUEST",
      `Jina: ${booking.name}`,
      `Biashara: ${booking.business}`,
      `Email: ${booking.email}`,
      `Simu: ${booking.phone}`,
      `Mahitaji: ${interests.join(", ")}`,
      `Maelezo: ${booking.details}`,
      `Muda: ${booking.timeline}`,
    ].join("\\n");
    window.open(`https://wa.me/255717001506?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    setBookingOpen(false);
    setBookingStep(1);
  };

  useEffect(() => {
    document.body.style.overflow = bookingOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [bookingOpen]);

  useEffect(() => {
    const items = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -35px 0px" }
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <main>
      <header className="nav">
        <a className="brand" href="#home">
          JUMAA<span>SAID.</span>
        </a>

        <nav className={menuOpen ? "mobile" : ""}>
          {navigation.map(([label, id]) => (
            <a key={id} href={`#${id}`} onClick={() => setMenuOpen(false)}>
              {label}
            </a>
          ))}
        </nav>

        <a className="navcta" href="#contact">
          Tuongee ↗
        </a>

        <button
          className="menubtn"
          type="button"
          aria-label={menuOpen ? "Funga menyu" : "Fungua menyu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      <section className="hero" id="home">
        <img
          className="heroPortrait"
          src="/jumaa-said-portrait.svg"
          alt="Jumaa Said"
        />
        <div className="heroOverlay" />
        <div className="herotxt">
          <div className="eyebrow">
            <i /> KARIBU KWENYE PORTFOLIO YANGU
          </div>
          <small>HABARI, MIMI NI</small>
          <h1>
            Jumaa Said<span>.</span>
          </h1>
          <h2>
            Digital Creator &amp; <em>Web Developer</em>
          </h2>
          <p>
            Ninaunganisha ubunifu na teknolojia kutengeneza suluhisho za kidijitali
            zinazosaidia watu na biashara kukua.
          </p>
          <div className="heroBook">
            <h3>Book a call</h3>
            <p>Schedule a consultation to discuss your business needs.</p>
            <button className="btn" type="button" onClick={() => setBookingOpen(true)}>
              Book a call <ArrowUpRight size={18} />
            </button>
          </div>
          <div className="meta">
            <span>01 · Tanzania</span>
            <span>02 · Founder, Lumbwa Digital</span>
          </div>
        </div>
        <div className="scroll">
          SCROLL TO EXPLORE <ChevronDown size={14} />
        </div>
      </section>

      <div className="ticker">
        CREATIVITY　✳　TECHNOLOGY　✳　INNOVATION　✳　DIGITAL SOLUTIONS　✳　CREATIVITY
      </div>

      <section className="section" id="about">
        <div className="tag reveal">01 / KUHUSU MIMI</div>
        <div className="twocol reveal">
          <h2>
            Mawazo makubwa.
            <br />
            <em>Teknolojia yenye maana.</em>
          </h2>
          <div>
            <h3>
              Mimi ni Jumaa Said, mbunifu na mjenzi wa suluhisho za kidijitali ninayeamini
              kuwa teknolojia inapaswa kutatua changamoto halisi.
            </h3>
            <p>
              Nina shauku ya kuunda mifumo, bidhaa na uzoefu wa kidijitali unaowasaidia
              watu na biashara kufanya zaidi. Pia ni mwanzilishi wa <b>Lumbwa Digital</b>.
            </p>
            <a className="link" href="#contact">
              Fanya kazi nami ↗
            </a>
          </div>
        </div>
      </section>

      <section className="section alt" id="skills">
        <div className="tag reveal">02 / UJUZI WANGU</div>
        <div className="heading reveal">
          <h2>
            Vitu ninavyofanya
            <br />
            <em>vizuri.</em>
          </h2>
          <p>Ubunifu, teknolojia na uelewa wa mahitaji ya biashara vikifanya kazi pamoja.</p>
        </div>
        <div className="skills reveal">
          {skills.map((skill, index) => (
            <div key={skill}>
              <small>{String(index + 1).padStart(2, "0")}</small>
              {skill}
              <span>↗</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="projects">
        <div className="tag reveal">03 / MIRADI TEULE</div>
        <div className="heading">
          <h2>
            Kazi zinazozungumza
            <br />
            <em>zenyewe.</em>
          </h2>
          <p>Baadhi ya bidhaa na mifumo ya kidijitali niliyoshiriki kuijenga.</p>
        </div>
        <div className="projects reveal">
          {projects.map((project, index) => (
            <article key={project.name}>
              <small>
                {String(index + 1).padStart(2, "0")} / {project.type}
              </small>
              <h3>{project.name}</h3>
              <p>{project.description}</p>
              <label>{project.stack}</label>
              <a href={project.url} target="_blank" rel="noreferrer">
                Fungua mradi <ArrowUpRight size={17} />
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="section alt" id="services">
        <div className="tag reveal">04 / HUDUMA</div>
        <div className="heading">
          <h2>
            Naweza kukusaidia
            <br />
            <em>kujenga nini?</em>
          </h2>
          <p>Suluhisho za vitendo kwa watu, biashara na mawazo yanayotaka kukua.</p>
        </div>
        <div className="services reveal">
          {services.map(({ icon: Icon, title, description }, index) => (
            <article key={title}>
              <small>{String(index + 1).padStart(2, "0")}</small>
              <Icon size={24} />
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="contact" id="contact">
        <div className="tag reveal">05 / MAWASILIANO</div>
        <small className="reveal">UNA WAZO AU MRADI?</small>
        <h2>
          TUUNDE KITU
          <br />
          <em>KIKUBWA PAMOJA.</em>
        </h2>
        <p>
          Ningependa kusikia kuhusu wazo lako na kuona namna tunavyoweza kulifanya liwe
          halisi.
        </p>
        <a
          className="btn"
          href="https://wa.me/255717001506?text=Habari%20Jumaa%2C%20ningependa%20kujadili%20mradi"
          target="_blank"
          rel="noreferrer"
        >
          Wasiliana nami WhatsApp ↗
        </a>
        <div className="contactfoot">
          JUMAA SAID · TANZANIA
          <span>FOUNDER — LUMBWA DIGITAL</span>
        </div>
      </section>

      {bookingOpen && (
        <div className="bookingBackdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setBookingOpen(false); }}>
          <section className="bookingModal" role="dialog" aria-modal="true" aria-labelledby="bookingTitle">
            <button className="bookingClose" type="button" aria-label="Close form" onClick={() => setBookingOpen(false)}><X size={25} /></button>
            <h2 id="bookingTitle">Professional Automation Consultation</h2>
            <p className="bookingIntro">Please provide details about your business needs to facilitate a productive consultation.</p>
            <div className="bookingProgress">
              <div><span>Progress</span><b>{Math.round((bookingStep / 4) * 100)}%</b></div>
              <div className="progressTrack"><span style={{ width: `${(bookingStep / 4) * 100}%` }} /></div>
            </div>
            <form onSubmit={submitBooking}>
              {bookingStep === 1 && (
                <fieldset className="bookingFields">
                  <legend>Select your primary areas of interest: <span>(Required - multi-select allowed)</span></legend>
                  {["Lead generation & sales automation", "Customer support (AI chatbots, auto-replies)", "Internal operations (CRM, tasks, reports)", "Marketing automation (email, social, ads)", "Data integration (APIs, dashboards, sync systems)"].map((item) => (
                    <label className={interests.includes(item) ? "interestOption selected" : "interestOption"} key={item}>
                      <input type="checkbox" checked={interests.includes(item)} onChange={() => toggleInterest(item)} />
                      <span>{item}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              {bookingStep === 2 && (
                <fieldset className="bookingFields">
                  <legend>Tell us about your business</legend>
                  <label className="bookingLabel">Business / organisation name
                    <input required value={booking.business} onChange={(e) => setBooking({ ...booking, business: e.target.value })} placeholder="Your business name" />
                  </label>
                  <label className="bookingLabel">What would you like to improve?
                    <textarea required rows={4} value={booking.details} onChange={(e) => setBooking({ ...booking, details: e.target.value })} placeholder="Describe the task, challenge or process you want to automate..." />
                  </label>
                  <label className="bookingLabel">When would you like to start?
                    <select required value={booking.timeline} onChange={(e) => setBooking({ ...booking, timeline: e.target.value })}>
                      <option value="">Select a timeline</option><option>Immediately</option><option>Within 1 month</option><option>Within 3 months</option><option>Just exploring</option>
                    </select>
                  </label>
                </fieldset>
              )}
              {bookingStep === 3 && (
                <fieldset className="bookingFields">
                  <legend>Your contact details</legend>
                  <label className="bookingLabel">Full name<input required value={booking.name} onChange={(e) => setBooking({ ...booking, name: e.target.value })} placeholder="Your full name" /></label>
                  <label className="bookingLabel">Email address<input type="email" required value={booking.email} onChange={(e) => setBooking({ ...booking, email: e.target.value })} placeholder="name@example.com" /></label>
                  <label className="bookingLabel">Phone / WhatsApp number<input type="tel" required value={booking.phone} onChange={(e) => setBooking({ ...booking, phone: e.target.value })} placeholder="+255..." /></label>
                </fieldset>
              )}
              {bookingStep === 4 && (
                <div className="bookingReview">
                  <h3>Review your request</h3>
                  <p><b>Name:</b> {booking.name}</p><p><b>Business:</b> {booking.business}</p><p><b>Contact:</b> {booking.email} · {booking.phone}</p>
                  <p><b>Interests:</b> {interests.join(", ")}</p><p><b>Needs:</b> {booking.details}</p><p><b>Timeline:</b> {booking.timeline}</p>
                  <small>When you select Send request, WhatsApp will open with these details ready to send.</small>
                </div>
              )}
              <div className="bookingActions">
                {bookingStep > 1 && <button type="button" className="bookingBack" onClick={() => setBookingStep((step) => step - 1)}>Back</button>}
                {bookingStep < 4 ? <button type="button" className="bookingNext" disabled={bookingStep === 1 && interests.length === 0} onClick={() => setBookingStep((step) => step + 1)}>Next</button> : <button type="submit" className="bookingNext">Send request <ArrowUpRight size={18} /></button>}
              </div>
            </form>
          </section>
        </div>
      )}
      <footer>
        <a className="brand" href="#home">
          JUMAA<span>SAID.</span>
        </a>
        <span>© {new Date().getFullYear()} Jumaa Said. Haki zote zimehifadhiwa.</span>
        <a href="#home">Rudi juu ↑</a>
      </footer>
    </main>
  );
}
