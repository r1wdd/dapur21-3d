/* Warung Dapur21 — UI & data. Tanpa impor Three.js: menu, pilihan,
   dan CTA tetap berfungsi walau CDN Three.js gagal dimuat. */
/* ================= Data ================= */
const WA = "6282118634634";
const waLink = (text) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;

const MENUS = [
  { file: "ayambkr", name: "Ayam Bakar", cat: "Ayam" },
  { file: "ayamgp", name: "Ayam Geprek", cat: "Ayam" },
  { file: "ayamkatsu", name: "Ayam Katsu", cat: "Ayam" },
  { file: "ayamkp", name: "Ayam Kampung", cat: "Ayam" },
  { file: "ayampyt", name: "Ayam Penyet", cat: "Ayam" },
  { file: "bakci", name: "Bakci", cat: "Spesial" },
  { file: "lele", name: "Pecel Lele", cat: "Spesial" },
  { file: "pps", name: "Pepes Ikan", cat: "Kuah & Pepes" },
  { file: "sop", name: "Sayur Sop", cat: "Kuah & Pepes" },
  { file: "sotoayam", name: "Soto Ayam", cat: "Kuah & Pepes" },
  { file: "tumisbcs", name: "Tumis Buncis", cat: "Tumis & Sayur" },
  { file: "tumiscm", name: "Tumis Cumi Cabe Ijo", cat: "Tumis & Sayur" },
  { file: "tumiskg", name: "Tumis Kangkung", cat: "Tumis & Sayur" },
  { file: "tumiskp", name: "Tumis Kacang Panjang", cat: "Tumis & Sayur" },
  { file: "tumispd", name: "Tumis Spesial", cat: "Tumis & Sayur" },
  { file: "tumissn", name: "Tumis Soun Kecap", cat: "Tumis & Sayur" },
];
const menuImg = (m) => `assets/menu/${m.file}.jpg`;

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const smallScreen = () => innerWidth < 760;

/* State bersama UI <-> scene 3D. ui.js tidak mengimpor Three.js,
   jadi seluruh UI tetap jalan walau CDN Three.js gagal dimuat. */
const D21 = window.D21 = {
  MENUS, NASIBOX: null, PAKET: null, LAYERS: null,
  waLink, menuImg, reducedMotion, smallScreen,
  nasiboxState: { lauk: 0, pendamping: 0, sayur: 0 },
  paketIndex: 1,
  etalaseIndex: 0,
  nasiboxSceneApi: null,
  tumpengSceneApi: null,
  selectPaket: null,
};

/* ================= Status buka/tutup (WIB) ================= */
(function statusBuka() {
  const el = document.getElementById("statusBuka");
  function update() {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  const mins = now.getHours() * 60 + now.getMinutes();
  const open = mins >= 7 * 60 && mins < 17 * 60;
  el.className = "status " + (open ? "open" : "closed");
  el.innerHTML = `<span class="dot"></span>${open
    ? "Sedang buka — sampai 17.00 WIB hari ini"
    : "Sedang tutup — buka lagi 07.00 WIB"} · Setiap hari 07.00–17.00 WIB`;
  }
  update();
  setInterval(update, 60000);
})();

/* ================= Marquee ================= */
(function marquee() {
  const names = MENUS.map((m) => m.name).join(" ✦ ") + " ✦ ";
  document.getElementById("marqueeTrack").innerHTML =
    `<span>${names}</span><span>${names}</span>`;
})();

/* ================= Best Seller flip card ================= */
(function flipCards() {
  const best = [
    { ...MENUS[1], desc: "Ayam crispy digeprek sambal bawang segar, disajikan hangat dengan nasi dan lalapan." },
    { ...MENUS[0], desc: "Ayam bakar bumbu rumahan, dibakar dadakan sampai harum, sambalnya nendang." },
    { ...MENUS[9], desc: "Kuah soto hangat gurih dengan suwiran ayam — favorit buat makan siang." },
    { ...MENUS[6], desc: "Lele goreng garing plus sambal dan lalapan segar, klasik yang selalu habis." },
  ];
  document.getElementById("flipGrid").innerHTML = best.map((m, i) => `
    <figure class="flip" tabindex="0" role="button" aria-pressed="false" aria-label="${m.name}, tekan Enter atau Spasi untuk detail">
      <div class="flip-inner">
        <div class="flip-face flip-front"><span class="flip-rank">${i + 1}</span><img src="${menuImg(m)}" alt="${m.name}" loading="lazy">
          <figcaption><small>Best seller #${i + 1}</small>${m.name}</figcaption></div>
        <div class="flip-face flip-back"><h3>${m.name}</h3><p>${m.desc}</p>
          <a class="btn btn-wa btn-small" tabindex="-1" href="${waLink(`Halo Warung Dapur21, saya mau pesan ${m.name}.`)}" target="_blank" rel="noopener">Pesan via WhatsApp</a>
        </div>
      </div>
    </figure>`).join("");
  document.querySelectorAll(".flip").forEach((card) => {
    const link = card.querySelector(".flip-back a");
    function toggle() {
      const flipped = card.classList.toggle("flipped");
      card.setAttribute("aria-pressed", String(flipped));
      link.tabIndex = flipped ? 0 : -1;
    }
    card.addEventListener("click", (e) => { if (!e.target.closest("a")) toggle(); });
    card.addEventListener("keydown", (e) => {
      if (e.target.closest("a")) return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
  });
})();

/* ================= Daftar menu: filter + search ================= */
(function menuGrid() {
  const cats = ["Semua", ...new Set(MENUS.map((m) => m.cat))];
  const filterRow = document.getElementById("filterRow");
  const grid = document.getElementById("menuGrid");
  const empty = document.getElementById("menuEmpty");
  const search = document.getElementById("menuSearch");
  let activeCat = "Semua";

  filterRow.innerHTML = cats.map((c) =>
    `<button type="button" data-cat="${c}" aria-pressed="${c === activeCat}">${c}</button>`).join("");

  function render() {
    const q = search.value.trim().toLowerCase();
    const shown = MENUS.filter((m) =>
      (activeCat === "Semua" || m.cat === activeCat) &&
      m.name.toLowerCase().includes(q));
    grid.innerHTML = shown.map((m) => `
      <figure class="menu-card">
        <img src="${menuImg(m)}" alt="${m.name}" loading="lazy">
        <figcaption><strong>${m.name}</strong><span>${m.cat}</span>
          <a class="menu-order" href="${waLink(`Halo Warung Dapur21, saya mau pesan ${m.name}.`)}" target="_blank" rel="noopener" aria-label="Pesan ${m.name} via WhatsApp">Pesan via WhatsApp</a>
        </figcaption>
      </figure>`).join("");
    empty.hidden = shown.length > 0;
  }
  filterRow.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]"); if (!btn) return;
    activeCat = btn.dataset.cat;
    filterRow.querySelectorAll("button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.cat === activeCat)));
    render();
  });
  search.addEventListener("input", render);
  render();
})();

/* ================= Nasi box: pilihan isi ================= */
const NASIBOX = {
  lauk: [
    { name: "Ayam Bakar", color: 0xb5501f, file: "ayambkr" },
    { name: "Ayam Geprek", color: 0xd98a2b, file: "ayamgp" },
    { name: "Ayam Kampung", color: 0xc96a24, file: "ayamkp" },
  ],
  pendamping: [
    { name: "Sambal + Lalapan", color: 0xe8501e, file: "tumiscm" },
    { name: "Kerupuk", color: 0xf7ead0, file: "bakci" },
    { name: "Buah", color: 0xffc93c, file: "lele" },
  ],
  sayur: [
    { name: "Tumis Buncis", color: 0x4c8c4a, file: "tumisbcs" },
    { name: "Tumis Kangkung", color: 0x3d7a44, file: "tumiskg" },
    { name: "Sayur Sop", color: 0xe8a33d, file: "sop" },
  ],
};
const nasiboxState = D21.nasiboxState;

D21.NASIBOX = NASIBOX;
(function nasiboxUI() {
  const summary = document.getElementById("nasiboxSummary");
  const cta = document.getElementById("nasiboxCta");
  document.querySelectorAll("[data-choice]").forEach((row) => {
    const key = row.dataset.choice;
    row.innerHTML = NASIBOX[key].map((opt, i) =>
      `<button type="button" data-i="${i}" aria-pressed="${i === 0}">${opt.name}</button>`).join("");
    row.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-i]"); if (!btn) return;
      nasiboxState[key] = Number(btn.dataset.i);
      row.querySelectorAll("button").forEach((b) =>
        b.setAttribute("aria-pressed", String(b === btn)));
      update();
    });
  });
  function update() {
    const pick = Object.keys(NASIBOX).map((k) => NASIBOX[k][nasiboxState[k]].name);
    summary.innerHTML = `<strong>Isi pilihanmu:</strong> Nasi + ${pick.join(" + ")}.<br>
      Cocok untuk acara kantor, arisan, dan pengajian — jumlah dan jadwal bisa diatur via WhatsApp.`;
    cta.href = waLink(`Halo Warung Dapur21, saya mau tanya paket Nasi Box isi: Nasi + ${pick.join(" + ")}.`);
    if (D21.nasiboxSceneApi) D21.nasiboxSceneApi.setFillings(nasiboxState);
  }
  update();
})();

/* ================= Paket tumpeng / catering ================= */
const PAKET = [
  { name: "Paket Nasi Box", text: "Nasi box untuk acara kantor, arisan, dan pengajian. Isi bisa dipilih: lauk ayam bakar/geprek/kampung, pendamping, dan sayur tumis. Racik kombinasimu di section Nasi Box Interaktif di atas, lalu kirim via WhatsApp." },
  { name: "Tumpeng Spesial", text: "Tumpeng nasi kuning dengan lauk mengelilingi untuk syukuran dan ulang tahun. Ukuran dan lauk menyesuaikan kebutuhan acara — tanya detailnya via WhatsApp." },
  { name: "Catering & Prasmanan", text: "Catering dan prasmanan masakan rumahan untuk acara keluarga maupun kantor di Bandung. Menu bisa disusun dari 16 menu dapur kami." },
];
D21.PAKET = PAKET;
(function paketUI() {
  const row = document.getElementById("paketRow");
  const title = document.getElementById("paketTitle");
  const text = document.getElementById("paketText");
  const cta = document.getElementById("paketCta");
  row.innerHTML = PAKET.map((p, i) =>
    `<button type="button" data-i="${i}" aria-pressed="${i === 0}">${p.name}</button>`).join("");
  D21.selectPaket = (i) => {
    D21.paketIndex = i;
    title.textContent = PAKET[i].name;
    text.textContent = PAKET[i].text;
    cta.href = waLink(`Halo Warung Dapur21, saya mau tanya ${PAKET[i].name}.`);
    row.querySelectorAll("button").forEach((b, j) =>
      b.setAttribute("aria-pressed", String(i === j)));
    if (D21.tumpengSceneApi) D21.tumpengSceneApi.highlight(i);
  };
  row.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-i]");
    if (btn) D21.selectPaket(Number(btn.dataset.i));
  });
  D21.selectPaket(1); // default: Tumpeng Spesial, sesuai judul section
})();

/* ================= Anatomi: daftar lapisan ================= */
const LAYERS = [
  { name: "Kerupuk", desc: "Renyah di atas, penutup wajibnya.", color: 0xf7ead0 },
  { name: "Sambal bawang", desc: "Digeprek dadakan, level pedas bisa request.", color: 0xe8501e },
  { name: "Ayam crispy", desc: "Digoreng garing lalu digeprek bersama sambal.", color: 0xd98a2b },
  { name: "Nasi hangat", desc: "Pulen, baru matang dari dapur.", color: 0xfff7ea },
  { name: "Lalapan segar", desc: "Timun, kemangi, dan kubis segar.", color: 0x4c8c4a },
  { name: "Piring", desc: "Disajikan hangat, siap disantap.", color: 0xe8e2d6 },
];
D21.LAYERS = LAYERS;
(function layerList() {
  document.getElementById("layerList").innerHTML = LAYERS.map((l, i) =>
    `<li data-layer="${i}"><strong>${i + 1}. ${l.name}</strong><span>${l.desc}</span></li>`).join("");
})();

/* Anatomi: lapisan foto lingkaran HTML/CSS, slider memisahkan vertikal */
(function anatomiUI() {
  const stack = document.getElementById("anatomiStack");
  const slider = document.getElementById("anatomiSlider");
  const items = [...document.querySelectorAll("#layerList li")];
  const discPhotos = ["bakci", "tumiscm", "ayamgp", "sotoayam", "tumiskg", null];
  stack.innerHTML = LAYERS.map((l, i) => `
    <div class="anatomi-disc${discPhotos[i] ? "" : " plate"}" data-disc="${i}" style="z-index:${LAYERS.length - i}">
      <div class="disc-img">${discPhotos[i] ? `<img src="assets/menu/${discPhotos[i]}.jpg" alt="${l.name}">` : ""}</div>
      <span class="anatomi-tag">${i + 1}. ${l.name}</span>
    </div>`).join("");
  const discs = [...stack.querySelectorAll(".anatomi-disc")];
  function apply() {
    const v = slider.value / 100;
    discs.forEach((d, i) => {
      const spread = (LAYERS.length - 1 - i) * v * 92 - v * 230;
      const shrink = 1 - v * .16;
      d.style.transform = `translateY(${spread}px) rotateX(${v * 52}deg) scale(${shrink})`;
    });
    const active = Math.min(LAYERS.length - 1, Math.floor(v * LAYERS.length));
    items.forEach((li, i) => li.classList.toggle("active", v > 0 && i === LAYERS.length - 1 - active));
    discs.forEach((d, i) => d.classList.toggle("active", v > 0 && i === LAYERS.length - 1 - active));
  }
  slider.addEventListener("input", apply); apply();
})();

/* ================= Prasmanan fallback (mobile) ================= */
document.getElementById("prasmananFallback").innerHTML =
  MENUS.map((m) => `<img src="${menuImg(m)}" alt="${m.name}" loading="lazy">`).join("");
(function prasmananHint() {
  const hint = document.querySelector(".prasmanan-panel em");
  const intro = document.querySelector("#prasmanan .section-head p");
  function update() {
    const fallback = reducedMotion || smallScreen();
    hint.textContent = fallback
      ? "16 menu dapur kami"
      : "Terus gulir untuk menyusuri meja";
    intro.textContent = fallback
      ? "16 piring menu di meja panjang kami."
      : "Terus gulir — kamera menyusuri 16 piring menu di meja panjang.";
  }
  update();
  addEventListener("resize", update);
})();

/* ================= Cursor trail bumbu (desktop) ================= */
(function trail() {
  if (reducedMotion || matchMedia("(pointer: coarse)").matches) return;
  const canvas = document.getElementById("trail");
  const ctx = canvas.getContext("2d");
  let parts = [], last = 0;
  const COLORS = ["#e8501e", "#ffc93c", "#7fb069", "#f06423"];
  function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
  addEventListener("resize", resize); resize();
  addEventListener("pointermove", (e) => {
    const now = performance.now();
    if (now - last < 40 || parts.length > 60) return;
    last = now;
    parts.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - .5) * .6,
      vy: -0.6 - Math.random() * .8, r: 2.5 + Math.random() * 3.5,
      life: 1, color: COLORS[Math.floor(Math.random() * COLORS.length)] });
  });
  (function loop() {
    requestAnimationFrame(loop);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    parts = parts.filter((p) => p.life > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.life -= 0.022;
      ctx.globalAlpha = Math.max(p.life, 0) * 0.75;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  })();
})();

