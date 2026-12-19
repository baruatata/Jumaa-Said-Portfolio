"use client";
import { useEffect, useState } from "react";
import { Menu, X, ArrowUpRight, Workflow, Smartphone, Palette, Mail, CheckCircle2, Layers3, Zap, ShieldCheck, Globe2, ChevronDown } from "lucide-react";

const services = [
  { title: "Websites & Platforms", text: "Tovuti za kisasa na mifumo ya kidijitali inayorahisisha kazi za biashara.", Icon: Globe2 },
  { title: "AI & Automation", text: "Suluhisho janja na workflows zinazopunguza kazi za mikono na kuongeza ufanisi.", Icon: Workflow },
  { title: "Apps & Digital Products", text: "Kutengeneza apps na bidhaa za kidijitali zinazotatua changamoto halisi.", Icon: Smartphone },
  { title: "Brand & Creative Design", text: "Muonekano wa chapa, graphics na mawasiliano yanayoacha taswira nzuri.", Icon: Palette },
];
const process = [
  ["01", "Tuelewe hitaji", "Tunazungumza kuhusu lengo lako, changamoto na matokeo unayotaka kufikia."],
  ["02", "Panga suluhisho", "Tunatengeneza mpango na muundo unaoendana na biashara au wazo lako."],
  ["03", "Jenga na kukabidhi", "Tunajenga, tunajaribu na kukukabidhi suluhisho lililo tayari kutumika."],
];
const outcomes = [
  ["Ufanisi zaidi", "Mifumo inayorahisisha kazi na kupunguza hatua zinazofanywa kwa mikono.", Zap],
  ["Uzoefu bora", "Tovuti na bidhaa zinazompa mtumiaji njia rahisi ya kupata anachohitaji.", Layers3],
  ["Usalama na uthabiti", "Tunazingatia ubora wa utekelezaji, ulinzi na matumizi ya muda mrefu.", ShieldCheck],
  ["Ukuaji wa kidijitali", "Suluhisho zinazosaidia biashara kufikia wateja na fursa zaidi.", Globe2],
] as const;
const faqs = [
  ["Lumbwa Digital inatoa huduma gani?", "Tunatoa huduma za utengenezaji wa website, mifumo ya biashara, apps, AI automation na ubunifu wa kidijitali."],
  ["Je, mnaweza kutengeneza mfumo kulingana na mahitaji yangu?", "Ndiyo. Tunaanza kwa kuelewa changamoto na mahitaji yako, kisha tunapanga na kujenga suluhisho linalokufaa."],
  ["Mradi huchukua muda gani?", "Muda hutegemea ukubwa na mahitaji ya mradi. Baada ya kujadili mahitaji, tunakupa makadirio ya muda."],
  ["Ninaanzaje kufanya kazi nanyi?", "Tuma ujumbe kupitia barua pepe au wasiliana nasi ili tuzungumzie wazo na hatua zinazofuata."],
];
const integrations = ["Next.js", "React", "Supabase", "Neon", "Vercel", "GitHub", "AI Tools", "Automation"];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [cms, setCms] = useState<any>(null);
  useEffect(() => {
    fetch("/api/public/content").then(r => r.ok ? r.json() : null).then(setCms).catch(() => {});
    const nodes = [...document.querySelectorAll(".reveal")];
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, []);
  const projects = cms?.projects?.length ? cms.projects : [
    { title: "MakaziFlow", description: "Mfumo wa kusimamia nyumba, wapangaji na malipo.", project_url: "https://makaziflow.vercel.app" },
    { title: "Youflix Tanzania", description: "Jukwaa la maudhui ya video na burudani.", project_url: "https://youflixtz.vercel.app" },
    { title: "Maarifabooks", description: "Duka la vitabu vya kidijitali.", project_url: "https://maarifabooks.vercel.app" },
  ];
  return <main className="site">
    <header className="site-header">
      <a className="brand" href="#home">LUMBWA<span> DIGITAL</span><small>JUMAA SAID</small></a>
      <nav className={menuOpen ? "nav open" : "nav"}>{[["Home","home"],["Kuhusu","about"],["Huduma","services"],["Mchakato","process"],["Miradi","projects"],["Mawasiliano","contact"]].map(([label,id]) => <a key={id} href={"#"+id} onClick={() => setMenuOpen(false)}>{label}</a>)}</nav>
      <a className="header-cta" href="#contact">Tuanze kazi <ArrowUpRight size={16}/></a>
      <button className="menu-toggle" aria-label="Fungua menyu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X/> : <Menu/>}</button>
    </header>

    <section id="home" className="hero">
      <div className="hero-orb orb-one"/><div className="hero-orb orb-two"/>
      <div className="hero-inner">
        <div className="hero-copy">
          <div className="eyebrow"><span/> LUMBWA DIGITAL · TANZANIA</div>
          <p className="intro">Habari, mimi ni Jumaa Said.</p>
          <h1>Ninajenga <em>uzoefu wa kidijitali</em> unaoleta matokeo.</h1>
          <p className="hero-lead">{cms?.content?.home?.body || "Ninaunganisha teknolojia, ubunifu na mifumo janja kusaidia watu na biashara kufanya zaidi kwa njia rahisi."}</p>
          <div className="hero-actions"><a className="btn-primary" href="#contact">Anza mradi wako <ArrowUpRight size={18}/></a><a className="text-link" href="#projects">Tazama kazi zangu <ArrowUpRight size={16}/></a></div>
          <div className="hero-note"><span className="status-dot"/> Napokea miradi mipya</div>
        </div>
        <div className="hero-visual" aria-label="Muundo wa kidijitali wa Lumbwa Digital"><div className="visual-frame"><div className="visual-top"><span/><span/><span/><b>LUMBWA / DIGITAL</b></div><div className="visual-content"><div className="visual-mark">LD<span>.</span></div><div className="visual-lines"><i/><i/><i/></div><div className="visual-grid"><b/><b/><b/><b/></div><div className="visual-caption">IDEAS INTO DIGITAL REALITY</div></div></div><div className="floating-tag tag-a"><Zap size={16}/> Smart solutions</div><div className="floating-tag tag-b"><CheckCircle2 size={16}/> Built with purpose</div></div>
      </div>
      <a className="scroll-hint" href="#about">SHUKA CHINI <span>↓</span></a>
    </section>

    <section id="about" className="section about-section">
      <div className="section-kicker reveal">01 <span/> KUHUSU SISI</div>
      <div className="about-grid"><div><h2 className="section-title reveal">{cms?.content?.about?.title || <>Teknolojia yenye <em>ubunifu na kusudi.</em></>}</h2></div><div className="about-copy reveal"><p>{cms?.content?.about?.body || "Mimi ni Jumaa Said, mwanzilishi wa Lumbwa Digital. Ninajikita katika kujenga tovuti, mifumo na bidhaa za kidijitali zinazotatua changamoto na kuleta thamani kwa watumiaji."}</p><p>Tunachanganya uelewa wa mahitaji ya mtumiaji na teknolojia za kisasa ili kugeuza mawazo kuwa suluhisho linaloweza kutumika.</p><a className="inline-link" href="#contact">Fahamu zaidi <ArrowUpRight size={16}/></a></div></div>
    </section>

    <section id="services" className="section services-section">
      <div className="section-kicker reveal">02 <span/> TUNACHOFANYA</div>
      <div className="section-heading"><h2 className="section-title reveal">Suluhisho zilizojengwa <em>kwa ajili ya kesho.</em></h2><p className="section-description reveal">Kutoka wazo hadi mfumo unaofanya kazi, tunakusaidia kutumia teknolojia kwa vitendo.</p></div>
      <div className="service-grid">{services.map(({title,text,Icon},i)=><article className="service-card reveal" key={title}><div className="card-index">0{i+1}</div><div className="service-icon"><Icon size={23}/></div><h3>{title}</h3><p>{text}</p><a href="#contact" aria-label={"Ulizia "+title}><ArrowUpRight size={18}/></a></article>)}</div>
    </section>

    <section id="process" className="section process-section">
      <div className="section-kicker reveal">03 <span/> NAMNA TUNAVYOFANYA KAZI</div>
      <div className="process-grid"><div><h2 className="section-title reveal">Mchakato rahisi, <em>matokeo bora.</em></h2><p className="section-description reveal">Kila mradi unaanza kwa kusikiliza, kupanga na kutekeleza kwa umakini.</p><a className="btn-primary" href="#contact">Wasiliana nasi <ArrowUpRight size={18}/></a></div><div className="steps">{process.map(([n,t,d])=><article className="step reveal" key={n}><span>{n}</span><div><h3>{t}</h3><p>{d}</p></div><ArrowUpRight size={18}/></article>)}</div></div>
    </section>

    <section className="section outcomes-section">
      <div className="section-kicker reveal">04 <span/> THAMANI TUNAYOLETEA</div>
      <div className="section-heading"><h2 className="section-title reveal">Matokeo <em>yanayoonekana.</em></h2><p className="section-description reveal">Lengo si kutengeneza kitu kinachoonekana kizuri pekee, bali suluhisho linalofanya kazi.</p></div>
      <div className="outcome-grid">{outcomes.map(([t,d,Icon])=><article className="outcome-card reveal" key={t as string}><Icon size={22}/><h3>{t as string}</h3><p>{d as string}</p></article>)}</div>
    </section>

    <section id="projects" className="section projects-section">
      <div className="section-kicker reveal">05 <span/> KAZI ZILIZOCHAGULIWA</div>
      <div className="section-heading"><h2 className="section-title reveal">Miradi yenye <em>maana.</em></h2><p className="section-description reveal">Baadhi ya bidhaa na mifumo ya kidijitali tuliyofanyia kazi.</p></div>
      <div className="project-list">{projects.map((project:any,i:number)=><a className="project-row reveal" href={project.project_url || "#projects"} target={project.project_url ? "_blank" : undefined} rel="noreferrer" key={project.id || project.title}><span className="project-number">0{i+1}</span><div><h3>{project.title}</h3><p>{project.description || project.body}</p></div><span className="project-arrow"><ArrowUpRight size={22}/></span></a>)}</div>
      <a className="inline-link all-projects" href="#contact">Una mradi? Tuongee <ArrowUpRight size={16}/></a>
    </section>

    <section className="section integrations-section">
      <div className="section-kicker reveal">06 <span/> TEKNOLOJIA</div><h2 className="section-title reveal">Zana zinazowezesha <em>mawazo kuwa halisi.</em></h2><p className="section-description reveal">Tunatumia teknolojia za kisasa kuchagua suluhisho linalofaa kila mradi.</p>
      <div className="integration-list reveal">{integrations.map(x=><span key={x}>{x}</span>)}</div>
    </section>

    <section className="section faq-section">
      <div className="section-kicker reveal">07 <span/> MASWALI YA MARA KWA MARA</div><div className="faq-grid"><h2 className="section-title reveal">Ungependa <em>kujua nini?</em></h2><div className="faq-list">{faqs.map(([q,a])=><details className="faq-item reveal" key={q}><summary>{q}<ChevronDown size={18}/></summary><p>{a}</p></details>)}</div></div>
    </section>

    {cms?.announcements?.[0] && <section className="announcement-section"><div><small>TAARIFA</small><h2>{cms.announcements[0].title}</h2><p>{cms.announcements[0].body}</p></div></section>}

    <section id="contact" className="contact-section"><div className="contact-glow"/><div className="section-kicker reveal">08 <span/> HATUA INAYOFUATA</div><div className="contact-content"><h2 className="reveal">Tujenge kitu <em>chenye maana.</em></h2><p className="reveal">Una wazo, changamoto au mradi unaotaka kuanza? Tuko tayari kusikiliza na kupanga hatua inayofuata.</p><a className="btn-primary reveal" href="mailto:baruatata@proton.me">Anza mazungumzo <ArrowUpRight size={18}/></a></div></section>

    <footer className="site-footer"><a className="brand" href="#home">LUMBWA<span> DIGITAL</span><small>JUMAA SAID</small></a><p>Teknolojia. Ubunifu. Matokeo.</p><a href="mailto:baruatata@proton.me"><Mail size={15}/> baruatata@proton.me</a><span>© {new Date().getFullYear()} Lumbwa Digital. Haki zote zimehifadhiwa.</span><a href="#home">Rudi juu ↑</a></footer>
  </main>;
}
