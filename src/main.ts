import "@fontsource/fredoka/latin-500.css";
import "@fontsource/fredoka/latin-600.css";
import "@fontsource/fredoka/latin-700.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "./styles.css";
import * as THREE from "three";
import { Engine } from "./render/engine";
import { View } from "./render/view";
import { LEVELS, Sim, type LevelDef } from "./game/sim";
import { drive } from "./game/autopilot";
import { SaveStore, levelRec } from "./core/save";
import { BOOKS, claimRun, grantCard, grantFullBook, pickOpenBook, type Book, type BookReward } from "./core/rewards";
import booksData from "./data/books.json";
import { adaptLevel, challengeMul, helpActive, recordRun } from "./core/adaptive";
import { sound } from "./core/audio";
import { applyAppViewport, bindVisibleViewport } from "./core/viewport";

const BOOKS_LIST = booksData as Book[];
void BOOKS;

const ui = document.getElementById("ui")!;
const numsEl = document.getElementById("nums")!;
const canvas = document.getElementById("game") as HTMLCanvasElement;
const store = new SaveStore();
const S = () => store.data;

sound.musicOn = S().settings.music;
sound.sfxOn = S().settings.sfx;

let eng: Engine;
applyAppViewport();
try {
  eng = new Engine(canvas);
  eng.setQuality(S().settings.quality);
} catch {
  ui.innerHTML = `<div class="err"><div><h2>Grafis 3D tidak tersedia</h2><p>Peramban ini tidak dapat menjalankan WebGL. Coba perbarui peramban atau aktifkan akselerasi perangkat keras.</p><button class="go hit" onclick="location.reload()">Muat ulang</button></div></div>`;
  throw new Error("WebGL");
}
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  store.save();
  ui.innerHTML = `<div class="err"><div><h2>Tampilan 3D terhenti</h2><p>Progresmu sudah tersimpan.</p><button class="go hit" onclick="location.reload()">Muat ulang</button></div></div>`;
});

let sim: Sim | null = null;
let view: View | null = null;
let paused = false;
let runId = "";
let ended = false;
let hint = "";
let hintT = 0;
let banner = "";
let bannerT = 0;
let currentLevel = LEVELS[0];
let joy: { id: number; x: number; y: number; dx: number; dy: number } | null = null;
let hudRebuildPending = false;
let joyWindowBound = false;
let toastT = 0;
const keys = new Set<string>();
const uji = new URLSearchParams(location.search).has("uji");

function fmt(n: number) { return Math.round(n).toLocaleString("id-ID"); }
function bookOf(id: string) { return BOOKS_LIST.find((b) => b.id === id)!; }
function cover(b: Book) { return `<img src="./${b.cover}" alt="Sampul ${b.title}" loading="lazy" />`; }

function showToast(text: string) {
  toastT = 1.8;
  const existing = ui.querySelector(".toast");
  if (existing) existing.textContent = text;
  else ui.insertAdjacentHTML("beforeend", `<div class="toast">${text}</div>`);
}

function showMenu() {
  sim = null; view?.dispose(); view = null; paused = false; ended = false;
  eng.world.loadRoom("bedroom");
  eng.world.setCastleOpen(0);
  const lv = adaptLevel(S());
  const next = continueLevel();
  ui.innerHTML = `
    <div class="menu hit">
      <div style="flex:1"></div>
      <div class="badge"><i></i>SEMUAIDE GITHUB</div>
      <h1 class="logo">PASUKAN<span>MINI</span></h1>
      <p class="tagline">Pimpin tentara mainan, rebut lima ruangan, buka buku petualangan.</p>
      <div class="dock">
        <div class="adapt">Tingkat bantuan ${lv}/10 · ${S().currency.coins.toLocaleString("id-ID")} keping</div>
        <button class="go" data-a="play">${next.id === 1 && !S().levels[1]?.wins ? "Main Level 1" : `Lanjut · ${next.name}`}</button>
        <button class="btn" data-a="levels">Pilih Ruangan</button>
        <button class="btn" data-a="books">Koleksi Buku · ${S().unlockedBookIds.length}/${BOOKS_LIST.length}</button>
        <button class="btn" data-a="settings">Pengaturan</button>
        <a class="btn portal" href="https://semuaide.github.io/">Kembali ke Portal</a>
      </div>
    </div>`;
}

function continueLevel() {
  const open = LEVELS.filter((l) => l.playable && S().unlockedLevels.includes(l.id));
  const unfinished = open.find((l) => !(S().levels[l.id]?.wins));
  return unfinished ?? open[open.length - 1] ?? LEVELS[0];
}

function showLevels() {
  ui.innerHTML = `<div class="sheet hit"><div class="panel">
    <h2>Lima Ruangan</h2>
    <p class="read">Menangkan satu ruangan untuk membuka ruangan berikutnya. Progres tersimpan di perangkat ini.</p>
    <div class="levels">${LEVELS.map((l) => {
      const open = S().unlockedLevels.includes(l.id) && l.playable;
      const rec = S().levels[l.id];
      return `<button class="levelbtn" data-a="start" data-v="${l.id}" ${open ? "" : "disabled"}>${l.id}. ${l.name}${rec?.wins ? " · menang" : ""}${open ? "" : " · terkunci"}</button>`;
    }).join("")}</div>
    <button class="btn" data-a="menu">Kembali</button>
  </div></div>`;
}

function showSettings() {
  const st = S().settings;
  const tog = (k: keyof typeof st, label: string) => `<button class="btn" data-a="tog" data-v="${k}">${label}: ${st[k] ? "Nyala" : "Mati"}</button>`;
  ui.innerHTML = `<div class="sheet hit"><div class="panel">
    <h2>Pengaturan</h2>
    ${tog("music", "Musik")}${tog("sfx", "Efek suara")}${tog("vibration", "Getar")}${tog("leftHanded", "Mode kidal")}${tog("reduceMotion", "Kurangi gerakan")}
    <button class="btn" data-a="quality">Kualitas: ${st.quality}</button>
    <button class="btn" data-a="menu">Kembali</button>
  </div></div>`;
}

function showBooks(back = "menu") {
  ui.innerHTML = `<div class="sheet hit"><div class="panel">
    <h2>Koleksi Buku</h2>
    <p class="read">${S().unlockedBookIds.length} buku lengkap · kartu sinopsis ikut tersimpan untuk portal.</p>
    <div class="bookgrid">${BOOKS_LIST.map((b) => {
      const own = S().unlockedBookIds.includes(b.id);
      const cards = S().synopsisCards[b.id] ?? 0;
      if (!own && !cards) return `<div class="bookcard locked"><div class="coverph"></div><b>Terkunci</b></div>`;
      return `<button class="bookcard" data-a="read" data-v="${b.id}" data-back="${back}">${cover(b)}<b>${b.title}</b><small>${own ? "Lengkap" : `Kartu ${cards}/3`}</small></button>`;
    }).join("")}</div>
    <button class="btn" data-a="${back}">Kembali</button>
  </div></div>`;
}

function showBook(id: string, back: string) {
  const b = bookOf(id);
  const own = S().unlockedBookIds.includes(id);
  ui.innerHTML = `<div class="sheet hit"><div class="panel">
    ${cover(b)}
    <h2>${b.title}</h2>
    <p class="read">${b.author}</p>
    ${own
      ? `<p class="read"><b>Ringkasan lengkap · sekitar 4 menit</b></p>` + b.summary.map((p) => p.startsWith("## ") ? `<h3 class="read">${p.slice(3)}</h3>` : `<p class="read">${p}</p>`).join("")
      : `<p class="read">${b.synopsis}</p><p class="read">Kartu sinopsis ${S().synopsisCards[id] ?? 0}/3. Kumpulkan 3 kartu untuk membuka ringkasan lengkap.</p>`}
    <button class="btn" data-a="${back === "end" ? "books" : back}">Kembali</button>
  </div></div>`;
}

function startLevel(level: LevelDef) {
  view?.dispose();
  currentLevel = level;
  const help = helpActive(S());
  sim = new Sim(level, challengeMul(S()), help);
  view = new View(eng, sim);
  paused = false; ended = false; hint = help ? "Bantuan aktif: nyawa lebih tebal dan musuh lebih lunak." : "";
  hintT = help ? 3.5 : 0;
  banner = ""; bannerT = 0;
  runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  sound.unlock();
  sound.play("start");
  renderHud(true);
}

function renderHud(rebuild = false) {
  if (!sim) return;
  if (rebuild && joy && ui.querySelector(".hud")) {
    hudRebuildPending = true;
    rebuild = false;
  }
  const h = sim.hud();
  if (!rebuild && ui.querySelector(".hud")) {
    const hp = ui.querySelector(".hpbar i") as HTMLElement | null;
    if (hp) hp.style.width = (h.hp / h.maxHp) * 100 + "%";
    const squad = ui.querySelector(".squad");
    if (squad) squad.textContent = `Prajurit ${h.allies} · Skor ${fmt(h.score)}`;
    const zone = ui.querySelectorAll(".pill")[1];
    if (zone) zone.textContent = `Wilayah ${h.zones}/${h.zoneMax}`;
    const boss = ui.querySelector(".bossbar i") as HTMLElement | null;
    if (boss) boss.style.width = h.boss * 100 + "%";
    const showBanner = bannerT > 0;
    const hintEl = ui.querySelector(".hint");
    if (!showBanner && hintT > 0) {
      if (hintEl) hintEl.textContent = hint;
      else ui.querySelector(".hud")?.insertAdjacentHTML("beforeend", `<div class="hint">${hint}</div>`);
    } else hintEl?.remove();
    const ban = ui.querySelector(".banner");
    if (showBanner) {
      if (ban) ban.textContent = banner;
      else ui.querySelector(".hud")?.insertAdjacentHTML("beforeend", `<div class="banner">${banner}</div>`);
    } else ban?.remove();
    ui.querySelector(".jurus")?.classList.toggle("cool", h.jurus > 0);
    const gabung = ui.querySelector(".gabung");
    gabung?.classList.toggle("cool", !h.merge);
    gabung?.classList.toggle("ready", h.merge);
    const badge = gabung?.querySelector(".badge-n");
    if (badge) badge.textContent = h.merging ? "…" : h.merge ? "3" : `${h.mergeHave}/3`;
    const need = gabung?.querySelector(".need");
    if (need) need.textContent = h.merging ? "gabung" : h.merge ? "siap" : "butuh 3";
    const cd = ui.querySelector(".jurus .cd") as HTMLElement | null;
    if (cd) cd.style.setProperty("--p", (h.jurus / h.jurusMax) * 360 + "deg");
    if (h.boss >= 0 && !ui.querySelector(".bossbar")) renderHud(true);
    return;
  }
  const left = S().settings.leftHanded;
  ui.innerHTML = `
    <div class="hud">
      <div class="touch" id="touch"></div>
      <div class="top">
        <div class="pill"><span class="star">★</span> Level ${sim.level.id}</div>
        <div style="display:flex;gap:6px">
          <div class="pill">Wilayah ${h.zones}/${h.zoneMax}</div>
          <button class="iconbtn" data-a="pause" aria-label="Jeda">❚❚</button>
        </div>
      </div>
      <div class="hpwrap"><div class="hpbar"><i style="width:${(h.hp / h.maxHp) * 100}%"></i></div><div class="squad">Prajurit ${h.allies} · Skor ${fmt(h.score)}</div></div>
      ${h.boss >= 0 ? `<div class="bossbar"><b>${h.bossName}</b><div class="track"><i style="width:${h.boss * 100}%"></i></div></div>` : ""}
      ${bannerT > 0 ? `<div class="banner">${banner}</div>` : hintT > 0 ? `<div class="hint">${hint}</div>` : ""}
      <div class="joy" style="${left ? "left:auto;right:78px" : ""}"><div class="joy-knob" style="transform:translate(${joy?.dx ?? 0}px,${joy?.dy ?? 0}px)"></div></div>
      <button class="act jurus hit ${h.jurus > 0 ? "cool" : ""}" data-a="jurus" style="${left ? "right:auto;left:18px" : ""}"><span class="cd" style="--p:${(h.jurus / h.jurusMax) * 360}deg"></span>
        <svg class="ico" viewBox="0 0 24 24" fill="#fff"><path d="M13 2 4 14h7l-1 8 10-14h-7z"/></svg>Jurus</button>
      <button class="act gabung hit ${h.merge ? "ready" : "cool"}" data-a="gabung" style="${left ? "right:auto;left:18px" : ""}">
        <span class="badge-n">${h.merging ? "…" : h.merge ? "3" : `${h.mergeHave}/3`}</span>
        <svg class="ico" viewBox="0 0 24 24" fill="#fff"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><circle cx="12" cy="8.5" r="3.1"/><path d="M4 19c.4-2.6 2.2-4 4.5-4h7c2.3 0 4.1 1.4 4.5 4v1H4v-1z"/></svg>Gabung
        <small class="need">${h.merging ? "gabung" : h.merge ? "siap" : "butuh 3"}</small></button>
    </div>`;
  bindTouch();
}

function setKnob(dx: number, dy: number) {
  const knob = ui.querySelector(".joy-knob") as HTMLElement | null;
  if (knob) knob.style.transform = `translate(${dx}px,${dy}px)`;
}

function releaseJoy(pointerId?: number) {
  if (!joy) return;
  if (pointerId != null && pointerId !== joy.id) return;
  const id = joy.id;
  joy = null;
  if (sim) sim.input = { x: 0, z: 0 };
  setKnob(0, 0);
  const touch = document.getElementById("touch");
  try {
    if (touch?.hasPointerCapture(id)) touch.releasePointerCapture(id);
  } catch { /* capture already lost */ }
  if (hudRebuildPending) {
    hudRebuildPending = false;
    renderHud(true);
  }
}

function bindJoyWindow() {
  if (joyWindowBound) return;
  joyWindowBound = true;
  const end = (ev: PointerEvent) => releaseJoy(ev.pointerId);
  addEventListener("pointerup", end, true);
  addEventListener("pointercancel", end, true);
  addEventListener("lostpointercapture", end, true);
}

function bindTouch() {
  bindJoyWindow();
  if (ui.dataset.joyBound === "1") return;
  ui.dataset.joyBound = "1";
  const R = 52;
  ui.addEventListener("pointerdown", (ev) => {
    const touch = (ev.target as HTMLElement).closest("#touch");
    if (!touch || !sim || paused) return;
    sound.unlock();
    if (joy && joy.id !== ev.pointerId) releaseJoy();
    joy = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 };
    sim.input = { x: 0, z: 0 };
    setKnob(0, 0);
    touch.setPointerCapture(ev.pointerId);
  });
  ui.addEventListener("pointermove", (ev) => {
    if (!joy || ev.pointerId !== joy.id || !sim) return;
    let dx = ev.clientX - joy.x, dy = ev.clientY - joy.y;
    const l = Math.hypot(dx, dy);
    if (l > R) { dx *= R / l; dy *= R / l; }
    joy.dx = dx; joy.dy = dy;
    const mapped = screenToWorld(dx / R, dy / R);
    sim.input.x = mapped.x; sim.input.z = mapped.z;
    setKnob(dx, dy);
  });
}

function rewardText(r: BookReward) {
  const b = bookOf(r.bookId);
  const kick = r.kind === "full" ? "Buku baru didapat" : r.kind === "duplicate" ? `Sudah dimiliki · +${r.coins} keping` : r.completed ? "3/3 kartu · buku lengkap" : `Kartu sinopsis ${r.cards}/3`;
  return `<button class="synopsis" data-a="read" data-v="${b.id}">${cover(b)}<span><small>${kick}</small><b style="display:block">${b.title}</b><small>${b.author}</small><p class="read">${b.synopsis}</p><small>Ketuk untuk membaca</small></span></button>`;
}

function finish(win: boolean) {
  if (!sim || ended) return;
  ended = true;
  const progress = Math.min(1, sim.captured / 4 + (sim.boss ? 0.2 : 0));
  const perf = win ? Math.min(1, 0.4 + sim.hero.hp / sim.hero.max * 0.5) : progress;
  const adapt = recordRun(S(), win, perf, win ? 1 : progress);
  const rewards: BookReward[] = [];
  if (claimRun(S(), runId)) {
    if (win) {
      const n = sim.level.rewards.books;
      for (let i = 0; i < n; i++) rewards.push(grantFullBook(S(), pickOpenBook(S(), BOOKS_LIST)));
      S().currency.coins += sim.level.rewards.coins;
      const rec = levelRec(S(), sim.level.id);
      rec.wins++; rec.lossStreak = 0; rec.bestScore = Math.max(rec.bestScore, sim.score);
      rec.stars = Math.max(rec.stars, sim.hero.hp > sim.hero.max * 0.5 ? 3 : 2);
      const next = sim.level.id + 1;
      if (next <= 5 && !S().unlockedLevels.includes(next)) S().unlockedLevels.push(next);
    } else {
      rewards.push(grantCard(S(), pickOpenBook(S(), BOOKS_LIST)));
      levelRec(S(), sim.level.id).lossStreak++;
    }
  }
  store.save();
  sound.play(win ? "win" : "lose");
  const finale = win && sim.level.id === 5;
  const nextLevel = LEVELS[sim.level.id];
  ui.innerHTML = `<div class="end hit"><div class="panel">
    <h2>${finale ? "Semua Ruangan Aman!" : win ? `${sim.level.name} Aman!` : "Komandan Tumbang"}</h2>
    <p class="read">${finale
      ? "Lima ruangan sudah direbut. Pasukan Mini menyelesaikan petualangannya, dan buku-buku hadiah bisa dibaca di koleksi."
      : win
        ? `Semua wilayah direbut dan ${sim.level.boss?.name ?? "bos"} kalah.${nextLevel ? ` ${nextLevel.name} terbuka.` : ""}`
        : "Coba lagi. Kartu sinopsis tetap bisa dibaca sebelum mengulang."}</p>
    ${rewards.map(rewardText).join("")}
    <div class="adapt"><b>${adapt.title}</b><br>${adapt.sub}<br><small>Tingkat bantuan ${adapt.level}/10</small></div>
    <div class="row">
      ${win && nextLevel ? `<button class="go" data-a="next">Lanjut</button>` : `<button class="go" data-a="retry">Main Lagi</button>`}
      <button class="btn" data-a="menu">Menu</button>
    </div>
    ${win && nextLevel ? `<button class="btn" data-a="retry">Main Lagi</button>` : ""}
    <button class="btn" data-a="books">Koleksi Buku</button>
    ${finale ? `<button class="btn" data-a="levels">Pilih Ruangan</button>` : ""}
  </div></div>`;
}

function onUiAction(ev: Event) {
  const b = (ev.target as HTMLElement).closest<HTMLElement>("[data-a]");
  if (!b) return;
  const a = b.dataset.a!;
  if (ev.type === "pointerup" && a !== "jurus" && a !== "gabung") return;
  if (ev.type === "click" && (a === "jurus" || a === "gabung")) return;
  sound.unlock(); sound.play("click");
  if (a === "play") startLevel(continueLevel());
  if (a === "retry") startLevel(currentLevel);
  if (a === "next") startLevel(LEVELS[Math.min(4, currentLevel.id)] ?? LEVELS[4]);
  if (a === "start") {
    const lv = LEVELS[Number(b.dataset.v) - 1];
    if (lv?.playable && S().unlockedLevels.includes(lv.id)) startLevel(lv);
  }
  if (a === "levels") showLevels();
  if (a === "books") showBooks(sim && ended ? "menu" : "menu");
  if (a === "settings") showSettings();
  if (a === "menu") showMenu();
  if (a === "read") showBook(b.dataset.v!, "books");
  if (a === "pause" && sim) {
    releaseJoy();
    paused = true;
    ui.insertAdjacentHTML("beforeend", `<div class="modal hit"><div class="panel"><h2>Jeda</h2><button class="go" data-a="resume">Lanjutkan</button><button class="btn" data-a="menu">Ke Menu</button></div></div>`);
  }
  if (a === "resume") { paused = false; renderHud(true); }
  if (a === "jurus") sim?.doJurus();
  if (a === "gabung") {
    if (!sim?.gabung()) showToast(sim?.canMerge() ? "Gabung sedang berjalan" : "Butuh 3 prajurit sejenis");
    else renderHud();
  }
  if (a === "tog") {
    const k = b.dataset.v as "music" | "sfx" | "vibration" | "leftHanded" | "reduceMotion";
    S().settings[k] = !S().settings[k];
    sound.musicOn = S().settings.music; sound.sfxOn = S().settings.sfx; sound.apply();
    store.save(); showSettings();
  }
  if (a === "quality") {
    const order = ["auto", "low", "medium", "high"] as const;
    const i = order.indexOf(S().settings.quality);
    S().settings.quality = order[(i + 1) % order.length];
    eng.setQuality(S().settings.quality); store.save(); showSettings();
  }
}

ui.addEventListener("click", onUiAction);
ui.addEventListener("pointerup", onUiAction);

addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  if (k === "escape" && sim && !ended) { paused = !paused; if (!paused) renderHud(); }
  keys.add(k);
  if (k === " " || k === "j") sim?.doJurus();
  if (k === "g") {
    if (!sim?.gabung()) showToast("Butuh 3 prajurit sejenis");
  }
});
addEventListener("keyup", (ev) => keys.delete(ev.key.toLowerCase()));

function screenToWorld(sx: number, sy: number) {
  const fx = eng.look.x - eng.camera.position.x;
  const fz = eng.look.z - eng.camera.position.z;
  const fl = Math.hypot(fx, fz) || 1;
  const fxx = fx / fl, fzz = fz / fl;
  const rx = -fzz, rz = fxx;
  return { x: rx * sx + fxx * -sy, z: rz * sx + fzz * -sy };
}

function keyInput() {
  if (!sim || joy) return;
  let x = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
  let z = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
  const l = Math.hypot(x, z); if (l) { x /= l; z /= l; }
  const mapped = screenToWorld(x, z);
  sim.input.x = mapped.x; sim.input.z = mapped.z;
}

const pool: HTMLDivElement[] = [];
const proj = new THREE.Vector3();
let hudAcc = 0;

bindVisibleViewport(() => eng.resize());

eng.onFrame = (dt) => {
  sound.keepAlive();
  if (sim && view && !paused) {
    if (uji) drive(sim);
    else keyInput();
    sim.step(dt);
    for (const e of sim.events) {
      if (e.k === "hint" && bannerT <= 0) { hint = e.text; hintT = 3.2; }
      if (e.k === "capture") { banner = "Wilayah direbut!"; bannerT = 1.6; hintT = 0; }
      if (e.k === "castle") { banner = sim.level.id === 1 ? "Kastel terbuka!" : "Markas terbuka!"; bannerT = 2; hintT = 0; }
      if (e.k === "end") finish(e.win);
    }
    view.handle(sim.events);
    sim.events.length = 0;
    view.sync(dt);
    hintT = Math.max(0, hintT - dt);
    bannerT = Math.max(0, bannerT - dt);
    if (toastT > 0) {
      toastT = Math.max(0, toastT - dt);
      if (toastT <= 0) ui.querySelector(".toast")?.remove();
    }
    sound.music(dt);
    if (!ended && ++hudAcc % 6 === 0) renderHud();
  } else if (!sim) {
    eng.placeCam(dt, 0, 2.2);
  }

  const list = view?.nums ?? [];
  while (pool.length < list.length) { const d = document.createElement("div"); d.className = "dmg"; numsEl.appendChild(d); pool.push(d); }
  for (let i = 0; i < pool.length; i++) {
    const d = pool[i], n = list[i];
    if (!n) { d.style.display = "none"; continue; }
    proj.set(n.x, n.y + n.t * 1.2, n.z).project(eng.camera);
    const x = (proj.x * 0.5 + 0.5) * canvas.clientWidth, y = (-proj.y * 0.5 + 0.5) * canvas.clientHeight;
    d.style.display = "block";
    d.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px)`;
    d.style.opacity = String(Math.max(0, 1 - n.t / 0.7));
    d.style.color = n.color;
    d.textContent = String(n.v);
  }
};

document.addEventListener("visibilitychange", () => { if (document.hidden) { paused = true; store.save(); sound.suspend(); } else sound.resume(); });
addEventListener("pagehide", () => store.save());
for (const ev of ["pointerdown", "pointerup", "touchend", "click"] as const) {
  addEventListener(ev, () => sound.unlock(), { capture: true });
}

showMenu();
if (store.notice) hint = store.notice;

if (uji) {
  (window as unknown as { __pasukan: unknown }).__pasukan = {
    get sim() { return sim; },
    start: (id = 1) => startLevel(LEVELS[Math.max(0, Math.min(4, id - 1))]),
    tick: (n: number) => {
      if (!sim) startLevel(currentLevel);
      for (let i = 0; i < n && sim && sim.status === "run"; i++) { drive(sim); sim.step(1 / 30); }
      if (sim && sim.events.length > 24) {
        const end = sim.events.filter((e) => e.k === "end" || e.k === "castle" || e.k === "hint" || e.k === "capture");
        sim.events.splice(0, sim.events.length, ...sim.events.slice(-12), ...end);
      }
      return sim?.hud();
    },
    drive,
    lose: () => { if (sim) sim.hurtHero(9999); },
  };
}
