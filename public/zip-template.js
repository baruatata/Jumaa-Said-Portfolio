// Services Carousel (Huduma Zetu)
const services = [
  { tags: ["Tovuti", "Booking", "Dashboard"], title: "Utengenezaji wa Tovuti", longDesc: "Tunachambua mahitaji ya biashara yako, tunapanga muundo na uzoefu wa mtumiaji, kisha tunajenga tovuti au mfumo unaofanya kazi kwenye simu na kompyuta. Tunaweza kujumuisha booking, dashibodi za usimamizi, akaunti za wateja, malipo na muunganisho wa huduma nyingine. Tunakupa mfumo unaoweza kukua pamoja na biashara yako.", desc: "Tunatengeneza tovuti za kisasa zinazofanya kazi vizuri kwenye simu na kompyuta, pamoja na mifumo maalumu ya biashara kama booking, usimamizi wa wateja na dashboards. Kila mfumo hujengwa kulingana na mahitaji ya biashara yako.", badge: "Web Development", img: "https://frank-silva-techfolio.netlify.app/static/media/slide1.ed5c00e9.jpeg", alt: "Laptop na skrini yenye msimbo wa kutengeneza tovuti" },
  { tags: ["AI", "Automation", "Integrations"], title: "Uendeshaji wa AI", longDesc: "Tunatengeneza mtiririko wa kazi unaotumia AI na automation kupunguza kazi za kurudia. Tunaweza kuunganisha chatbot za huduma kwa wateja, majibu ya kiotomatiki, uchakataji wa taarifa, arifa za SMS na mifumo unayotumia tayari. Kila automation hupangwa kulingana na mchakato halisi wa biashara yako.", desc: "Tunaunganisha zana za AI na mifumo ya biashara ili kurahisisha kazi zinazojirudia, kujibu wateja, kuchakata taarifa na kuunganisha programu tofauti. Lengo letu ni kuokoa muda, kupunguza makosa na kuongeza ufanisi.", badge: "AI Automation", img: "https://www.opennetcloud.co/_next/image?q=75&url=%2Fimgs%2Fimg-Artificial+Intelligence+Systems.jpg&w=1080", alt: "Dashibodi ya AI automation na miundombinu ya seva" },
  { tags: ["Platforms", "Subscriptions", "eBooks"], title: "Bidhaa za Kidijitali", longDesc: "Tunabuni majukwaa na bidhaa za kidijitali kama maduka ya mtandaoni, mifumo ya usajili, majukwaa ya maudhui, eBooks na programu za huduma. Tunazingatia urahisi wa matumizi, usalama, usimamizi wa akaunti na uwezo wa kuongeza vipengele kadri mahitaji yanavyokua.", desc: "Tunabuni na kutengeneza bidhaa za kidijitali kama majukwaa ya mtandaoni, mifumo ya usajili, maduka ya kidijitali na programu zinazorahisisha huduma kwa wateja. Bidhaa zetu huzingatia matumizi rahisi na ukuaji wa biashara.", badge: "Digital Products", img: "https://dgtlinnovations.in/uploads/industries/1773391027_banner.png", alt: "Mfumo wa biashara ya mtandaoni kwenye kompyuta na vifaa vya mkononi" },
  { tags: ["Branding", "Graphics", "Content"], title: "Ubunifu wa Picha", longDesc: "Tunatengeneza utambulisho wa chapa unaoonekana na kukumbukwa. Huduma inajumuisha logo, rangi na mwongozo wa brand, mabango ya matangazo, machapisho ya mitandao ya kijamii, cover za vitabu na nyenzo za kampeni. Tunalinganisha ubunifu na ujumbe, hadhira na malengo ya biashara yako.", desc: "Tunatengeneza utambulisho wa chapa na maudhui ya picha yanayoifanya biashara ionekane kitaalamu. Huduma hii inajumuisha ubunifu wa logo, michoro ya matangazo, picha za mitandao ya kijamii na nyenzo nyingine za mawasiliano.", badge: "Creative Design", img: "https://www.adobe.com/express/learn/blog/media_184b42cafd1121adc5762d8ff44af1979a1e09eaf.png?format=pjpg&optimize=medium&width=1200", alt: "Wabunifu wakipanga rangi na michoro ya utambulisho wa chapa" }
];
let svcIndex = 0;
function renderService() {
  const s = services[svcIndex];
  document.getElementById("svcTags").innerHTML = s.tags.map(t => `<span>${t}</span>`).join("");
  document.getElementById("svcTitle").textContent = s.title;
  document.getElementById("svcDesc").textContent = s.desc;
  document.getElementById("svcBadge").textContent = s.badge;
  const img = document.getElementById("svcImg");
  img.src = s.img;
  img.alt = s.alt;
  img.onerror = () => { img.src = "https://placehold.co/700x520/111111/94F500?text=" + encodeURIComponent(s.title); };
}
document.getElementById("svcPrev").addEventListener("click", () => { svcIndex = (svcIndex - 1 + services.length) % services.length; renderService(); });
document.getElementById("svcNext").addEventListener("click", () => { svcIndex = (svcIndex + 1) % services.length; renderService(); });
document.getElementById("svcCta").addEventListener("click", () => {
  const s = services[svcIndex], panel = document.getElementById("serviceDetailPanel");
  document.getElementById("serviceDetailTitle").textContent = s.title;
  document.getElementById("serviceDetailDescription").textContent = s.longDesc;
  const detailImg = document.getElementById("serviceDetailImg"); detailImg.src = s.img; detailImg.alt = s.alt;
  panel.hidden = false; panel.scrollIntoView({ behavior: "smooth", block: "start" });
  document.getElementById("serviceDetailCta").onclick = () => {
    openModal(s.title);
    const option = Array.from(document.getElementById("productionService").options).find(o => o.textContent.toLowerCase().includes(s.title.toLowerCase().split(" ")[0]) || (s.title.includes("AI") && o.textContent.includes("AI")) || (s.title.includes("Picha") && o.textContent.includes("Picha")) || (s.title.includes("Bidhaa") && o.textContent.includes("Bidhaa")));
    if (option) document.getElementById("productionService").value = option.value || option.textContent;
  };
});
renderService();

// Dark 3D Peek Carousel (Biashara Tunazofanya Nazo Kazi)
let brands = [];
let peekIndex = 0;
const peekTrack = document.getElementById("peekTrack");
const peekDots = document.getElementById("peekDots");
function updatePeek() {
  const cards = peekTrack.querySelectorAll(".peek-card");
  const dots = peekDots.querySelectorAll(".peek-dot");
  const n = brands.length;
  if (!n) return;
  cards.forEach((c, i) => {
    let d = i - peekIndex;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    if (d === 0) { c.style.transform = "translateX(0) scale(1)"; c.style.opacity = "1"; c.style.zIndex = "3"; c.style.filter = "none"; }
    else if (Math.abs(d) === 1) { c.style.transform = `translateX(${d * 290}px) scale(0.84)`; c.style.opacity = "0.55"; c.style.zIndex = "2"; c.style.filter = "brightness(0.75)"; }
    else { c.style.transform = `translateX(${d * 420}px) scale(0.7)`; c.style.opacity = "0"; c.style.zIndex = "1"; }
  });
  dots.forEach((dot, i) => dot.classList.toggle("active", i === peekIndex));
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
}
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
function renderAnnouncements(items) {
  const root = document.getElementById("liveAnnouncements");
  if (!root) return;
  root.innerHTML = "";
  if (!items || !items.length) {
    root.innerHTML = '<p class="live-empty">Hakuna tangazo jipya kwa sasa.</p>';
    return;
  }
  items.forEach(item => {
    const card = document.createElement("article");
    card.className = "live-announcement-card";
    const img = document.createElement("img");
    img.src = item.image_url || "/jumaa-said-hero.jpg";
    img.alt = item.title || "Tangazo la Lumbwa Digital";
    img.loading = "lazy";
    const copy = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = item.title || "Tangazo";
    const body = document.createElement("p");
    body.textContent = item.body || "Taarifa kutoka Lumbwa Digital.";
    copy.append(title, body);
    card.append(img, copy);
    root.appendChild(card);
  });
}
async function loadProductionData() {
  try {
    const response = await fetch("/api/preview-data", { cache: "no-store" });
    if (!response.ok) throw new Error("Production data endpoint returned " + response.status);
    const data = await response.json();
    renderProjects(data.projects);
    renderAnnouncements(data.announcements);
  } catch (error) {
    console.error("Could not load live production data:", error);
    const root = document.getElementById("liveAnnouncements");
    if (root) root.innerHTML = '<p class="live-empty">Taarifa za production hazijapatikana kwa sasa.</p>';
    peekTrack.innerHTML = '<p class="live-empty">Miradi ya production haijapatikana kwa sasa.</p>';
  }
}
loadProductionData();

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
menuToggle?.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Fungua menyu" : "Funga menyu");
  menuDrawer.hidden = isOpen;
});
menuDrawer?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  menuDrawer.hidden = true;
  menuToggle?.setAttribute("aria-expanded", "false");
  menuToggle?.setAttribute("aria-label", "Fungua menyu");
}));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menuDrawer && !menuDrawer.hidden) {
    menuDrawer.hidden = true;
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Fungua menyu");
  }
});
