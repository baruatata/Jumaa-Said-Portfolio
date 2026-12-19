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
            <p>Tuongee kuhusu wazo lako, biashara au mradi wa kidijitali.</p>
            <a
              className="btn"
              href="https://wa.me/255717001506?text=Habari%20Jumaa%2C%20ningependa%20kupanga%20mazungumzo%20kuhusu%20mradi"
              target="_blank"
              rel="noreferrer"
            >
              Book a call <ArrowUpRight size={18} />
            </a>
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
