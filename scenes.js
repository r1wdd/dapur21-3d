/* Warung Dapur21 — scene Three.js. Dimuat setelah ui.js; state
   bersama ada di window.D21. Kalau CDN Three.js gagal, file ini
   saja yang gagal dan UI tetap jalan. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const D21 = window.D21;
const { MENUS, NASIBOX, reducedMotion, smallScreen } = D21;
const nasiboxState = D21.nasiboxState;

/* ================= Three.js: manajer scene =================
   Tiap scene lazy-init saat mendekat viewport, render pause saat
   tidak terlihat. Scene berat (etalase, prasmanan) tidak dibuat
   di layar kecil / reduced-motion — fallback HTML tetap tampil. */
const HEAVY = new Set(["etalase", "prasmanan"]);
const sceneFactories = {};
const activeScenes = new Map();

const SCENE_LABELS = {
  etalase: "Etalase 3D interaktif Warung Dapur21. Seret untuk memutar, atau pakai tombol menu di bawahnya.",
  nasibox: "Kotak nasi box 3D yang isinya berubah mengikuti pilihan lauk, pendamping, dan sayur",
  prasmanan: "Meja prasmanan 3D berisi 16 piring menu yang disusuri kamera mengikuti guliran halaman",
  tumpeng: "Tumpeng 3D berputar dikelilingi lauk. Klik lauk atau tombol paket untuk info paket acara.",
  peta: "Peta 3D mini Warung Dapur21 dengan pin lokasi dan rute dari jalan utama",
};
function makeRenderer(stage, dprMax = 1.5) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const label = SCENE_LABELS[stage.dataset.scene];
  if (label) {
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.setAttribute("aria-label", label);
  } else {
    // Hero hanya partikel dekoratif di atas foto yang sudah ber-alt.
    renderer.domElement.setAttribute("aria-hidden", "true");
  }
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
const photoCache = new Map();
function photoTexture(file, zoom = 1) {
  const key = `${file}|${zoom}`;
  if (photoCache.has(key)) return photoCache.get(key);
  const t = texLoader.load(`assets/menu/${file}.jpg`);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (zoom > 1) { const k = 1 / zoom; t.repeat.set(k, k); t.offset.set((1 - k) / 2, (1 - k) / 2); }
  photoCache.set(key, t);
  return t;
}
/* Klik sungguhan, bukan awal drag orbit: hanya picu bila pointer
   nyaris tidak bergerak dan dilepas cepat. Mengembalikan cleanup. */
function onTap(el, handler) {
  let down = null;
  const onDown = (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  const onUp = (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const dt = performance.now() - down.t;
    down = null;
    if (moved < 6 && dt < 500) handler(e);
  };
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointerup", onUp);
  return () => {
    el.removeEventListener("pointerdown", onDown);
    el.removeEventListener("pointerup", onUp);
  };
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

/* ---------- Scene: Hero — partikel bumbu halus di sekitar foto ---------- */
sceneFactories.hero = (stage) => {
  const { renderer, resize } = makeRenderer(stage, 1.5);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
  camera.position.set(0, 0, 11); camera.lookAt(0, 0, 0);

  // Uap lembut: titik kecil transparan naik perlahan di atas foto
  const COUNT = 90, pos = new Float32Array(COUNT * 3), seed = [];
  for (let i = 0; i < COUNT; i++) seed.push(Math.random());
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const steam = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xfff7ea, size: .09, transparent: true, opacity: .38, depthWrite: false }));
  scene.add(steam);

  // Bahan kecil melayang di tepi lingkaran foto (tidak menimpa makanan)
  const floaters = [];
  const chiliMat = new THREE.MeshStandardMaterial({ color: 0xd63a1e, roughness: .45 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x5da85c, roughness: .7 });
  scene.add(new THREE.HemisphereLight(0xfff7ea, 0x123a2a, 1.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(4, 6, 8); scene.add(sun);
  for (let i = 0; i < 10; i++) {
    const kind = i % 3; let m;
    if (kind === 0) { m = new THREE.Mesh(new THREE.ConeGeometry(.11, .62, 10), chiliMat); m.rotation.z = 2.3; }
    else if (kind === 1) { m = ball(.26, leafMat, 0, 0, 0, scene); m.scale.set(1.6, .16, .7); }
    else { m = ball(.2, chiliMat, 0, 0, 0, scene); }
    const a = (i / 10) * Math.PI * 2 + .3;
    const r = 4.35 + (i % 3) * .35;
    m.position.set(Math.cos(a) * r, Math.sin(a) * r, .6);
    m.castShadow = false; scene.add(m);
    floaters.push({ m, a, r, y: m.position.y });
  }

  return {
    scene, renderer, controls: null,
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      for (let i = 0; i < COUNT; i++) {
        const p = (t * .07 + seed[i]) % 1;
        const ang = seed[i] * Math.PI * 2;
        pos[i * 3] = Math.cos(ang) * (1.2 + seed[i] * 2.2) + Math.sin(p * 6 + seed[i] * 20) * .3;
        pos[i * 3 + 1] = -1 + p * 5.6;
        pos[i * 3 + 2] = .8;
      }
      geo.attributes.position.needsUpdate = true;
      floaters.forEach((f, i) => {
        f.m.position.y = f.y + Math.sin(t * 1.1 + i * 1.7) * .22;
        f.m.rotation.y += dt * .7;
        f.m.rotation.x += dt * .3;
      });
      renderer.render(scene, camera);
    },
  };
};

/* ---------- Scene: Etalase 3D ---------- */
sceneFactories.etalase = (stage) => {
  const { renderer, resize } = makeRenderer(stage);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xfff3df);
  scene.fog = new THREE.Fog(0xfff3df, 24, 42);
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
  camera.position.set(6.2, 4.7, 8.4);
  baseLights(scene);
  const warm = new THREE.PointLight(0xffc93c, 12, 12);
  warm.position.set(-2, 5.4, 2.5); scene.add(warm);
  const controls = orbit(stage, camera, new THREE.Vector3(-.3, 3.0, 0));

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
  // Panel + garis vertikal di muka counter agar tidak bidang polos
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xd6451a, roughness: .68 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xffc93c, roughness: .5 });
  for (let i = 0; i < 9; i++) box(.09, 1.72, .05, panelMat, -4.4 + i * 1.1, 1.2, 1.82, scene);
  box(9.9, .1, .06, trimMat, 0, 2.08, 1.82, scene);
  box(9.9, .1, .06, MAT.cokelat, 0, .34, 1.82, scene);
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

  const trayPhotos = ["ayamgp", "ayambkr", "sotoayam", "tumiskg", "lele", "tumiscm"];
  let trayIndex = 0;
  function foodTray(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const warmSteel = new THREE.MeshStandardMaterial({ color: 0xcbb59a, roughness: .38, metalness: .45 });
    box(1.92, .3, 1.34, warmSteel, 0, .15, 0, g);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.2),
      new THREE.MeshStandardMaterial({ map: photoTexture(trayPhotos[trayIndex++ % 6], 1.5), roughness: .5 }));
    top.rotation.x = -Math.PI / 2; top.position.y = .31; top.receiveShadow = true; g.add(top);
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
  cyl(.72, .72, .1, MAT.tan, 3.55, 3.12, -.55, scene);
  cyl(.62, .54, .72, MAT.baja, 3.55, 3.52, -.55, scene);
  cyl(.67, .67, .13, MAT.krem, 3.55, 3.94, -.55, scene);
  ball(.13, MAT.cokelat, 3.55, 4.1, -.55, scene);
  const steam = makeSteam(scene, new THREE.Vector3(3.55, 4.18, -.55), 28, .24);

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
  tray.position.set(STATIONS[D21.etalaseIndex].x, 2.57, 1.65);

  // Tanpa label melayang 3D — info menu cukup di panel HTML.

  let current = D21.etalaseIndex, targetX = STATIONS[current].x, lift = 0, idleTimer = 0, tourClock = current * 3.2;
  const title = document.getElementById("etalaseTitle");
  const text = document.getElementById("etalaseText");
  const buttons = [...stage.querySelectorAll("[data-etalase]")];
  function select(i, fromUser = true) {
    current = i; D21.etalaseIndex = i; targetX = STATIONS[i].x;
    title.textContent = STATIONS[i].name;
    text.textContent = `Stasiun ${i + 1} dari 3 — pesan via WhatsApp atau aplikasi antar.`;
    buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    if (fromUser) {
      controls.autoRotate = false; clearTimeout(idleTimer);
      idleTimer = setTimeout(() => { controls.autoRotate = !reducedMotion; }, 6000);
    }
  }
  const buttonHandlers = buttons.map((b) => {
    const h = () => select(Number(b.dataset.etalase));
    b.addEventListener("click", h);
    return [b, h];
  });
  select(current, false);
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
  const removeTap = onTap(renderer.domElement, (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    if (ray.intersectObject(dome)[0]) select((current + 1) % 3);
  });

  return {
    scene, renderer, controls,
    dispose() { clearTimeout(idleTimer); removeTap(); buttonHandlers.forEach(([b, h]) => b.removeEventListener("click", h)); },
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
  scene.background = new THREE.Color(0xfff3df);
  scene.fog = new THREE.Fog(0xfff3df, 20, 36);
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  camera.position.set(6.4, 6.6, 9.2);
  baseLights(scene);
  const controls = orbit(stage, camera, new THREE.Vector3(0, 1.15, -.5), { speed: .45 });

  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 44), MAT.krem2);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const boxGroup = new THREE.Group(); scene.add(boxGroup);
  const karton = new THREE.MeshStandardMaterial({ color: 0xe6c493, roughness: .92 });
  const kartonDalam = new THREE.MeshStandardMaterial({ color: 0xf3ddba, roughness: .92 });
  // Alas + dinding kotak terbuka
  box(5.4, .22, 4.0, karton, 0, .11, 0, boxGroup);
  box(5.4, 1.0, .16, karton, 0, .6, 1.92, boxGroup);
  box(5.4, 1.0, .16, karton, 0, .6, -1.92, boxGroup);
  box(.16, 1.0, 4.0, karton, -2.62, .6, 0, boxGroup);
  box(.16, 1.0, 4.0, karton, 2.62, .6, 0, boxGroup);
  // Tutup terbuka miring ke belakang
  const lidTop = new THREE.MeshStandardMaterial({
    map: textTexture("DAPUR 21 · NASI BOX", "#e8c48d", "#3a2415", 640, 200, 62), roughness: .9 });
  const lid = new THREE.Mesh(new THREE.BoxGeometry(5.0, .12, 3.1),
    [karton, karton, lidTop, kartonDalam, karton, karton]);
  lid.position.set(0, 1.78, -2.85); lid.rotation.x = -.92;
  lid.castShadow = true; boxGroup.add(lid);
  // Sekat: nasi besar kiri, tiga sekat kanan
  box(.14, .8, 3.7, kartonDalam, -.2, .55, 0, boxGroup);
  box(2.5, .8, .14, kartonDalam, 1.25, .55, -.62, boxGroup);
  box(2.5, .8, .14, kartonDalam, 1.25, .55, .62, boxGroup);

  // Daun pisang hijau di dasar kotak
  const daun = new THREE.Mesh(new THREE.PlaneGeometry(5.05, 3.65),
    new THREE.MeshStandardMaterial({ color: 0x2e7d46, roughness: .85 }));
  daun.rotation.x = -Math.PI / 2; daun.position.y = .24; daun.receiveShadow = true;
  boxGroup.add(daun);
  // Nasi: gundukan krem + permukaan foto soto/nasi
  const nasiTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d"); g.fillStyle = "#fff6e6"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = ["#ffffff", "#f3e5c8", "#e9d5ae"][i % 3];
      g.save(); g.translate(Math.random() * 256, Math.random() * 256);
      g.rotate(Math.random() * Math.PI); g.fillRect(-4, -1.2, 8, 2.4); g.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
    t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const nasi = new THREE.Mesh(new THREE.SphereGeometry(1.02, 36, 24),
    new THREE.MeshStandardMaterial({ map: nasiTex, roughness: .8, bumpMap: nasiTex, bumpScale: .5 }));
  nasi.position.set(-1.45, .42, 0); nasi.scale.set(1.02, .62, 1.5);
  nasi.castShadow = true; nasi.receiveShadow = true; boxGroup.add(nasi);
  const slots = [
    { key: "lauk", x: 1.25, z: -1.25 },
    { key: "pendamping", x: 1.25, z: 0 },
    { key: "sayur", x: 1.25, z: 1.25 },
  ].map((s) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .65 });
    const mound = ball(.72, mat, s.x, .48, s.z, boxGroup);
    mound.scale.set(1.5, .5, .8);
    const topMat = new THREE.MeshStandardMaterial({ roughness: .5 });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 1.12), topMat);
    top.rotation.x = -Math.PI / 2; top.position.set(s.x, .86, s.z);
    top.receiveShadow = true; boxGroup.add(top);
    return { ...s, mat, top, topMat, pop: 0 };
  });

  D21.nasiboxSceneApi = {
    setFillings(state) {
      slots.forEach((slot) => {
        const opt = NASIBOX[slot.key][state[slot.key]];
        slot.mat.color.setHex(opt.color);
        slot.topMat.map = photoTexture(opt.file, 1.9);
        slot.topMat.needsUpdate = true;
        slot.pop = 1;
      });
    },
  };
  D21.nasiboxSceneApi.setFillings(nasiboxState);
  slots.forEach((s) => { s.pop = 0; });

  return {
    scene, renderer, controls,
    dispose() { if (D21.nasiboxSceneApi) D21.nasiboxSceneApi = null; },
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      slots.forEach((slot) => {
        slot.pop = Math.max(0, slot.pop - dt * 2.2);
        const s = 1 + Math.sin(slot.pop * Math.PI) * .14;
        slot.top.scale.set(s, s, 1);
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
  scene.background = new THREE.Color(0x0c2a1e);
  scene.fog = new THREE.Fog(0x0c2a1e, 14, 34);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 100);
  baseLights(scene, 2.1);
  const warm = new THREE.PointLight(0xffc93c, 20, 20);
  warm.position.set(0, 4.4, 4.2); scene.add(warm);

  const SPACING = 3.5;
  const tableLength = SPACING * (MENUS.length - 1) + 7;
  // Dinding belakang hijau gelap + panel kayu vertikal agar tidak kehampaan
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(tableLength + 26, 14),
    new THREE.MeshStandardMaterial({ color: 0x103626, roughness: 1 }));
  wall.position.set(0, 5.5, -4.6); wall.receiveShadow = true; scene.add(wall);
  // Panel dinding lebar bernuansa, tanpa tiang vertikal
  for (let x = -tableLength / 2; x <= tableLength / 2; x += 7)
    box(6.4, 7.6, .1, new THREE.MeshStandardMaterial({ color: 0x143d2a, roughness: 1 }), x, 4.2, -4.5, scene);
  // Meja kayu panjang memenuhi frame
  const woodTex = (() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#7a4a24"; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = `rgba(${40 + Math.random() * 60},${22 + Math.random() * 34},10,${.25 + Math.random() * .4})`;
      g.lineWidth = 1 + Math.random() * 3;
      g.beginPath();
      const y = Math.random() * 128;
      g.moveTo(0, y); g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y + 3); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.repeat.x = 10;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const tableTop = box(tableLength, .34, 4.3,
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: .8 }), 0, 1.02, 0, scene);
  box(tableLength, .14, 4.55, MAT.oranye, 0, .82, 0, scene); // lis oranye meja
  for (let i = 0; i < 7; i++)
    box(.42, .95, 3.4, MAT.cokelat, -tableLength / 2 + 2.4 + i * (tableLength - 4.8) / 6, .475, 0, scene);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(tableLength + 34, 34),
    new THREE.MeshStandardMaterial({ color: 0x081f15, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Lampu gantung hangat di atas meja
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffc93c, emissive: 0xffb52e, emissiveIntensity: 1.8 });
  for (let x = -tableLength / 2 + 3; x <= tableLength / 2 - 2; x += 7) {
    cyl(.03, .03, 1.7, MAT.cokelat, x, 5.9, -.6, scene, 8);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.62, .55, 24, 1, true), MAT.oranye);
    shade.position.set(x, 5.05, -.6); shade.castShadow = true; scene.add(shade);
    const bulb = ball(.17, bulbMat, x, 4.82, -.6, scene); bulb.castShadow = false;
  }

  // 16 piring besar bertekstur foto asli, tanpa label 3D
  const plates = MENUS.map((m, i) => {
    const x = (i - (MENUS.length - 1) / 2) * SPACING;
    const g = new THREE.Group(); g.position.set(x, 1.19, (i % 2 ? .62 : -.62));
    scene.add(g);
    cyl(1.5, 1.05, .22, MAT.krem, 0, .11, 0, g, 44);
    const top = new THREE.Mesh(new THREE.CircleGeometry(1.36, 44),
      new THREE.MeshStandardMaterial({ map: photoTexture(m.file), roughness: .5 }));
    top.rotation.x = -Math.PI / 2; top.position.y = .23; top.receiveShadow = true; g.add(top);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, .035, 8, 48), MAT.kuning);
    ring.rotation.x = Math.PI / 2; ring.position.y = .2; g.add(ring);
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
    scene, renderer, controls: null,
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      const target = scrollProgress();
      progress += (target - progress) * (1 - Math.exp(-dt / .25));
      const firstX = plates[0].x, lastX = plates[plates.length - 1].x;
      const camX = firstX + (lastX - firstX) * progress;
      camera.position.set(camX, 3.05, 6.3);
      camera.lookAt(camX, 1.0, -.3);
      warm.position.x = camX;
      const idx = Math.round(progress * (MENUS.length - 1));
      if (idx !== shownIndex) {
        shownIndex = idx;
        title.textContent = MENUS[idx].name;
        text.textContent = `Piring ${idx + 1} dari 16 · ${MENUS[idx].cat}`;
      }
      plates.forEach((p, i) => {
        p.g.position.y = 1.19 + (i === idx ? Math.sin(t * 2.2) * .05 + .08 : 0);
        const s = i === idx ? 1.07 : 1;
        p.g.scale.set(s, 1, s);
      });
      renderer.render(scene, camera);
    },
  };
};

/* ---------- Scene: Tumpeng Berputar ---------- */
sceneFactories.tumpeng = (stage) => {
  const { renderer, resize } = makeRenderer(stage);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xfff3df);
  scene.fog = new THREE.Fog(0xfff3df, 18, 34);
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  camera.position.set(0, 4.2, 9.2);
  baseLights(scene);
  const controls = orbit(stage, camera, new THREE.Vector3(0, 1.5, 0), { speed: .55 });

  const floor = new THREE.Mesh(new THREE.CircleGeometry(9.5, 44), MAT.krem2);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const group = new THREE.Group(); scene.add(group);
  // Tampah anyaman cokelat + daun pisang
  const weaveTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#9a6a35"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      g.fillStyle = (i + j) % 2 ? "#b07f42" : "#855a2a";
      g.fillRect(i * 16, j * 16, 15, 15);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  cyl(3.55, 3.2, .24, new THREE.MeshStandardMaterial({ map: weaveTex, roughness: .9 }), 0, .12, 0, group, 48);
  cyl(3.25, 3.25, .07, new THREE.MeshStandardMaterial({ color: 0x2e7d46, roughness: .85 }), 0, .28, 0, group, 48);
  // Kerucut nasi kuning bertekstur butiran (canvas noise), tidak mulus sempurna
  const riceTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#f5b93c"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = ["#ffc93c", "#eda92a", "#ffd97a", "#e59a1e"][i % 4];
      g.save();
      g.translate(Math.random() * 256, Math.random() * 256);
      g.rotate(Math.random() * Math.PI);
      g.fillRect(-4, -1.2, 8, 2.4);
      g.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const coneGeo = new THREE.ConeGeometry(2.0, 2.05, 48, 6);
  const posAttr = coneGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    if (y > -.98 && y < .98) {
      const n = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * .035;
      posAttr.setX(i, posAttr.getX(i) * n);
      posAttr.setZ(i, posAttr.getZ(i) * n);
    }
  }
  coneGeo.computeVertexNormals();
  const cone = new THREE.Mesh(coneGeo,
    new THREE.MeshStandardMaterial({ map: riceTex, roughness: .75, bumpMap: riceTex, bumpScale: .6 }));
  cone.position.y = 1.34; cone.castShadow = true; group.add(cone);
  const chiliTop = new THREE.Mesh(new THREE.ConeGeometry(.09, .42, 10),
    new THREE.MeshStandardMaterial({ color: 0xd63a1e, roughness: .45 }));
  chiliTop.position.set(.1, 2.52, 0); chiliTop.rotation.z = .8; group.add(chiliTop);
  ball(.13, MAT.hijau, -.14, 2.42, .08, group);
  for (let i = 0; i < 6; i++) { // telur puyuh mengelilingi dasar tumpeng
    const a = i / 6 * Math.PI * 2 + .4;
    const egg = ball(.17, new THREE.MeshStandardMaterial({ color: 0xf3ddba, roughness: .55 }),
      Math.cos(a) * 2.08, .48, Math.sin(a) * 2.08, group);
    egg.scale.set(1, 1.18, 1);
  }

  // Lauk sekeliling: piring kecil bertekstur foto asli, 3 kelompok = 3 paket
  const groupPhotos = [["ayambkr", "ayamgp"], ["ayamkp", "lele"], ["tumisbcs", "tumiskg"]];
  const laukGroups = groupPhotos.map((photos, gi) => {
    const g = new THREE.Group(); group.add(g);
    const jitter = [.12, -.18, .2, -.08];
    for (let i = 0; i < 4; i++) {
      const a = (gi / 3 + i / 12) * Math.PI * 2 + jitter[i] * .35;
      const rr = 2.62 + jitter[i];
      const px = Math.cos(a) * rr, pz = Math.sin(a) * rr;
      const leaf = cyl(.78, .78, .05, new THREE.MeshStandardMaterial({ color: 0x2e7d46, roughness: .85 }), px, .34, pz, g, 24);
      leaf.scale.set(1.15, 1, .9); leaf.rotation.y = a;
      const mound = new THREE.Mesh(new THREE.SphereGeometry(.62, 26, 18),
        new THREE.MeshStandardMaterial({ map: photoTexture(photos[i % 2], 1.6), roughness: .6 }));
      mound.position.set(px, .5, pz);
      mound.scale.set(1.12, .58, .95); mound.rotation.y = a * 2;
      mound.castShadow = true; mound.userData.paket = gi; g.add(mound);
      for (let k = 0; k < 3; k++) // taburan cabai/daun kecil di atas gundukan
        ball(.07, k % 2 ? MAT.hijau : MAT.oranye,
          px + Math.sin(a + k * 2.1) * .3, .84, pz + Math.cos(a + k * 2.1) * .26, g);
    }
    return g;
  });
  const steam = makeSteam(scene, new THREE.Vector3(0, 2.75, 0), 18, .2);

  // Partikel bumbu kecil halus melayang
  const BUMBU = 70, bPos = new Float32Array(BUMBU * 3), bSeed = [];
  for (let i = 0; i < BUMBU; i++) bSeed.push(Math.random());
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
  const bumbu = new THREE.Points(bGeo, new THREE.PointsMaterial({
    color: 0xe8501e, size: .07, transparent: true, opacity: .55, depthWrite: false }));
  scene.add(bumbu);

  let highlighted = D21.paketIndex;
  D21.tumpengSceneApi = { highlight(i) { highlighted = i; } };
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
  const removeTap = onTap(renderer.domElement, (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hits = ray.intersectObjects(laukGroups, true);
    if (hits[0] && hits[0].object.userData.paket !== undefined)
      D21.selectPaket(hits[0].object.userData.paket);
  });

  return {
    scene, renderer, controls,
    dispose() { removeTap(); if (D21.tumpengSceneApi) D21.tumpengSceneApi = null; },
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      laukGroups.forEach((g, i) => {
        const target = i === highlighted ? 1.1 : 1;
        const s = g.scale.x + (target - g.scale.x) * (1 - Math.exp(-dt / .2));
        g.scale.set(s, 1, s);
      });
      for (let i = 0; i < BUMBU; i++) {
        const a = bSeed[i] * Math.PI * 2 + t * .12;
        const r = 3.6 + bSeed[i] * 1.8;
        bPos[i * 3] = Math.cos(a) * r;
        bPos[i * 3 + 1] = .7 + ((bSeed[i] * 4 + t * .18) % 4);
        bPos[i * 3 + 2] = Math.sin(a) * r;
      }
      bGeo.attributes.position.needsUpdate = true;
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
  scene.background = new THREE.Color(0xeaf2dc);
  scene.fog = new THREE.Fog(0xeaf2dc, 24, 44);
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
  camera.position.set(8.2, 7.0, 10.8);
  baseLights(scene);
  const controls = orbit(stage, camera, new THREE.Vector3(-.5, 1.7, .2), { speed: .35 });

  // Tanah + jalan
  const ground = new THREE.Mesh(new THREE.CircleGeometry(11, 44),
    new THREE.MeshStandardMaterial({ color: 0xd9e6c8, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  box(15.5, .06, 2.6, new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: .95 }), 0, .03, 3.6, scene);
  for (let i = 0; i < 9; i++)
    box(1.1, .08, .18, MAT.krem, -7 + i * 1.75, .05, 3.6, scene);
  box(2.2, .06, 6.5, new THREE.MeshStandardMaterial({ color: 0x5a5a5a, roughness: .95 }), 1.8, .03, .4, scene);

  // Bangunan warung: dinding krem, atap oranye, papan nama, etalase
  const warung = new THREE.Group(); warung.position.set(-1.2, 0, -1.4); scene.add(warung);
  box(5.6, 2.7, 3.6, MAT.krem, 0, 1.35, 0, warung);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.7, 4), MAT.oranye);
  roof.position.y = 3.55; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, .72);
  roof.castShadow = true; warung.add(roof);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(4.1, .95, .14),
    [MAT.kuning, MAT.kuning, MAT.kuning, MAT.kuning,
     new THREE.MeshBasicMaterial({ map: textTexture("DAPUR 21", "#ffc93c", "#3a2415", 640, 160, 84) }), MAT.kuning]);
  sign.position.set(0, 2.42, 1.98); sign.castShadow = true; warung.add(sign);
  box(3.6, 1.5, .5, MAT.kaca, -.6, 1.05, 1.85, warung); // etalase kaca
  box(3.8, .16, .7, MAT.oranye, -.6, 1.88, 1.85, warung);
  box(1.0, 2.0, .12, MAT.cokelat, 1.9, 1.0, 1.84, warung); // pintu
  ball(.06, MAT.kuning, 1.55, 1.0, 1.94, warung); // gagang pintu
  // Jendela berbingkai + kanopi oranye
  for (const wx of [-2.35, 2.35]) {
    box(.95, .95, .1, MAT.cokelat, wx, 1.75, 1.84, warung);
    box(.8, .8, .12, new THREE.MeshStandardMaterial({ color: 0xbfe3ef, roughness: .2, metalness: .3 }), wx, 1.75, 1.85, warung);
    box(.06, .8, .13, MAT.cokelat, wx, 1.75, 1.86, warung);
  }
  const awning = box(4.2, .1, 1.0, MAT.oranye2, -.6, 2.02, 2.2, warung);
  awning.rotation.x = .38;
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
  const pin = new THREE.Group(); pin.position.set(-1.2, 4.95, -1.4); scene.add(pin);
  const pinHead = ball(.55, MAT.oranye, 0, .35, 0, pin);
  const pinTip = new THREE.Mesh(new THREE.ConeGeometry(.34, .95, 20), MAT.oranye);
  pinTip.rotation.x = Math.PI; pinTip.position.y = -.35; pinTip.castShadow = true; pin.add(pinTip);
  ball(.24, MAT.krem, 0, .35, .42, pin);
  const pulse = new THREE.Mesh(new THREE.RingGeometry(.7, .86, 40),
    new THREE.MeshBasicMaterial({ color: 0xe8501e, transparent: true, opacity: .6, side: THREE.DoubleSide }));
  pulse.rotation.x = -Math.PI / 2; pulse.position.set(-1.2, .08, -1.4); scene.add(pulse);

  // Rute: garis putus-putus jelas dari jalan utama ke warung + satu titik berjalan
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.2, .16, 3.6),
    new THREE.Vector3(-3, .16, 3.6),
    new THREE.Vector3(1.8, .16, 3.4),
    new THREE.Vector3(1.8, .16, .6),
    new THREE.Vector3(-.4, .16, .95),
    new THREE.Vector3(-1.2, .16, .55),
  ]);
  const routeGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(90));
  const route = new THREE.Line(routeGeo, new THREE.LineDashedMaterial({
    color: 0xe8501e, dashSize: .42, gapSize: .3, linewidth: 2 }));
  route.computeLineDistances();
  scene.add(route);
  const routeDot = ball(.17, MAT.oranye, 0, .2, 0, scene);
  routeDot.castShadow = false;
  const routeRing = new THREE.Mesh(new THREE.TorusGeometry(.3, .045, 8, 24), MAT.kuning);
  routeRing.rotation.x = Math.PI / 2; scene.add(routeRing);

  return {
    scene, renderer, controls,
    resize() { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    tick(t, dt) {
      pin.position.y = 4.95 + Math.sin(t * 2) * .14;
      const p = (t % 1.8) / 1.8;
      pulse.scale.setScalar(1 + p * 2.6);
      pulse.material.opacity = .6 * (1 - p);
      const u = (t * .055) % 1;
      const pos = curve.getPoint(u);
      routeDot.position.copy(pos);
      routeRing.position.set(pos.x, .14, pos.z);
      routeRing.scale.setScalar(1 + Math.sin(t * 5) * .15);
      controls.update();
      renderer.render(scene, camera);
    },
  };
};

/* ================= Inisialisasi lazy + loop render =================
   Batas 3 renderer hidup sekaligus dan scene di-dispose 2,5 detik
   setelah keluar viewport, supaya konteks WebGL tidak menumpuk
   (browser membatasi jumlahnya, mobile paling dulu kena). Scene
   yang kembali terlihat dibuat ulang dari state di window.D21. */
const MAX_RENDERERS = 3;
const DISPOSE_DELAY = 2500;
const sharedMaterials = new Set(Object.values(MAT));

function disposeScene(name) {
  const entry = activeScenes.get(name);
  if (!entry) return;
  activeScenes.delete(name);
  clearTimeout(entry.disposeTimer);
  entry.ro?.disconnect();
  const { api, stage } = entry;
  try { api.dispose?.(); } catch (err) { console.warn(`Dispose scene ${name} bermasalah.`, err); }
  const cachedTextures = new Set(photoCache.values());
  api.scene?.traverse((obj) => {
    obj.geometry?.dispose();
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const mat of mats) {
      if (sharedMaterials.has(mat)) continue;
      if (mat.map && !cachedTextures.has(mat.map)) mat.map.dispose();
      mat.dispose();
    }
  });
  api.controls?.dispose();
  api.renderer?.dispose();
  api.renderer?.forceContextLoss();
  api.renderer?.domElement.remove();
  stage.classList.remove("is-3d");
}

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
    const rec = activeScenes.get(name);
    if (entry.isIntersecting) {
      if (rec) {
        rec.visible = true;
        clearTimeout(rec.disposeTimer);
        return;
      }
      if (reducedMotion) return; // fallback HTML tetap tampil
      if (HEAVY.has(name) && smallScreen()) return;
      // Jaga batas renderer: buang scene tersembunyi tertua dulu.
      while (activeScenes.size >= MAX_RENDERERS) {
        const hidden = [...activeScenes.entries()].find(([, e]) => !e.visible);
        if (!hidden) break;
        disposeScene(hidden[0]);
      }
      try {
        const api = sceneFactories[name](stage);
        stage.classList.add("is-3d");
        api.resize();
        const ro = new ResizeObserver(() => api.resize());
        ro.observe(stage);
        activeScenes.set(name, { api, stage, ro, visible: true, disposeTimer: 0 });
      } catch (err) {
        console.warn(`Scene ${name} gagal dibuat, fallback dipakai.`, err);
      }
    } else if (rec) {
      rec.visible = false;
      clearTimeout(rec.disposeTimer);
      rec.disposeTimer = setTimeout(() => disposeScene(name), DISPOSE_DELAY);
    }
  });
}, { rootMargin: "240px 0px" });

document.querySelectorAll("[data-scene]").forEach((stage) => initObserver.observe(stage));
