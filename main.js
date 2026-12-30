import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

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

/* ================= Status buka/tutup (WIB) ================= */
(function statusBuka() {
  const el = document.getElementById("statusBuka");
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  const mins = now.getHours() * 60 + now.getMinutes();
  const open = mins >= 7 * 60 && mins < 17 * 60;
  el.className = "status " + (open ? "open" : "closed");
  el.innerHTML = `<span class="dot"></span>${open
    ? "Sedang buka — sampai 17.00 WIB hari ini"
    : "Sedang tutup — buka lagi 07.00 WIB"} · Setiap hari 07.00–17.00 WIB`;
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
  document.getElementById("flipGrid").innerHTML = best.map((m) => `
    <figure class="flip" tabindex="0" aria-label="${m.name}, ketuk untuk detail">
      <div class="flip-inner">
        <div class="flip-face flip-front"><img src="${menuImg(m)}" alt="${m.name}" loading="lazy">
          <figcaption>${m.name}</figcaption></div>
        <div class="flip-face flip-back"><h3>${m.name}</h3><p>${m.desc}</p>
          <a class="btn btn-wa btn-small" href="${waLink(`Halo Warung Dapur21, saya mau pesan ${m.name}.`)}" target="_blank" rel="noopener">Pesan via WhatsApp</a>
        </div>
      </div>
    </figure>`).join("");
  document.querySelectorAll(".flip").forEach((card) => {
    card.addEventListener("click", (e) => { if (!e.target.closest("a")) card.classList.toggle("flipped"); });
    card.addEventListener("keydown", (e) => { if (e.key === "Enter") card.classList.toggle("flipped"); });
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
        <figcaption><strong>${m.name}</strong><span>${m.cat}</span></figcaption>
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
    { name: "Ayam Bakar", color: 0xb5501f },
    { name: "Ayam Geprek", color: 0xd98a2b },
    { name: "Ayam Kampung", color: 0xc96a24 },
  ],
  pendamping: [
    { name: "Sambal + Lalapan", color: 0xe8501e },
    { name: "Kerupuk", color: 0xf7ead0 },
    { name: "Buah", color: 0xffc93c },
  ],
  sayur: [
    { name: "Tumis Buncis", color: 0x4c8c4a },
    { name: "Tumis Kangkung", color: 0x3d7a44 },
    { name: "Sayur Sop", color: 0xe8a33d },
  ],
};
const nasiboxState = { lauk: 0, pendamping: 0, sayur: 0 };
let nasiboxSceneApi = null;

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
    if (nasiboxSceneApi) nasiboxSceneApi.setFillings(nasiboxState);
  }
  update();
})();

/* ================= Paket tumpeng / catering ================= */
const PAKET = [
  { name: "Paket Nasi Box", text: "Nasi box untuk acara kantor, arisan, dan pengajian. Isi bisa dipilih: lauk ayam bakar/geprek/kampung, pendamping, dan sayur tumis. Racik kombinasimu di section Nasi Box Interaktif di atas, lalu kirim via WhatsApp." },
  { name: "Tumpeng Spesial", text: "Tumpeng nasi kuning dengan lauk mengelilingi untuk syukuran dan ulang tahun. Ukuran dan lauk menyesuaikan kebutuhan acara — tanya detailnya via WhatsApp." },
  { name: "Catering & Prasmanan", text: "Catering dan prasmanan masakan rumahan untuk acara keluarga maupun kantor di Bandung. Menu bisa disusun dari 16 menu dapur kami." },
];
let tumpengSceneApi = null;
(function paketUI() {
  const row = document.getElementById("paketRow");
  const title = document.getElementById("paketTitle");
  const text = document.getElementById("paketText");
  const cta = document.getElementById("paketCta");
  row.innerHTML = PAKET.map((p, i) =>
    `<button type="button" data-i="${i}" aria-pressed="${i === 0}">${p.name}</button>`).join("");
  window.__selectPaket = (i) => {
    title.textContent = PAKET[i].name;
    text.textContent = PAKET[i].text;
    cta.href = waLink(`Halo Warung Dapur21, saya mau tanya ${PAKET[i].name}.`);
    row.querySelectorAll("button").forEach((b, j) =>
      b.setAttribute("aria-pressed", String(i === j)));
    if (tumpengSceneApi) tumpengSceneApi.highlight(i);
  };
  row.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-i]");
    if (btn) window.__selectPaket(Number(btn.dataset.i));
  });
  window.__selectPaket(0);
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
(function layerList() {
  document.getElementById("layerList").innerHTML = LAYERS.map((l, i) =>
    `<li data-layer="${i}"><strong>${i + 1}. ${l.name}</strong><span>${l.desc}</span></li>`).join("");
})();

/* ================= Prasmanan fallback (mobile) ================= */
document.getElementById("prasmananFallback").innerHTML =
  MENUS.map((m) => `<img src="${menuImg(m)}" alt="${m.name}" loading="lazy">`).join("");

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

/* ================= Three.js: manajer scene =================
   Tiap scene lazy-init saat mendekat viewport, render pause saat
   tidak terlihat. Scene berat (etalase, prasmanan) tidak dibuat
   di layar kecil / reduced-motion — fallback HTML tetap tampil. */
const HEAVY = new Set(["etalase", "prasmanan"]);
const sceneFactories = {};
const activeScenes = new Map();

function makeRenderer(stage, dprMax = 1.5) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, dprMax));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (w && h) renderer.setSize(w, h);
    return { w, h };
  };
  resize();
  return { renderer, resize };
}

function baseLights(scene, sunIntensity = 2.2) {
  scene.add(new THREE.HemisphereLight(0xfff7ea, 0xd9b77c, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, sunIntensity);
  sun.position.set(6, 11, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -9; sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -9;
  scene.add(sun);
  return sun;
}

const MAT = {
  krem: new THREE.MeshStandardMaterial({ color: 0xfff7ea, roughness: .85 }),
  krem2: new THREE.MeshStandardMaterial({ color: 0xf7ead0, roughness: .9 }),
  oranye: new THREE.MeshStandardMaterial({ color: 0xe8501e, roughness: .62 }),
  oranye2: new THREE.MeshStandardMaterial({ color: 0xf06423, roughness: .62 }),
  kuning: new THREE.MeshStandardMaterial({ color: 0xffc93c, roughness: .5 }),
  cokelat: new THREE.MeshStandardMaterial({ color: 0x3a2415, roughness: .8 }),
  tan: new THREE.MeshStandardMaterial({ color: 0xd9b77c, roughness: .9 }),
  hijau: new THREE.MeshStandardMaterial({ color: 0x2e6b4f, roughness: .8 }),
  baja: new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: .35, metalness: .55 }),
  kaca: new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .16, roughness: .08 }),
};
function box(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
function cyl(rt, rb, h, mat, x, y, z, parent, seg = 28) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
function ball(r, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
  m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
function textTexture(text, bg, fg, w = 512, h = 160, size = 64) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.font = `800 ${size}px Archivo, system-ui, sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const texLoader = new THREE.TextureLoader();
function photoTexture(file) {
  const t = texLoader.load(`assets/menu/${file}.jpg`);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function makeSteam(scene, origin, count = 36, size = .3) {
  const pos = new Float32Array(count * 3);
  const seed = Array.from({ length: count }, () => Math.random());
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffffff, size, transparent: true, opacity: .5, depthWrite: false }));
  scene.add(points);
  return (t) => {
    for (let i = 0; i < count; i++) {
      const p = (t * .16 + seed[i]) % 1;
      pos[i * 3] = origin.x + Math.sin(p * 9 + seed[i] * 20) * .24 * p;
      pos[i * 3 + 1] = origin.y + p * 1.7;
      pos[i * 3 + 2] = origin.z + Math.cos(p * 7 + seed[i] * 14) * .18 * p;
    }
    geo.attributes.position.needsUpdate = true;
  };
}
function orbit(stage, camera, target, opts = {}) {
  const controls = new OrbitControls(camera, stage.querySelector("canvas"));
  controls.target.copy(target);
  controls.enableDamping = true; controls.dampingFactor = .06;
  controls.enablePan = false; controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * .28;
  controls.maxPolarAngle = Math.PI * .52;
  controls.minAzimuthAngle = -.85; controls.maxAzimuthAngle = .85;
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = opts.speed ?? .5;
  return controls;
}

/* ---------- Scene: Hero — Piring Melayang ---------- */
sceneFactories.hero = (stage) => {
  const { renderer, resize } = makeRenderer(stage, 2);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  camera.position.set(0, 4.6, 9.5); camera.lookAt(0, .4, 0);
  baseLights(scene, 2.4);
  const warm = new THREE.PointLight(0xffc93c, 14, 14);
  warm.position.set(-3, 4, 3); scene.add(warm);

  const group = new THREE.Group(); scene.add(group);
  // Piring: alas + permukaan foto asli ayam geprek
  cyl(2.75, 1.9, .32, MAT.krem, 0, 0, 0, group, 48);
  const top = new THREE.Mesh(new THREE.CircleGeometry(2.55, 48),
    new THREE.MeshStandardMaterial({ map: photoTexture("ayamgp"), roughness: .55 }));
  top.rotation.x = -Math.PI / 2; top.position.y = .17; top.receiveShadow = true;
  group.add(top);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.95, .045, 10, 64), MAT.kuning);
  ring.rotation.x = Math.PI / 2; ring.position.y = .1; group.add(ring);
  group.rotation.x = .16;

  // Bahan melayang: cabai, daun, tomat (sederhana)
  const floaters = [];
  const chiliMat = new THREE.MeshStandardMaterial({ color: 0xd63a1e, roughness: .45 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4c8c4a, roughness: .7 });
  for (let i = 0; i < 9; i++) {
    const kind = i % 3;
    let m;
    if (kind === 0) { // cabai: kerucut melengkung kasar
      m = new THREE.Mesh(new THREE.ConeGeometry(.14, .75, 10), chiliMat);
      m.rotation.z = 2.4;
    } else if (kind === 1) { // daun: elips pipih
      m = ball(.3, leafMat, 0, 0, 0, group); m.scale.set(1.5, .18, .7);
    } else { // tomat
      m = ball(.26, chiliMat, 0, 0, 0, group);
    }
    const a = (i / 9) * Math.PI * 2;
    m.position.set(Math.cos(a) * 3.7, .8 + (i % 4) * .55, Math.sin(a) * 3.7);
    m.castShadow = true; group.add(m); floaters.push({ m, a, y: m.position.y });
  }
  const steam = makeSteam(scene, new THREE.Vector3(0, .6, 0), 42, .36);

  let pointerX = 0, pointerY = 0;
  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    pointerX = ((e.clientX - r.left) / r.width - .5) * 2;
    pointerY = ((e.clientY - r.top) / r.height - .5) * 2;
  });

  return {
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      group.rotation.y += dt * (reducedMotion ? 0 : .22);
      group.position.y = Math.sin(t * 1.1) * .16;
      group.rotation.x = .16 + pointerY * .08;
      camera.position.x += (pointerX * 1.4 - camera.position.x) * .04;
      camera.lookAt(0, .4, 0);
      floaters.forEach((f, i) => {
        f.m.position.y = f.y + Math.sin(t * 1.4 + i) * .18;
        f.m.rotation.y += dt * .8;
      });
      steam(t);
      renderer.render(scene, camera);
    },
  };
};

/* ---------- Scene: Etalase 3D ---------- */
sceneFactories.etalase = (stage) => {
  const { renderer, resize } = makeRenderer(stage);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf7ead0, 20, 38);
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  camera.position.set(9.5, 7.2, 11.5);
  baseLights(scene);
  const warm = new THREE.PointLight(0xffc93c, 12, 12);
  warm.position.set(-2, 5.4, 2.5); scene.add(warm);
  const controls = orbit(stage, camera, new THREE.Vector3(0, 1.7, 0));

  const floor = new THREE.Mesh(new THREE.CircleGeometry(11, 48), MAT.krem2);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  box(10.6, .28, 4.6, MAT.tan, 0, .14, 0, scene);
  box(10, 1.9, 3.6, MAT.oranye, 0, 1.23, 0, scene);
  box(10.5, .28, 4.05, MAT.krem, 0, 2.32, 0, scene);
  for (let i = 0; i < 3; i++) {
    box(2.7, .72, .06, MAT.oranye2, -3.3 + i * 3.3, 1.62, 1.83, scene);
    box(.8, .09, .09, MAT.cokelat, -3.3 + i * 3.3, 1.62, 1.9, scene);
    box(2.7, .62, .06, MAT.oranye2, -3.3 + i * 3.3, .78, 1.83, scene);
  }
  const label = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .62),
    new THREE.MeshBasicMaterial({ map: textTexture("DAPUR 21", "#e8501e", "#fff7ea", 512, 128, 72) }));
  label.position.set(0, .78, 1.87); scene.add(label);

  // Etalase kaca + rak + atap + papan nama
  for (const [x, z] of [[-4.7, -1.35], [1.3, -1.35], [-4.7, .55], [1.3, .55]])
    box(.16, 3.1, .16, MAT.cokelat, x, 4.0, z, scene);
  box(6.5, .34, 2.4, MAT.oranye, -1.7, 5.72, -.4, scene);
  box(6.1, .12, 2.0, MAT.krem, -1.7, 3.95, -.4, scene);
  const glassF = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 3.0), MAT.kaca);
  glassF.position.set(-1.7, 4.0, .56); scene.add(glassF);
  const glassS = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 3.0), MAT.kaca);
  glassS.rotation.y = Math.PI / 2; glassS.position.set(1.31, 4.0, -.4); scene.add(glassS);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.9, .72, .14),
    [MAT.kuning, MAT.kuning, MAT.kuning, MAT.kuning,
     new THREE.MeshBasicMaterial({ map: textTexture("DAPUR 21", "#ffc93c", "#3a2415", 640, 160, 84) }), MAT.kuning]);
  sign.position.set(-1.7, 6.25, .35); sign.castShadow = true; scene.add(sign);

  function foodTray(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    box(1.55, .12, 1.0, MAT.baja, 0, .06, 0, g);
    const mound = ball(.46, MAT.kuning, -.12, .3, 0, g);
    mound.scale.set(1.25, .55, .85);
    for (let i = 0; i < 5; i++)
      ball(.09, MAT.oranye, -.45 + (i % 3) * .3, .52, -.18 + Math.floor(i / 3) * .32, g);
  }
  for (const x of [-3.9, -1.7, .5]) { foodTray(x, 2.46, -.4); foodTray(x, 4.01, -.4); }
  for (const x of [-3.4, 0]) {
    cyl(.035, .035, .55, MAT.cokelat, x, 5.28, -.4, scene);
    const bulb = ball(.17, new THREE.MeshStandardMaterial({
      color: 0xffc93c, emissive: 0xffb52e, emissiveIntensity: 1.6 }), x, 4.95, -.4, scene);
    bulb.castShadow = false;
  }

  // Kompor + panci
  box(2.9, .62, 2.1, MAT.cokelat, 3.55, 2.77, -.55, scene);
  cyl(.95, .95, .1, MAT.tan, 3.55, 3.12, -.55, scene);
  cyl(.82, .72, .95, MAT.baja, 3.55, 3.62, -.55, scene);
  cyl(.88, .88, .16, MAT.krem, 3.55, 4.17, -.55, scene);
  ball(.17, MAT.cokelat, 3.55, 4.38, -.55, scene);
  const steam = makeSteam(scene, new THREE.Vector3(3.55, 4.45, -.55));

  // Rel + nampan saji + kartu menu
  const STATIONS = [
    { name: "Ayam Geprek", x: -3.4 },
    { name: "Ayam Bakar", x: 0 },
    { name: "Soto Ayam", x: 3.4 },
  ];
  box(8.6, .1, .14, MAT.cokelat, 0, 2.52, 1.28, scene);
  box(8.6, .1, .14, MAT.cokelat, 0, 2.52, 2.02, scene);
  const tray = new THREE.Group(); scene.add(tray);
  box(2.1, .14, 1.35, MAT.krem, 0, .07, 0, tray);
  cyl(.68, .52, .14, MAT.krem, -.25, .2, 0, tray);
  const cloche = new THREE.Group(); cloche.position.set(-.25, .27, 0); tray.add(cloche);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.62, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), MAT.kuning);
  dome.castShadow = true; cloche.add(dome);
  ball(.13, MAT.oranye, 0, .66, 0, cloche);
  cyl(.3, .22, .28, MAT.oranye2, .68, .28, -.32, tray);
  cyl(.17, .14, .42, MAT.kuning, .72, .35, .38, tray);
  tray.position.set(STATIONS[0].x, 2.57, 1.65);

  const cards = STATIONS.map((s, i) => {
    const card = new THREE.Mesh(new THREE.BoxGeometry(1.65, .85, .07),
      [MAT.krem, MAT.krem, MAT.krem, MAT.krem,
       new THREE.MeshBasicMaterial({ map: textTexture(s.name.toUpperCase(), "#ffffff", "#3a2415", 512, 256, 52) }), MAT.krem]);
    card.position.set(s.x, 3.05, .92); card.rotation.x = -.1;
    card.castShadow = true; card.userData.index = i; scene.add(card);
    return card;
  });

  let current = 0, targetX = STATIONS[0].x, lift = 0, idleTimer = 0, tourClock = 0;
  const title = document.getElementById("etalaseTitle");
  const text = document.getElementById("etalaseText");
  const buttons = [...stage.querySelectorAll("[data-etalase]")];
  function select(i, fromUser = true) {
    current = i; targetX = STATIONS[i].x;
    title.textContent = STATIONS[i].name;
    text.textContent = `Stasiun ${i + 1} dari 3 — pesan via WhatsApp atau aplikasi antar.`;
    buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    if (fromUser) {
      controls.autoRotate = false; clearTimeout(idleTimer);
      idleTimer = setTimeout(() => { controls.autoRotate = !reducedMotion; }, 6000);
    }
  }
  buttons.forEach((b) => b.addEventListener("click", () => select(Number(b.dataset.etalase))));
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
  renderer.domElement.addEventListener("pointerdown", (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(cards)[0];
    if (hit) select(hit.object.userData.index);
    else if (ray.intersectObject(dome)[0]) select((current + 1) % 3);
  });

  return {
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      if (controls.autoRotate) {
        tourClock += dt;
        const i = Math.floor(tourClock / 3.2) % 3;
        if (i !== current) select(i, false);
      }
      tray.position.x += (targetX - tray.position.x) * (1 - Math.exp(-dt / .35));
      const moving = Math.abs(targetX - tray.position.x) > .05;
      lift += ((moving ? .34 : 0) - lift) * (1 - Math.exp(-dt / .22));
      cloche.position.y = .27 + lift;
      cards.forEach((card, i) => {
        card.position.y = 3.05 + (i === current ? Math.sin(t * 2.4) * .045 + .06 : 0);
      });
      steam(t);
      controls.update();
      renderer.render(scene, camera);
    },
  };
};

/* ---------- Scene: Anatomi Ayam Geprek (exploded) ---------- */
sceneFactories.anatomi = (stage) => {
  const { renderer, resize } = makeRenderer(stage);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  camera.position.set(5.5, 4.6, 8); 
  baseLights(scene);
  const controls = orbit(stage, camera, new THREE.Vector3(0, 1.6, 0), { speed: .4 });

  const floor = new THREE.Mesh(new THREE.CircleGeometry(7, 40),
    new THREE.MeshStandardMaterial({ color: 0x123a2a, roughness: .95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Lapisan dari bawah: piring, lalapan, nasi, ayam, sambal, kerupuk
  const defs = [
    { y: .18, make: (g) => { cyl(2.2, 1.5, .3, MAT.krem, 0, 0, 0, g, 44); } },
    { y: .5, make: (g) => {
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const leaf = ball(.42, MAT.hijau, Math.cos(a) * 1.45, 0, Math.sin(a) * 1.45, g);
          leaf.scale.set(1.3, .22, .8); leaf.rotation.y = -a;
        } } },
    { y: .85, make: (g) => { const n = ball(1.25, MAT.krem, 0, 0, 0, g); n.scale.set(1.25, .55, 1.1); } },
    { y: 1.45, make: (g) => {
        const ayam = ball(1.05, new THREE.MeshStandardMaterial({ color: 0xd98a2b, roughness: .6 }), 0, 0, 0, g);
        ayam.scale.set(1.35, .62, 1.05); ayam.rotation.y = .5;
        ball(.34, new THREE.MeshStandardMaterial({ color: 0xb5501f, roughness: .6 }), .85, .25, .4, g);
      } },
    { y: 2.05, make: (g) => {
        const s = ball(.95, MAT.oranye, 0, 0, 0, g); s.scale.set(1.3, .34, 1.0);
        for (let i = 0; i < 8; i++)
          ball(.1, MAT.kuning, (Math.random() - .5) * 1.6, .3, (Math.random() - .5) * 1.1, g);
      } },
    { y: 2.55, make: (g) => {
        for (let i = 0; i < 3; i++) {
          const k = cyl(.62, .62, .09, MAT.krem2, -.7 + i * .7, i * .1, (i % 2) * .5 - .25, g, 24);
          k.rotation.z = .25 - i * .18; k.rotation.x = .15;
        } } },
  ];
  const groups = defs.map((d) => {
    const g = new THREE.Group(); g.position.y = d.y; d.make(g); scene.add(g);
    return { g, baseY: d.y };
  });
  const steam = makeSteam(scene, new THREE.Vector3(0, 3.1, 0), 28, .3);

  const slider = document.getElementById("anatomiSlider");
  const items = [...document.querySelectorAll("#layerList li")];
  // Urutan label HTML dari atas (kerupuk) ke bawah (piring)
  function apply() {
    const v = slider.value / 100;
    groups.forEach((grp, i) => { grp.g.position.y = grp.baseY + v * i * .85; });
    const active = Math.min(LAYERS.length - 1, Math.floor(v * LAYERS.length));
    items.forEach((li, i) => li.classList.toggle("active", v > 0 && i === LAYERS.length - 1 - active));
  }
  slider.addEventListener("input", apply); apply();

  return {
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      steam(t);
      controls.update();
      renderer.render(scene, camera);
    },
  };
};

/* ---------- Scene: Nasi Box Interaktif ---------- */
sceneFactories.nasibox = (stage) => {
  const { renderer, resize } = makeRenderer(stage);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf7ead0, 18, 34);
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  camera.position.set(6.4, 6.4, 8.4);
  baseLights(scene);
  const controls = orbit(stage, camera, new THREE.Vector3(0, .8, 0), { speed: .45 });

  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 44), MAT.krem2);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const boxGroup = new THREE.Group(); scene.add(boxGroup);
  const karton = new THREE.MeshStandardMaterial({ color: 0xc98d4e, roughness: .9 });
  const kartonDalam = new THREE.MeshStandardMaterial({ color: 0xe8c48d, roughness: .9 });
  // Alas + dinding kotak terbuka
  box(5.4, .22, 4.0, karton, 0, .11, 0, boxGroup);
  box(5.4, 1.0, .16, karton, 0, .6, 1.92, boxGroup);
  box(5.4, 1.0, .16, karton, 0, .6, -1.92, boxGroup);
  box(.16, 1.0, 4.0, karton, -2.62, .6, 0, boxGroup);
  box(.16, 1.0, 4.0, karton, 2.62, .6, 0, boxGroup);
  // Tutup terbuka miring ke belakang
  const lid = box(5.4, .14, 4.0, kartonDalam, 0, 1.9, -3.1, boxGroup);
  lid.rotation.x = -1.05;
  const lidLabel = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .8),
    new THREE.MeshBasicMaterial({ map: textTexture("DAPUR 21", "#e8c48d", "#3a2415", 512, 160, 76) }));
  lidLabel.position.set(0, 2.62, -3.62); lidLabel.rotation.x = -1.05 + Math.PI;
  lidLabel.rotation.y = Math.PI; boxGroup.add(lidLabel);
  // Sekat: nasi besar kiri, tiga sekat kanan
  box(.14, .8, 3.7, kartonDalam, -.2, .55, 0, boxGroup);
  box(2.5, .8, .14, kartonDalam, 1.25, .55, -.62, boxGroup);
  box(2.5, .8, .14, kartonDalam, 1.25, .55, .62, boxGroup);

  // Isi: nasi + lauk/pendamping/sayur (gundukan berwarna + label)
  const nasi = ball(1.05, MAT.krem, -1.45, .55, 0, boxGroup);
  nasi.scale.set(1.05, .55, 1.55);
  const slots = [
    { key: "lauk", x: 1.25, z: -1.25 },
    { key: "pendamping", x: 1.25, z: 0 },
    { key: "sayur", x: 1.25, z: 1.25 },
  ].map((s) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .65 });
    const mound = ball(.72, mat, s.x, .5, s.z, boxGroup);
    mound.scale.set(1.45, .55, .78);
    const labelMat = new THREE.MeshBasicMaterial({ transparent: true });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(2.1, .5), labelMat);
    label.position.set(s.x, 1.55, s.z); boxGroup.add(label);
    return { ...s, mat, label, labelMat, pop: 0 };
  });

  nasiboxSceneApi = {
    setFillings(state) {
      slots.forEach((slot) => {
        const opt = NASIBOX[slot.key][state[slot.key]];
        slot.mat.color.setHex(opt.color);
        slot.labelMat.map = textTexture(opt.name, "#fff7ea", "#3a2415", 512, 128, 52);
        slot.labelMat.needsUpdate = true;
        slot.pop = 1;
      });
    },
  };
  nasiboxSceneApi.setFillings(nasiboxState);
  slots.forEach((s) => { s.pop = 0; });

  return {
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      slots.forEach((slot) => {
        slot.pop = Math.max(0, slot.pop - dt * 2.2);
        const s = 1 + Math.sin(slot.pop * Math.PI) * .22;
        slot.label.scale.setScalar(s);
        slot.label.lookAt(camera.position);
      });
      controls.update();
      renderer.render(scene, camera);
    },
  };
};

/* ---------- Scene: Meja Prasmanan 3D (scroll) ---------- */
sceneFactories.prasmanan = (stage) => {
  const { renderer, resize } = makeRenderer(stage);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0e2b1f, 12, 30);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 100);
  baseLights(scene, 2.0);
  const warm = new THREE.PointLight(0xffc93c, 16, 18);
  warm.position.set(0, 5, 4); scene.add(warm);

  const SPACING = 3.1;
  const tableLength = SPACING * (MENUS.length - 1) + 6;
  // Meja panjang + kaki + taplak
  box(tableLength, .3, 3.4, MAT.cokelat, 0, 1.0, 0, scene);
  box(tableLength, .12, 3.7, MAT.oranye, 0, 1.2, 0, scene);
  for (let i = 0; i < 6; i++)
    box(.35, 1.0, 2.8, MAT.cokelat, -tableLength / 2 + 2 + i * (tableLength - 4) / 5, .5, 0, scene);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(tableLength + 30, 30),
    new THREE.MeshStandardMaterial({ color: 0x0a2016, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const plates = MENUS.map((m, i) => {
    const x = (i - (MENUS.length - 1) / 2) * SPACING;
    const g = new THREE.Group(); g.position.set(x, 1.26, (i % 2 ? .55 : -.55));
    scene.add(g);
    cyl(1.25, .9, .2, MAT.krem, 0, .1, 0, g, 36);
    const top = new THREE.Mesh(new THREE.CircleGeometry(1.12, 36),
      new THREE.MeshStandardMaterial({ map: photoTexture(m.file), roughness: .55 }));
    top.rotation.x = -Math.PI / 2; top.position.y = .21; g.add(top);
    // Kartu nama kecil di depan piring
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .44),
      new THREE.MeshBasicMaterial({ map: textTexture(m.name, "#fff7ea", "#3a2415", 512, 132, 54) }));
    card.position.set(0, .55, 1.45); card.rotation.x = -.35; g.add(card);
    return { g, x };
  });

  const title = document.getElementById("prasmananTitle");
  const text = document.getElementById("prasmananText");
  const section = document.getElementById("prasmanan");
  let progress = 0, shownIndex = -1;

  function scrollProgress() {
    const rect = section.getBoundingClientRect();
    const total = section.offsetHeight - innerHeight;
    if (total <= 0) return 0;
    return Math.min(1, Math.max(0, -rect.top / total));
  }

  return {
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      const target = scrollProgress();
      progress += (target - progress) * (1 - Math.exp(-dt / .25));
      const firstX = plates[0].x, lastX = plates[plates.length - 1].x;
      const camX = firstX + (lastX - firstX) * progress;
      camera.position.set(camX, 4.4, 8.6);
      camera.lookAt(camX, 1.1, 0);
      warm.position.x = camX;
      const idx = Math.round(progress * (MENUS.length - 1));
      if (idx !== shownIndex) {
        shownIndex = idx;
        title.textContent = MENUS[idx].name;
        text.textContent = `Piring ${idx + 1} dari 16 · ${MENUS[idx].cat}`;
      }
      plates.forEach((p, i) => {
        p.g.position.y = 1.26 + (i === idx ? Math.sin(t * 2.2) * .05 + .07 : 0);
      });
      renderer.render(scene, camera);
    },
  };
};

/* ---------- Scene: Tumpeng Berputar ---------- */
sceneFactories.tumpeng = (stage) => {
  const { renderer, resize } = makeRenderer(stage);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf7ead0, 16, 32);
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  camera.position.set(0, 5.2, 10.5);
  baseLights(scene);
  const controls = orbit(stage, camera, new THREE.Vector3(0, 1.5, 0), { speed: .6 });

  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 44), MAT.krem2);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const group = new THREE.Group(); scene.add(group);
  // Tampah daun pisang + tumpeng kerucut kuning
  cyl(3.4, 3.1, .22, MAT.hijau, 0, .11, 0, group, 44);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.55, 3.1, 36),
    new THREE.MeshStandardMaterial({ color: 0xffc93c, roughness: .55 }));
  cone.position.y = 1.77; cone.castShadow = true; group.add(cone);
  const chiliTop = new THREE.Mesh(new THREE.ConeGeometry(.16, .8, 10), MAT.oranye);
  chiliTop.position.y = 3.6; chiliTop.rotation.z = .5; group.add(chiliTop);

  // Lauk mengelilingi: 3 kelompok = 3 paket (klik untuk info)
  const laukColors = [0xb5501f, 0xe8501e, 0x4c8c4a];
  const laukGroups = laukColors.map((color, gi) => {
    const g = new THREE.Group(); group.add(g);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: .6 });
    for (let i = 0; i < 4; i++) {
      const a = (gi / 3 + i / 12) * Math.PI * 2;
      const mound = ball(.5, mat, Math.cos(a) * 2.45, .45, Math.sin(a) * 2.45, g);
      mound.scale.set(1.15, .6, 1.15);
      mound.userData.paket = gi;
    }
    return g;
  });
  const steam = makeSteam(scene, new THREE.Vector3(0, 3.9, 0), 30, .3);

  // Konfeti bumbu melayang
  const confetti = [];
  const confettiMats = [MAT.oranye, MAT.kuning, MAT.hijau];
  for (let i = 0; i < 36; i++) {
    const m = ball(.07 + Math.random() * .06, confettiMats[i % 3], 0, 0, 0, scene);
    m.castShadow = false;
    confetti.push({ m, a: Math.random() * Math.PI * 2, r: 3.4 + Math.random() * 1.6,
      y: .6 + Math.random() * 3.6, speed: .25 + Math.random() * .5 });
  }

  let highlighted = 0;
  tumpengSceneApi = {
    highlight(i) { highlighted = i; },
  };
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
  renderer.domElement.addEventListener("pointerdown", (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hits = ray.intersectObjects(laukGroups, true);
    if (hits[0]) window.__selectPaket(hits[0].object.userData.paket);
  });

  return {
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      laukGroups.forEach((g, i) => {
        const target = i === highlighted ? 1.18 : 1;
        const s = g.scale.x + (target - g.scale.x) * (1 - Math.exp(-dt / .2));
        g.scale.set(s, s, s);
      });
      confetti.forEach((c) => {
        c.a += dt * c.speed * .4;
        c.m.position.set(Math.cos(c.a) * c.r, c.y + Math.sin(t * 1.3 + c.a * 3) * .25, Math.sin(c.a) * c.r);
      });
      steam(t);
      controls.update();
      renderer.render(scene, camera);
    },
  };
};

/* ---------- Scene: Peta 3D Mini Warung ---------- */
sceneFactories.peta = (stage) => {
  const { renderer, resize } = makeRenderer(stage);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf7ead0, 18, 36);
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  camera.position.set(8.5, 7.5, 10.5);
  baseLights(scene);
  const controls = orbit(stage, camera, new THREE.Vector3(0, 1.2, 0), { speed: .4 });

  // Tanah + jalan
  const ground = new THREE.Mesh(new THREE.CircleGeometry(11, 44),
    new THREE.MeshStandardMaterial({ color: 0xd9e6c8, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  box(20, .06, 2.6, new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: .95 }), 0, .03, 3.6, scene);
  for (let i = 0; i < 9; i++)
    box(1.1, .08, .18, MAT.krem, -8 + i * 2, .05, 3.6, scene);
  box(2.2, .06, 6.5, new THREE.MeshStandardMaterial({ color: 0x5a5a5a, roughness: .95 }), 1.8, .03, .4, scene);

  // Bangunan warung: dinding krem, atap oranye, papan nama, etalase
  const warung = new THREE.Group(); warung.position.set(-1.2, 0, -1.4); scene.add(warung);
  box(5.6, 2.7, 3.6, MAT.krem, 0, 1.35, 0, warung);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.7, 4), MAT.oranye);
  roof.position.y = 3.55; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, .72);
  roof.castShadow = true; warung.add(roof);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.4, .8, .14),
    [MAT.kuning, MAT.kuning, MAT.kuning, MAT.kuning,
     new THREE.MeshBasicMaterial({ map: textTexture("DAPUR 21", "#ffc93c", "#3a2415", 640, 160, 84) }), MAT.kuning]);
  sign.position.set(0, 2.95, 1.86); sign.castShadow = true; warung.add(sign);
  box(3.6, 1.5, .5, MAT.kaca, -.6, 1.05, 1.85, warung); // etalase kaca
  box(3.8, .16, .7, MAT.oranye, -.6, 1.88, 1.85, warung);
  box(1.0, 2.0, .12, MAT.cokelat, 1.9, 1.0, 1.84, warung); // pintu
  for (let i = 0; i < 3; i++) { // meja luar
    cyl(.55, .55, .1, MAT.krem, -2.2 + i * 1.7, .78, 3.1, warung, 20);
    cyl(.07, .07, .78, MAT.cokelat, -2.2 + i * 1.7, .39, 3.1, warung, 10);
  }
  // Pohon sederhana
  for (const [x, z] of [[3.6, -2.6], [-5.2, -3.2], [4.6, 1.2]]) {
    cyl(.14, .18, 1.3, MAT.cokelat, x, .65, z, scene, 10);
    ball(.95, MAT.hijau, x, 1.95, z, scene);
    ball(.65, MAT.hijau, x + .55, 1.55, z + .3, scene);
  }

  // Pin lokasi berdenyut di atas warung
  const pin = new THREE.Group(); pin.position.set(-1.2, 5.6, -1.4); scene.add(pin);
  const pinHead = ball(.55, MAT.oranye, 0, .35, 0, pin);
  const pinTip = new THREE.Mesh(new THREE.ConeGeometry(.34, .95, 20), MAT.oranye);
  pinTip.rotation.x = Math.PI; pinTip.position.y = -.35; pinTip.castShadow = true; pin.add(pinTip);
  ball(.24, MAT.krem, 0, .35, .42, pin);
  const pulse = new THREE.Mesh(new THREE.RingGeometry(.7, .86, 40),
    new THREE.MeshBasicMaterial({ color: 0xe8501e, transparent: true, opacity: .6, side: THREE.DoubleSide }));
  pulse.rotation.x = -Math.PI / 2; pulse.position.set(-1.2, .08, -1.4); scene.add(pulse);

  // Rute animasi: titik-titik dari jalan utama ke warung
  const routePoints = [];
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-9, .18, 3.6),
    new THREE.Vector3(-3, .18, 3.6),
    new THREE.Vector3(1.8, .18, 3.4),
    new THREE.Vector3(1.8, .18, .6),
    new THREE.Vector3(-.4, .18, .9),
    new THREE.Vector3(-1.2, .18, .5),
  ]);
  for (let i = 0; i < 26; i++) {
    const dot = ball(.13, MAT.kuning, 0, 0, 0, scene);
    dot.castShadow = false;
    routePoints.push({ dot, u: i / 26 });
  }

  return {
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      pin.position.y = 5.6 + Math.sin(t * 2) * .22;
      pin.rotation.y = t * .8;
      const p = (t % 1.8) / 1.8;
      pulse.scale.setScalar(1 + p * 2.6);
      pulse.material.opacity = .6 * (1 - p);
      routePoints.forEach((rp) => {
        const u = (rp.u + t * .07) % 1;
        const pos = curve.getPoint(u);
        rp.dot.position.copy(pos);
        rp.dot.scale.setScalar(.7 + Math.sin(u * Math.PI) * .7);
      });
      controls.update();
      renderer.render(scene, camera);
    },
  };
};

/* ================= Inisialisasi lazy + loop render ================= */
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .05);
  const t = clock.elapsedTime;
  activeScenes.forEach((entry) => { if (entry.visible) entry.api.tick(t, dt); });
}
animate();

const initObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const stage = entry.target;
    const name = stage.dataset.scene;
    if (entry.isIntersecting && !activeScenes.has(name)) {
      if (HEAVY.has(name) && (smallScreen() || reducedMotion)) return; // fallback tetap tampil
      try {
        const api = sceneFactories[name](stage);
        stage.classList.add("is-3d");
        api.resize();
        new ResizeObserver(() => api.resize()).observe(stage);
        activeScenes.set(name, { api, visible: true });
      } catch (err) {
        console.warn(`Scene ${name} gagal dibuat, fallback dipakai.`, err);
      }
    }
    const rec = activeScenes.get(name);
    if (rec) rec.visible = entry.isIntersecting;
  });
}, { rootMargin: "240px 0px" });

document.querySelectorAll("[data-scene]").forEach((stage) => initObserver.observe(stage));
