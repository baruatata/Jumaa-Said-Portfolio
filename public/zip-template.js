// Focus-slice inspired service gallery: images appear only after a service is selected.
const services = [
  { tags: ["Tovuti", "Booking", "Dashboard"], title: "Utengenezaji wa Tovuti", longDesc: "Tunachambua mahitaji ya biashara yako, tunapanga muundo na uzoefu wa mtumiaji, kisha tunajenga tovuti au mfumo unaofanya kazi kwenye simu na kompyuta. Tunaweza kujumuisha booking, dashibodi za usimamizi, akaunti za wateja, malipo na muunganisho wa huduma nyingine. Tunakupa mfumo unaoweza kukua pamoja na biashara yako.", desc: "Tovuti na mifumo ya biashara inayojengwa kulingana na mahitaji yako.", badge: "Web Development" },
  { tags: ["AI", "Automation", "Integrations"], title: "Uendeshaji wa AI", longDesc: "Tunatengeneza mtiririko wa kazi unaotumia AI na automation kupunguza kazi za kurudia. Tunaweza kuunganisha chatbot za huduma kwa wateja, majibu ya kiotomatiki, uchakataji wa taarifa, arifa za SMS na mifumo unayotumia tayari. Kila automation hupangwa kulingana na mchakato halisi wa biashara yako.", desc: "AI na automation zinazorahisisha kazi na huduma kwa wateja.", badge: "AI Automation" },
  { tags: ["Platforms", "Subscriptions", "eBooks"], title: "Bidhaa za Kidijitali", longDesc: "Tunabuni majukwaa na bidhaa za kidijitali kama maduka ya mtandaoni, mifumo ya usajili, majukwaa ya maudhui, eBooks na programu za huduma. Tunazingatia urahisi wa matumizi, usalama, usimamizi wa akaunti na uwezo wa kuongeza vipengele kadri mahitaji yanavyokua.", desc: "Majukwaa, maduka ya mtandaoni na bidhaa za kidijitali.", badge: "Digital Products" },
  { tags: ["Branding", "Graphics", "Content"], title: "Ubunifu wa Picha", longDesc: "Tunatengeneza utambulisho wa chapa unaoonekana na kukumbukwa. Huduma inajumuisha logo, rangi na mwongozo wa brand, mabango ya matangazo, machapisho ya mitandao ya kijamii, cover za vitabu na nyenzo za kampeni. Tunalinganisha ubunifu na ujumbe, hadhira na malengo ya biashara yako.", desc: "Utambulisho wa chapa, matangazo na michoro ya biashara.", badge: "Creative Design" }
];
let selectedServiceIndex = -1;
const focusServiceList = document.getElementById("focusServiceList");
const focusServiceDetail = document.getElementById("focusServiceDetail");
const servicesSection = document.getElementById("huduma");

function renderScrollService(index) {
  if (index < 0 || index >= services.length || selectedServiceIndex === index) return;
  selectedServiceIndex = index;
  const service = services[index];
  focusServiceList.querySelectorAll(".focus-service-item").forEach((item, i) => {
    item.setAttribute("aria-expanded", String(i === index));
    item.classList.toggle("is-current", i === index);
  });
  document.getElementById("serviceDetailTitle").textContent = service.title;
  document.getElementById("serviceDetailDescription").textContent = service.longDesc;
  focusServiceDetail.hidden = false;
  focusServiceDetail.setAttribute("aria-label", service.title);
}
services.forEach((service, index) => {
  const item = document.createElement("div");
  item.className = "focus-service-item";
  item.setAttribute("aria-expanded", "false");
  item.setAttribute("aria-label", service.title);
  const number = document.createElement("span");
  number.className = "focus-service-number";
  number.textContent = "0" + (index + 1);
  const title = document.createElement("strong");
  title.textContent = service.title;
  const tags = document.createElement("span");
  tags.className = "focus-service-tags";
  tags.textContent = service.tags.join(" · ");
  const arrow = document.createElement("span");
  arrow.className = "focus-service-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  item.append(number, title, tags, arrow);
  focusServiceList.appendChild(item);
});
let serviceScrollTicking = false;
function updateServiceFromScroll() {
  serviceScrollTicking = false;
  if (!servicesSection) return;
  const rect = servicesSection.getBoundingClientRect();
  const scrollableDistance = Math.max(1, servicesSection.offsetHeight - window.innerHeight);
  const progress = Math.min(0.999999, Math.max(0, -rect.top / scrollableDistance));
  const index = Math.min(services.length - 1, Math.floor(progress * services.length));
  renderScrollService(index);
}
function requestServiceScrollUpdate() {
  if (serviceScrollTicking) return;
  serviceScrollTicking = true;
  requestAnimationFrame(updateServiceFromScroll);
}
window.addEventListener("scroll", requestServiceScrollUpdate, { passive: true });
window.addEventListener("resize", requestServiceScrollUpdate);
requestServiceScrollUpdate();
document.getElementById("serviceDetailCta").addEventListener("click", () => {
  if (selectedServiceIndex < 0) return;
  const service = services[selectedServiceIndex];
  openModal(service.title);
  const select = document.getElementById("productionService");
  const match = Array.from(select.options).find(option =>
    (service.title.includes("AI") && option.textContent.includes("AI")) ||
    (service.title.includes("Picha") && option.textContent.includes("Picha")) ||
    (service.title.includes("Bidhaa") && option.textContent.includes("Bidhaa")) ||
    (service.title.includes("Tovuti") && option.textContent.includes("Tovuti"))
  );
  if (match) select.value = match.value || match.textContent;
});

// Dark 3D Peek Carousel (Biashara Tunazofanya Nazo Kazi)
let brands = [];
let peekIndex = 0;
const peekTrack = document.getElementById("peekTrack");
const peekDots = document.getElementById("peekDots");
function updatePeek() {
  const cards = peekTrack.querySelectorAll(".peek-card");
  cards.forEach((card, i) => {
    card.classList.remove("is-orbit-active", "is-orbit-neighbor");
    card.style.transform = "none";
    card.style.opacity = "1";
    card.style.zIndex = "1";
    card.style.filter = "none";
    card.setAttribute("aria-label", brands[i]?.title || "Mradi wa Lumbwa Digital");
  });
}
function renderProjects(items) {
  brands = (items || []).filter(item => item && item.title);
  peekTrack.innerHTML = "";
  peekDots.innerHTML = "";
  if (!brands.length) {
    peekTrack.innerHTML = '<p class="live-empty">Hakuna miradi iliyochapishwa kwa sasa.</p>';
    return;
  }
  brands.forEach((item, i) => {
    const card = document.createElement("div");
    card.className = "peek-card";
    const img = document.createElement("img");
    img.src = item.image_url || "/jumaa-said-hero.jpg";
    img.alt = item.title;
    img.loading = "lazy";
    const overlay = document.createElement("div");
    overlay.className = "peek-overlay";
    const copy = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = item.title;
    const desc = document.createElement("p");
    desc.textContent = item.description || item.category || "Mradi wa Lumbwa Digital";
    copy.append(title, desc);
    const badge = document.createElement("span");
    badge.className = "peek-badge";
    badge.textContent = item.category || "Mradi";
    overlay.append(copy, badge);
    card.append(img, overlay);
    card.addEventListener("click", () => { peekIndex = i; updatePeek(); });
    peekTrack.appendChild(card);
    const dot = document.createElement("button");
    dot.className = "peek-dot";
    dot.setAttribute("aria-label", item.title);
    dot.addEventListener("click", () => { peekIndex = i; updatePeek(); });
    peekDots.appendChild(dot);
  });
  peekIndex = 0;
  updatePeek();
  setupBusinessImageScrollAnimation();
}
let businessScrollDirection = "down";
let businessLastScrollY = window.scrollY;
let businessImageObserver = null;
function setupBusinessImageScrollAnimation() {
  if (!("IntersectionObserver" in window)) return;
  if (businessImageObserver) businessImageObserver.disconnect();
  businessImageObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting && businessScrollDirection === "up") {
        entry.target.classList.remove("image-open");
        void entry.target.offsetWidth;
        entry.target.classList.add("image-open");
      } else if (!entry.isIntersecting && businessScrollDirection === "down") {
        entry.target.classList.remove("image-open");
      }
    });
  }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
  peekTrack.querySelectorAll(".peek-card").forEach(card => businessImageObserver.observe(card));
}
window.addEventListener("scroll", () => {
  const currentY = window.scrollY;
  if (Math.abs(currentY - businessLastScrollY) > 2) {
    businessScrollDirection = currentY < businessLastScrollY ? "up" : "down";
    businessLastScrollY = currentY;
  }
}, { passive: true });
document.getElementById("peekPrev").addEventListener("click", () => {
  if (!brands.length) return;
  peekIndex = (peekIndex - 1 + brands.length) % brands.length;
  updatePeek();
});
document.getElementById("peekNext").addEventListener("click", () => {
  if (!brands.length) return;
  peekIndex = (peekIndex + 1) % brands.length;
  updatePeek();
});
let announcementItems = [];
let announcementIndex = 0;
function renderManagedContent(items) {
  const published = (Array.isArray(items) ? items : []).filter(item => item && item.is_published);
  const bySection = Object.fromEntries(published.map(item => [String(item.section || "").toLowerCase(), item]));
  const home = bySection.home;
  if (home) {
    const heading = document.querySelector(".hero-title");
    const subtitle = document.querySelector(".hero-subtitle");
    const heroImage = document.querySelector(".hero-avatar-circle img");
    if (home.title && heading) heading.textContent = home.title;
    if (home.body && subtitle) subtitle.textContent = home.body;
    if (home.image_url && heroImage) heroImage.src = home.image_url;
  }
  const about = bySection.about;
  if (about) {
    const heading = document.querySelector(".community-copy .section-title");
    const body = document.querySelector(".community-copy > p");
    const image = document.querySelector(".community-images .comm-img-tall img");
    if (about.title && heading) heading.textContent = about.title;
    if (about.body && body) body.textContent = about.body;
    if (about.image_url && image) image.src = about.image_url;
  }
  const serviceContent = bySection.services;
  if (serviceContent) {
    const heading = document.querySelector("#huduma .section-title");
    if (serviceContent.title && heading) heading.textContent = serviceContent.title;
    if (serviceContent.body && focusServiceDetail) {
      const intro = document.createElement("p");
      intro.className = "managed-section-intro";
      intro.textContent = serviceContent.body;
      const oldIntro = document.querySelector("#huduma .managed-section-intro");
      if (oldIntro) oldIntro.replaceWith(intro);
      else heading?.insertAdjacentElement("afterend", intro);
    }
  }
  const contact = bySection.contact;
  if (contact) {
    const footer = document.querySelector(".footer-sub");
    if (contact.body && footer) footer.textContent = contact.body;
  }
}
function renderAnnouncements(items) {
  const root = document.getElementById("liveAnnouncements");
  if (!root) return;
  announcementItems = Array.isArray(items) ? items : [];
  announcementIndex = 0;
  root.innerHTML = "";
  if (!announcementItems.length) { root.innerHTML = '<p class="live-empty">Hakuna tangazo jipya kwa sasa.</p>'; return; }

  const viewport = document.createElement("div");
  viewport.className = "announcement-carousel-viewport";
  viewport.tabIndex = 0;
  viewport.setAttribute("role", "region");
  viewport.setAttribute("aria-roledescription", "carousel");
  viewport.setAttribute("aria-label", "Matangazo ya Lumbwa Digital");
  const track = document.createElement("div");
  track.className = "announcement-carousel-track";

  announcementItems.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "live-announcement-card";
    card.tabIndex = 0;
    card.setAttribute("role", "group");
    card.setAttribute("aria-roledescription", "slide");
    card.setAttribute("aria-label", (index + 1) + " kati ya " + announcementItems.length);

    const media = document.createElement("div");
    media.className = "announcement-media";
    const img = document.createElement("img");
    img.src = item.image_url || "/jumaa-said-hero.jpg";
    img.alt = item.title || "Tangazo la Lumbwa Digital";
    img.loading = "lazy";
    media.appendChild(img);

    const copy = document.createElement("div");
    copy.className = "announcement-copy";
    const eyebrow = document.createElement("span");
    eyebrow.className = "announcement-eyebrow";
    eyebrow.textContent = item.category || "LUMBWA DIGITAL";
    const title = document.createElement("h3");
    title.textContent = item.title || "Tangazo";
    const body = document.createElement("p");
    body.textContent = item.body || "Taarifa kutoka Lumbwa Digital.";
    copy.append(eyebrow, title, body);

    const href = typeof item.link_url === "string" ? item.link_url : (typeof item.url === "string" ? item.url : "");
    if (href && /^(https?:|\/|#)/i.test(href)) {
      const cta = document.createElement("a");
      cta.className = "announcement-cta";
      cta.href = href;
      cta.textContent = item.button_label || item.cta_label || "Soma zaidi";
      if (/^https?:/i.test(href)) { cta.target = "_blank"; cta.rel = "noopener noreferrer"; }
      copy.appendChild(cta);
    }
    card.append(media, copy);
    card.addEventListener("click", event => {
      if (event.target.closest("a")) return;
      setAnnouncement(index);
    });
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setAnnouncement(index); }
    });
    track.appendChild(card);
  });

  viewport.appendChild(track);
  const controls = document.createElement("div");
  controls.className = "announcement-carousel-controls";
  const prev = document.createElement("button");
  prev.type = "button"; prev.className = "announcement-arrow";
  prev.textContent = "←"; prev.setAttribute("aria-label", "Tangazo lililopita");
  const dots = document.createElement("div");
  dots.className = "announcement-dots";
  dots.setAttribute("role", "group"); dots.setAttribute("aria-label", "Chagua tangazo");
  const count = document.createElement("span");
  count.className = "announcement-count";
  const next = document.createElement("button");
  next.type = "button"; next.className = "announcement-arrow";
  next.textContent = "→"; next.setAttribute("aria-label", "Tangazo linalofuata");
  announcementItems.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button"; dot.className = "announcement-dot";
    dot.setAttribute("aria-label", "Nenda tangazo " + (i + 1));
    dot.addEventListener("click", () => setAnnouncement(i));
    dots.appendChild(dot);
  });
  controls.append(prev, dots, count, next);
  root.append(viewport, controls);

  function setAnnouncement(index) {
    announcementIndex = Math.max(0, Math.min(announcementItems.length - 1, index));
    update();
  }
  function update() {
    const cards = Array.from(track.children);
    cards.forEach((card, i) => {
      const distance = i - announcementIndex;
      card.classList.toggle("is-centered", distance === 0);
      card.classList.toggle("is-neighbor", Math.abs(distance) === 1);
      card.classList.toggle("is-hidden-side", Math.abs(distance) > 1);
      card.setAttribute("aria-hidden", String(Math.abs(distance) > 1));
      if (Math.abs(distance) > 1) card.tabIndex = -1; else card.tabIndex = 0;
    });
    const first = cards[0];
    const gap = parseFloat(getComputedStyle(track).gap) || 0;
    const cardWidth = first ? first.getBoundingClientRect().width : 0;
    const offset = viewport.clientWidth / 2 - cardWidth / 2 - announcementIndex * (cardWidth + gap);
    track.style.transform = "translate3d(" + offset + "px,0,0)";
    count.textContent = String(announcementIndex + 1).padStart(2, "0") + " / " + String(announcementItems.length).padStart(2, "0");
    prev.disabled = announcementIndex === 0;
    next.disabled = announcementIndex === announcementItems.length - 1;
    dots.querySelectorAll(".announcement-dot").forEach((dot, i) => {
      dot.classList.toggle("is-active", i === announcementIndex);
      dot.setAttribute("aria-current", i === announcementIndex ? "true" : "false");
    });
  }
  prev.addEventListener("click", () => setAnnouncement(announcementIndex - 1));
  next.addEventListener("click", () => setAnnouncement(announcementIndex + 1));
  viewport.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") { event.preventDefault(); setAnnouncement(announcementIndex - 1); }
    if (event.key === "ArrowRight") { event.preventDefault(); setAnnouncement(announcementIndex + 1); }
    if (event.key === "Home") { event.preventDefault(); setAnnouncement(0); }
    if (event.key === "End") { event.preventDefault(); setAnnouncement(announcementItems.length - 1); }
  });

  let pointerStart = null;
  viewport.addEventListener("pointerdown", event => {
    if (event.target.closest("a,button")) return;
    pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
    viewport.setPointerCapture?.(event.pointerId);
  });
  viewport.addEventListener("pointerup", event => {
    if (!pointerStart) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.15) setAnnouncement(announcementIndex + (dx < 0 ? 1 : -1));
    pointerStart = null;
  });
  viewport.addEventListener("pointercancel", () => { pointerStart = null; });
  window.addEventListener("resize", update, { passive: true });
  update();
}
async function loadWebsiteData() {
  try {
    const endpoints = ["/api/public/projects", "/api/public/announcements", "/api/public/content"];
    const responses = await Promise.all(endpoints.map(url => fetch(url, { cache: "no-store" })));
    const failed = responses.find(response => !response.ok);
    if (failed) throw new Error("Website data endpoint returned " + failed.status);
    const [projects, announcements, content] = await Promise.all(responses.map(response => response.json()));
    renderProjects(Array.isArray(projects.items) ? projects.items : []);
    renderAnnouncements(Array.isArray(announcements.items) ? announcements.items : []);
    renderManagedContent(Array.isArray(content.items) ? content.items : []);
  } catch (error) {
    console.error("Could not load website data:", error);
    const root = document.getElementById("liveAnnouncements");
    if (root) root.innerHTML = '<p class="live-empty">Taarifa za website hazijapatikana kwa sasa.</p>';
    peekTrack.innerHTML = '<p class="live-empty">Miradi haijapatikana kwa sasa.</p>';
  }
}
loadWebsiteData();

// Activate the Orbit 360 floating image motion only while Kazi Zetu is visible.
const projectsSection = document.querySelector(".dark-showcase");
if (projectsSection && "IntersectionObserver" in window) {
  const projectsOrbitObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      projectsSection.classList.toggle("projects-orbit-active", entry.isIntersecting);
    });
  }, { threshold: 0.18 });
  projectsOrbitObserver.observe(projectsSection);
}


// Start the 3D announcement image orbit only while the announcement section is in view.
const announcementSection = document.getElementById("matangazo");
if (announcementSection && "IntersectionObserver" in window) {
  const announcementMotionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      announcementSection.classList.toggle("announcements-in-view", entry.isIntersecting);
    });
  }, { threshold: 0.22 });
  announcementMotionObserver.observe(announcementSection);
}


// Modal Logic
const modal = document.getElementById("contactModal");
const formStatus = document.getElementById("formStatus");
function openModal(pkg = "") { const serviceSelect = document.getElementById("productionService"); if (serviceSelect) { const match = Array.from(serviceSelect.options).find(o => o.textContent === pkg || (pkg.includes("AI") && o.textContent.includes("AI")) || (pkg.includes("Picha") && o.textContent.includes("Picha")) || (pkg.includes("Bidhaa") && o.textContent.includes("Bidhaa")) || (pkg.includes("Tovuti") && o.textContent.includes("Tovuti"))); serviceSelect.value = match ? match.value : ""; } formStatus.textContent = ""; modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); }
function closeModal() { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); }
document.querySelectorAll("[data-open-modal]").forEach(btn => { btn.addEventListener("click", () => openModal(btn.dataset.openModal)); });
document.getElementById("closeModal").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
document.getElementById("contactForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.currentTarget, button = form.querySelector('button[type="submit"]');
  formStatus.textContent = "Tafadhali subiri...";
  button.disabled = true;
  try {
    const response = await fetch("/api/production-book-call", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
      name: document.getElementById("productionName").value,
      email: document.getElementById("productionEmail").value,
      phone: document.getElementById("productionPhone").value,
      service: document.getElementById("productionService").value,
      message: document.getElementById("productionMessage").value
    })});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Imeshindikana kutuma ombi.");
    form.reset(); formStatus.textContent = "Asante! Ombi lako limepokelewa. Timu ya Lumbwa Digital itawasiliana nawe hivi karibuni.";
  } catch (error) { formStatus.textContent = error.message || "Imeshindikana kutuma ombi. Jaribu tena."; }
  finally { button.disabled = false; }
});

const menuToggle = document.getElementById("menuToggleBtn");
const menuDrawer = document.getElementById("navDrawer");
let menuCloseTimer = null;
if (menuDrawer && menuDrawer.parentElement !== document.body) document.body.appendChild(menuDrawer);
function setMenuOpen(open) {
  if (!menuToggle || !menuDrawer) return;
  window.clearTimeout(menuCloseTimer);
  const rect=menuToggle.getBoundingClientRect();
  menuDrawer.style.setProperty("--inset-origin-y",(rect.top+rect.height/2)+"px");
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Funga menyu" : "Fungua menyu");
  menuDrawer.setAttribute("aria-hidden", String(!open));
  document.body.classList.toggle("menu-overlay-open", open);
  if (open) {
    menuDrawer.hidden = false;
    requestAnimationFrame(() => menuDrawer.classList.add("is-visible"));
  } else {
    menuDrawer.classList.remove("is-visible");
    menuCloseTimer = window.setTimeout(() => { menuDrawer.hidden = true; }, 520);
  }
}
menuToggle?.addEventListener("click", () => {
  setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
});
menuDrawer?.addEventListener("click", event => {
  if (event.target === menuDrawer) setMenuOpen(false);
});
menuDrawer?.querySelectorAll("a,button").forEach((link, index) => {
  link.style.setProperty("--menu-item-index", String(index));
  link.addEventListener("click", () => setMenuOpen(false));
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menuToggle?.getAttribute("aria-expanded") === "true") setMenuOpen(false);
});


(function setupScrollReveal(){
 const targets=document.querySelectorAll("main section:not(#huduma) .section-head, main section:not(#huduma) .container > :not(.section-head), .price-card, .community-copy, .black-cta, .founder-quote");
 targets.forEach((el,i)=>{el.classList.add("scroll-reveal");el.style.setProperty("--reveal-delay",((i%4)*85)+"ms");});
 if(!("IntersectionObserver" in window)){targets.forEach(el=>el.classList.add("is-visible"));return;}
 const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("is-visible");observer.unobserve(entry.target);}});},{threshold:.12,rootMargin:"0px 0px -5% 0px"});
 targets.forEach(el=>observer.observe(el));
})();


/* Wheel navigation: preview the first image from the destination section. */
const wheelPreview = document.getElementById("wheelPreviewImage");
menuDrawer?.querySelectorAll("[data-wheel-preview]").forEach(link => {
  const showPreview = () => {
    if (!wheelPreview) return;
    const href = link.getAttribute("href") || "";
    let preview = "/jumaa-said-hero.jpg";
    if (href.startsWith("#")) {
      const section = document.querySelector(href);
      const image = section?.querySelector("img");
      if (image?.getAttribute("src")) preview = image.getAttribute("src");
    }
    wheelPreview.src = preview;
    menuDrawer.querySelectorAll("[data-wheel-preview]").forEach(item => item.classList.toggle("is-active", item === link));
  };
  link.addEventListener("mouseenter", showPreview);
  link.addEventListener("focus", showPreview);
});


/* Iris fullscreen menu: section-linked image preview and origin reveal. */
(function initIrisMenu(){
 const drawer=document.getElementById("navDrawer");
 const toggle=document.getElementById("menuToggleBtn");
 const preview=document.getElementById("irisPreviewImage");
 const caption=document.getElementById("irisImageCaption");
 if(!drawer||!toggle)return;
 const links=[...drawer.querySelectorAll("[data-iris-link]")];
 const setPreview=link=>{
   const href=link.getAttribute("href")||"";
   const target=href.startsWith("#")?document.querySelector(href):null;
   const image=target?.querySelector("img");
   const src=image?.currentSrc||image?.getAttribute("src")||"/jumaa-said-hero.jpg";
   if(preview&&preview.getAttribute("src")!==src){
     preview.classList.remove("iris-image-enter");
     preview.src=src;
     void preview.offsetWidth;
     preview.classList.add("iris-image-enter");
   }
   if(caption)caption.textContent=(link.textContent||"LUMBWA DIGITAL").replace(/\s+/g," ").trim().toUpperCase();
   links.forEach(item=>item.classList.toggle("is-active",item===link));
 };
 links.forEach(link=>{
   link.addEventListener("mouseenter",()=>setPreview(link));
   link.addEventListener("focus",()=>setPreview(link));
   link.addEventListener("touchstart",()=>setPreview(link),{passive:true});
 });
 if(links[0])setPreview(links[0]);
 const originalSetMenuOpen=window.setMenuOpen;
})();

/* HoverFlex FAQ: reveal the answer and its contextual image on hover, focus or tap. */
(function initHoverFlexFaq(){
 const root=document.getElementById("hoverFlexFaq");
 const image=document.getElementById("hoverFlexFaqImage");
 if(!root||!image)return;
 const items=[...root.querySelectorAll("[data-faq-item]")];
 const activate=item=>{
   items.forEach(entry=>{
     const active=entry===item;
     entry.classList.toggle("is-active",active);
     const button=entry.querySelector("button");
     if(button)button.setAttribute("aria-expanded",String(active));
   });
   const next=item.getAttribute("data-image");
   if(next&&image.getAttribute("src")!==next){
     image.style.opacity="0.25";
     window.setTimeout(()=>{image.src=next;image.onload=()=>{image.style.opacity="1"};},140);
   }
 };
 items.forEach(item=>{
   item.addEventListener("mouseenter",()=>activate(item));
   item.addEventListener("focusin",()=>activate(item));
   item.querySelector("button")?.addEventListener("click",()=>activate(item));
 });
})();
