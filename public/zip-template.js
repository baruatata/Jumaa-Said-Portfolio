// Services Carousel (Huduma Zetu)
const services = [
  { tags: ["Next.js", "Dashboard", "UI/UX"], title: "Tovuti & Mifumo ya Biashara", desc: "Tunatengeneza tovuti za kisasa, mifumo ya booking, CRM na dashboards zinazowasaidia wateja wako kukufikia na kununua kwa urahisi.", badge: "Tujenge Pamoja", img: "/jumaa-said-hero.jpg" },
  { tags: ["AI Agents", "WhatsApp", "Automation"], title: "AI Automation Workflows", desc: "Tunaunganisha mifumo ya AI inayojibu wateja kiotomatiki, inapunguza kazi za kujirudia, na kuongeza kasi ya mauzo masaa 24/7.", badge: "AI Powered", img: "https://placehold.co/700x520/111111/FF6A00?text=AI+Automation" },
  { tags: ["eBooks", "Storefronts", "Subscriptions"], title: "Bidhaa za Kidijitali", desc: "Tunaunda majukwaa ya kuuza eBooks, kozi, au huduma za usajili (subscriptions) kama Maarifabooks na Lumbwadigital AI.", badge: "Digital Growth", img: "https://placehold.co/700x520/0D3B66/FFFFFF?text=Maarifabooks" },
  { tags: ["TikTok", "Reels", "Brand Identity"], title: "Brand Identity & Video Fupi", desc: "Ubunifu wa nembo, mabango, na video fupi za matangazo zinazovutia wateja kwenye mitandao ya kijamii.", badge: "Creator First", img: "https://placehold.co/700x520/FF6A00/FFFFFF?text=Brand+%26+Video" }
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
  img.onerror = () => { img.src = "https://placehold.co/700x520/111111/94F500?text=" + encodeURIComponent(s.title); };
}
document.getElementById("svcPrev").addEventListener("click", () => { svcIndex = (svcIndex - 1 + services.length) % services.length; renderService(); });
document.getElementById("svcNext").addEventListener("click", () => { svcIndex = (svcIndex + 1) % services.length; renderService(); });
document.getElementById("svcCta").addEventListener("click", () => { openModal(services[svcIndex].title); });
renderService();

// Dark 3D Peek Carousel (Biashara Tunazofanya Nazo Kazi)
const brands = [
  { name: "Magimba Hair Oil", sub: "Kampeni ya video fupi & UGC", badge: "Urembo", img: "https://placehold.co/500x650/3E2723/FFD54F?text=Magimba+Oil" },
  { name: "Hassy Makhtouf", sub: "Mfumo wa oda za chakula & vitambaa", badge: "Zanzibar", img: "https://placehold.co/500x650/9A3412/FFF7ED?text=Hassy+Makhtouf" },
  { name: "Cemihayo Closet", sub: "Duka la nguo & ununuzi wa mtandaoni", badge: "Mitindo", img: "https://placehold.co/500x650/1E293B/F8FAFC?text=Cemihayo+Closet" },
  { name: "Maarifabooks", sub: "Jukwaa la eBooks & Hazina ya Prompt", badge: "Elimu", img: "https://placehold.co/500x650/0F766E/ECFDF5?text=Maarifabooks" },
  { name: "Lumbwadigital AI", sub: "Jukwaa la kutengeneza picha kwa AI", badge: "SaaS", img: "https://placehold.co/500x650/4C1D95/F5F3FF?text=Lumbwa+AI" }
];
let peekIndex = 0;
const peekTrack = document.getElementById("peekTrack");
const peekDots = document.getElementById("peekDots");
brands.forEach((b, i) => {
  const card = document.createElement("div");
  card.className = "peek-card";
  card.innerHTML = `<img src="${b.img}" alt="${b.name}" /><div class="peek-overlay"><div><h3>${b.name}</h3><p>${b.sub}</p></div><span class="peek-badge">${b.badge}</span></div>`;
  card.addEventListener("click", () => { peekIndex = i; updatePeek(); });
  peekTrack.appendChild(card);
  const dot = document.createElement("button");
  dot.className = "peek-dot"; dot.setAttribute("aria-label", b.name);
  dot.addEventListener("click", () => { peekIndex = i; updatePeek(); });
  peekDots.appendChild(dot);
});
function updatePeek() {
  const cards = peekTrack.querySelectorAll(".peek-card");
  const dots = peekDots.querySelectorAll(".peek-dot");
  const n = brands.length;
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
document.getElementById("peekPrev").addEventListener("click", () => { peekIndex = (peekIndex - 1 + brands.length) % brands.length; updatePeek(); });
document.getElementById("peekNext").addEventListener("click", () => { peekIndex = (peekIndex + 1) % brands.length; updatePeek(); });
updatePeek();

// Modal Logic
const modal = document.getElementById("contactModal");
const modalPackage = document.getElementById("modalPackage");
const formStatus = document.getElementById("formStatus");
function openModal(pkg = "") { modalPackage.value = pkg; formStatus.textContent = ""; modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); }
function closeModal() { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); }
document.querySelectorAll("[data-open-modal]").forEach(btn => { btn.addEventListener("click", () => openModal(btn.dataset.openModal)); });
document.getElementById("closeModal").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
document.getElementById("contactForm").addEventListener("submit", e => {
  e.preventDefault();
  formStatus.textContent = "Asante! Ujumbe wako umepokelewa. Tutawasiliana nawe hivi punde.";
  setTimeout(closeModal, 1600);
});
