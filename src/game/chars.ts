import * as THREE from "three";
import { C, G, blobShadow, floorGlow, group, halo, mesh, metal, plastic } from "./kit";

export type UnitKind = "hero" | "rifle" | "shield" | "tank" | "lobber" | "mortar" | "sniper" | "jumper" | "boss";
export type SoldierKind = "rifle" | "shield" | "lobber" | "mortar" | "sniper" | "jumper";
export type Team = "ally" | "enemy";

export interface ActorView {
  root: THREE.Group;
  body: THREE.Group;
  kind: UnitKind;
  update(dt: number, speed: number, attacking: boolean, dead: number): void;
  flash(t: number): void;
  setHp(k: number): void;
}

function faceTex(skin: string, eye: string) {
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 256;
  const c = cv.getContext("2d")!;
  c.fillStyle = skin;
  c.fillRect(0, 0, 256, 256);
  c.fillStyle = eye;
  c.beginPath(); c.ellipse(88, 112, 16, 22, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(168, 112, 16, 22, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#fff";
  c.beginPath(); c.arc(94, 104, 5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(174, 104, 5, 0, Math.PI * 2); c.fill();
  c.strokeStyle = "#5a3420";
  c.lineWidth = 8;
  c.lineCap = "round";
  c.beginPath(); c.arc(128, 150, 28, 0.2, Math.PI - 0.2); c.stroke();
  c.fillStyle = "rgba(220,90,80,0.38)";
  c.beginPath(); c.ellipse(62, 148, 16, 10, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(194, 148, 16, 10, 0, 0, Math.PI * 2); c.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const faceAlly = faceTex("#f0c7a0", "#2a2118");
const faceEnemy = faceTex("#e2c08a", "#2a2118");
const faceGold = (() => {
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 256;
  const c = cv.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#ffe08a"); g.addColorStop(1, "#e0a832");
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  c.fillStyle = "#fff8e4";
  c.beginPath(); c.ellipse(90, 124, 18, 24, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(166, 124, 18, 24, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#3a2a10";
  c.beginPath(); c.ellipse(90, 128, 8, 12, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(166, 128, 8, 12, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#fff";
  c.beginPath(); c.arc(94, 122, 3, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(170, 122, 3, 0, Math.PI * 2); c.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

function hpBar(parent: THREE.Object3D, y: number) {
  const g = group(parent, 0, y, 0);
  const bg = mesh(G.box(0.46, 0.045, 0.03), new THREE.MeshBasicMaterial({ color: 0x2a1810, transparent: true, opacity: 0.72 }), g);
  bg.castShadow = false;
  const fg = mesh(G.box(0.42, 0.028, 0.034), new THREE.MeshBasicMaterial({ color: 0x6dce5a }), g, 0, 0, 0.01);
  fg.castShadow = false;
  g.visible = false;
  return { g, fg };
}

function skinMat(map: THREE.Texture) {
  return new THREE.MeshPhysicalMaterial({
    map, roughness: 0.42, metalness: 0.02, clearcoat: 0.55, clearcoatRoughness: 0.28,
  });
}

export function makeSoldier(kind: SoldierKind, team: Team, rank = 1): ActorView {
  const root = new THREE.Group();
  const body = group(root);
  const scale = (kind === "shield" ? 1.08 : kind === "mortar" ? 1.12 : 1) * (rank >= 3 ? 1.78 : rank > 1 ? 1.52 : 1);
  root.scale.setScalar(scale * 1.32);
  blobShadow(rank > 1 ? 1.7 : 1.15, root);

  const enemySuit: Record<SoldierKind, number> = { rifle: 0xb08958, shield: 0xb08958, lobber: 0x8a5aa8, mortar: 0xc46a32, sniper: 0x4d6f8a, jumper: 0xc45a78 };
  const enemyHelm: Record<SoldierKind, number> = { rifle: 0x8d6a3c, shield: 0x8d6a3c, lobber: 0x6a3f86, mortar: 0x8a4520, sniper: 0x345066, jumper: 0x8a3450 };
  const suit = team === "ally" ? (rank >= 3 ? 0x1f6f8a : rank > 1 ? 0x1f7a62 : kind === "shield" ? 0x2f8a36 : 0x3aa03a) : enemySuit[kind];
  const suitD = team === "ally" ? (rank > 1 ? 0x145844 : 0x246828) : 0x5a3a28;
  const helm = team === "ally" ? (rank > 1 ? 0xf0c14a : 0x2c7a32) : enemyHelm[kind];
  const plasticSuit = plastic(suit, { roughness: 0.24, clearcoat: 1 });
  const plasticDark = plastic(suitD, { roughness: 0.3 });
  const plasticHelm = plastic(helm, { roughness: 0.22, clearcoat: 1 });
  const skin = skinMat(team === "ally" ? faceAlly : faceEnemy);

  const legL = group(body, -0.16, 0.52, 0);
  const legR = group(body, 0.16, 0.52, 0);
  for (const leg of [legL, legR]) {
    mesh(G.cap(0.11, 0.28), plasticDark, leg, 0, -0.18, 0);
    mesh(G.rbox(0.22, 0.12, 0.32, 0.05), plastic(0x2a2118), leg, 0, -0.42, 0.05);
  }

  const torso = group(body, 0, 0.56, 0);
  mesh(G.rbox(0.52, 0.5, 0.34, 0.1), plasticSuit, torso, 0, 0.28, 0);
  mesh(G.rbox(0.56, 0.12, 0.36, 0.04), plasticDark, torso, 0, 0.02, 0);
  mesh(G.rbox(0.18, 0.14, 0.08, 0.03), plastic(0xe8d7a8), torso, 0, 0.28, 0.18);
  // backpack
  mesh(G.rbox(0.32, 0.28, 0.12, 0.04), plasticDark, torso, 0, 0.3, -0.22);

  const armL = group(torso, -0.34, 0.42, 0);
  const armR = group(torso, 0.34, 0.42, 0);
  for (const arm of [armL, armR]) {
    mesh(G.sph(0.11), plasticSuit, arm, 0, 0, 0);
    mesh(G.cap(0.085, 0.22), plasticSuit, arm, 0, -0.18, 0);
    mesh(G.sph(0.08), plastic(0xf0c7a0), arm, 0, -0.36, 0);
  }

  const gun = group(armR, 0.02, -0.34, 0.14);
  if (kind === "sniper") {
    mesh(G.rbox(0.06, 0.06, 1.05, 0.02), plastic(0x2a3038), gun, 0, 0.02, 0.38);
    mesh(G.cyl(0.035, 0.035, 0.16, 10), plastic(0x1c242c), gun, 0, 0.08, 0.18).rotation.x = Math.PI / 2;
  } else if (kind === "lobber") {
    mesh(G.rbox(0.08, 0.08, 0.42, 0.02), plastic(0x5a3a28), gun, 0, 0.02, 0.12);
    mesh(G.sph(0.12), plastic(0xf0c43a), gun, 0, 0.08, 0.38);
  } else if (kind === "mortar") {
    mesh(G.cyl(0.08, 0.1, 0.55, 12), plastic(0x3a3228), gun, 0, 0.12, 0.18).rotation.x = 0.9;
  } else if (kind === "jumper") {
    mesh(G.rbox(0.07, 0.07, 0.5, 0.02), plastic(0x3a3228), gun, 0, 0.02, 0.16);
  } else {
    mesh(G.rbox(0.07, 0.07, 0.72, 0.02), plastic(0x3a3228), gun, 0, 0.02, 0.22);
    mesh(G.rbox(0.06, 0.16, 0.1, 0.02), plastic(0x2a241c), gun, 0, -0.08, 0.02);
    mesh(G.cyl(0.025, 0.025, 0.16, 8), plastic(0x1c1814), gun, 0, 0.02, 0.62).rotation.x = Math.PI / 2;
  }
  gun.rotation.x = -0.15;

  if (kind === "jumper") {
    mesh(G.tor(0.12, 0.03), plastic(0xf0c43a), legL, 0, -0.28, 0).rotation.x = Math.PI / 2;
    mesh(G.tor(0.12, 0.03), plastic(0xf0c43a), legR, 0, -0.28, 0).rotation.x = Math.PI / 2;
  }
  if (kind === "mortar") mesh(G.cyl(0.12, 0.14, 0.28, 12), plastic(0x3a3228), torso, 0, 0.42, -0.28);

  if (kind === "shield") {
    const sh = group(armL, -0.04, -0.24, 0.2);
    mesh(G.rbox(0.52, 0.62, 0.07, 0.06), plastic(team === "ally" ? 0x348f38 : 0xb89252, { clearcoat: 1 }), sh);
    mesh(G.rbox(0.4, 0.48, 0.03, 0.04), plastic(team === "ally" ? 0x2a6e2c : 0x8a6a38), sh, 0, 0, 0.03);
    const star = mesh(G.cyl(0.12, 0.12, 0.04, 5), plastic(0xf0c43a), sh, 0, 0.02, 0.06);
    star.rotation.x = Math.PI / 2;
    sh.rotation.y = 0.25;
  }

  const head = group(torso, 0, 0.66, 0.02);
  const face = mesh(G.sph(0.27, 22), skin, head, 0, 0.0, 0.05);
  face.scale.set(1, 1.05, 0.98);
  face.rotation.y = -Math.PI / 2;
  // mata dan senyum geometris agar wajah tetap terbaca dari kamera permainan
  const eyeW = plastic(0xfff8ee);
  const eyeD = plastic(0x2a2118);
  for (const sx of [-1, 1]) {
    mesh(G.sph(0.055, 12), eyeW, head, sx * 0.09, 0.03, 0.24);
    mesh(G.sph(0.028, 10), eyeD, head, sx * 0.09, 0.025, 0.285);
  }
  const smile = mesh(G.tor(0.07, 0.012, Math.PI), plastic(0x8a4a32), head, 0, -0.07, 0.25);
  smile.rotation.x = Math.PI;
  mesh(G.sph(0.31, 20), plasticHelm, head, 0, 0.16, -0.03).scale.set(1.05, 0.62, 1.02);
  mesh(G.cyl(0.33, 0.34, 0.045, 20), plasticHelm, head, 0, 0.1, -0.01);
  mesh(G.sph(0.055), plastic(0xe8d7a8), head, 0, 0.36, -0.02);
  mesh(G.tor(0.2, 0.016, Math.PI), plasticDark, head, 0, -0.1, 0.02).rotation.x = 0.55;
  if (rank > 1) {
    mesh(G.rbox(0.58, 0.08, 0.38, 0.03), plastic(0xf0c14a, { clearcoat: 1 }), torso, 0, 0.18, 0.02);
    const star = mesh(G.cyl(rank >= 3 ? 0.13 : 0.1, rank >= 3 ? 0.13 : 0.1, 0.05, 5), plastic(0xffe08a, { clearcoat: 1 }), head, 0, 0.42, 0.02);
    star.rotation.x = Math.PI / 2;
    if (rank >= 3) mesh(G.rbox(0.16, 0.34, 0.08, 0.03), plastic(0xf0c14a), torso, 0.28, 0.34, -0.08);
  }

  const bar = hpBar(root, 1.7);
  let t = 0, ph = 0, flashT = 0;

  return {
    root, body, kind,
    flash(v) { flashT = v; },
    setHp(k) {
      bar.g.visible = k < 0.999;
      bar.fg.scale.x = Math.max(0.02, k);
      bar.fg.position.x = -(1 - k) * 0.21;
      (bar.fg.material as THREE.MeshBasicMaterial).color.set(k > 0.4 ? 0x6dce5a : 0xe25a45);
    },
    update(dt, speed, attacking, dead) {
      t += dt;
      const mv = Math.min(1, speed / 2.4);
      ph += dt * (5.2 + speed * 3);
      const sw = Math.sin(ph) * 0.72 * mv;
      legL.rotation.x = sw;
      legR.rotation.x = -sw;
      armL.rotation.x = kind === "shield" ? -0.35 : -sw * 0.55;
      armR.rotation.x = attacking ? -1.2 : sw * 0.45;
      body.position.y = Math.abs(Math.sin(ph)) * 0.055 * mv;
      body.rotation.x = mv * 0.07;
      head.rotation.y = Math.sin(t * 1.3) * 0.1 * (1 - mv);
      if (dead > 0) {
        body.rotation.z = Math.min(1.45, dead * 2.3);
        body.position.y = -Math.min(0.35, dead * 0.45);
        root.scale.setScalar(scale * 1.32 * Math.max(0.15, 1 - dead * 0.75));
      }
      flashT = Math.max(0, flashT - dt * 4);
      body.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
        if (m && "emissive" in m) m.emissive.setRGB(flashT, flashT * 0.65, flashT * 0.3);
      });
      bar.g.quaternion.copy(root.quaternion).invert();
    },
  };
}

export function makeHero(): ActorView {
  const root = new THREE.Group();
  const body = group(root);
  root.scale.setScalar(1.72);
  blobShadow(1.45, root);
  const ring = floorGlow(C.gold, 2.35, 0.62, root);
  const gold = metal(0xf0c14a, { metalness: 0.32, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.14 });
  const goldD = metal(0xc8922a, { metalness: 0.28, roughness: 0.28 });

  const legL = group(body, -0.17, 0.56, 0);
  const legR = group(body, 0.17, 0.56, 0);
  for (const leg of [legL, legR]) {
    mesh(G.cap(0.12, 0.3), goldD, leg, 0, -0.18, 0);
    mesh(G.rbox(0.24, 0.14, 0.34, 0.05), gold, leg, 0, -0.44, 0.05);
  }
  const torso = group(body, 0, 0.6, 0);
  mesh(G.rbox(0.62, 0.58, 0.4, 0.12), gold, torso, 0, 0.32, 0);
  mesh(G.cyl(0.1, 0.1, 0.06, 18), goldD, torso, -0.13, 0.36, 0.2).rotation.x = Math.PI / 2;
  mesh(G.cyl(0.1, 0.1, 0.06, 18), goldD, torso, 0.13, 0.36, 0.2).rotation.x = Math.PI / 2;
  mesh(G.rbox(0.66, 0.12, 0.42, 0.05), goldD, torso, 0, 0.02, 0);
  mesh(G.rbox(0.22, 0.16, 0.08, 0.03), plastic(0xfff1c2), torso, 0, 0.18, 0.2);

  const armL = group(torso, -0.4, 0.48, 0);
  const armR = group(torso, 0.4, 0.48, 0);
  for (const arm of [armL, armR]) {
    mesh(G.sph(0.13), gold, arm);
    mesh(G.cap(0.095, 0.24), goldD, arm, 0, -0.2, 0);
    mesh(G.sph(0.095), gold, arm, 0, -0.4, 0);
  }
  const gun = group(armR, 0, -0.38, 0.12);
  mesh(G.rbox(0.08, 0.08, 0.62, 0.02), goldD, gun, 0, 0, 0.2);

  const head = group(torso, 0, 0.76, 0);
  const faceMat = new THREE.MeshPhysicalMaterial({ map: faceGold, roughness: 0.28, metalness: 0.12, clearcoat: 0.7 });
  const heroFace = mesh(G.sph(0.3, 22), faceMat, head, 0, 0.02, 0.04);
  heroFace.rotation.y = -Math.PI / 2;
  for (const sx of [-1, 1]) {
    mesh(G.sph(0.06, 12), plastic(0xfff6dc), head, sx * 0.1, 0.04, 0.26);
    mesh(G.sph(0.03, 10), plastic(0x3a2a10), head, sx * 0.1, 0.035, 0.305);
  }
  mesh(G.sph(0.34, 22), gold, head, 0, 0.18, -0.03).scale.set(1.06, 0.58, 1.02);
  mesh(G.cyl(0.36, 0.37, 0.05, 22), gold, head, 0, 0.12, -0.01);
  mesh(G.rbox(0.42, 0.06, 0.08, 0.03), plastic(0x5a3a12), head, 0, 0.1, 0.24);
  const plume = mesh(G.rbox(0.12, 0.55, 0.18, 0.04), plastic(0xd6453a, { clearcoat: 1 }), head, 0, 0.52, -0.12);
  plume.rotation.x = -0.55;
  mesh(G.rbox(0.46, 0.55, 0.08, 0.04), plastic(0xc43a32), torso, 0, 0.22, -0.28);
  halo(C.gold, 0.95, 0.45, head, 0, 0.06, 0.34);

  const bar = hpBar(root, 1.9);
  let t = 0, ph = 0, flashT = 0;
  return {
    root, body, kind: "hero",
    flash(v) { flashT = v; },
    setHp(k) {
      bar.g.visible = true;
      bar.fg.scale.x = Math.max(0.02, k);
      bar.fg.position.x = -(1 - k) * 0.21;
    },
    update(dt, speed, attacking, dead) {
      t += dt;
      const mv = Math.min(1, speed / 2.6);
      ph += dt * (5 + speed * 2.6);
      const sw = Math.sin(ph) * 0.62 * mv;
      legL.rotation.x = sw; legR.rotation.x = -sw;
      armL.rotation.x = -sw * 0.45;
      armR.rotation.x = attacking ? -1.1 : sw * 0.35;
      body.position.y = Math.abs(Math.sin(ph)) * 0.05 * mv + Math.sin(t * 2.2) * 0.014;
      ring.material && ((ring.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(t * 3) * 0.12);
      if (dead > 0) {
        body.rotation.z = Math.min(1.3, dead * 2);
        root.scale.setScalar(1.72 * Math.max(0.25, 1 - dead * 0.6));
      }
      flashT = Math.max(0, flashT - dt * 4);
      bar.g.quaternion.copy(root.quaternion).invert();
    },
  };
}

export function makeTank(team: Team, rank = 1): ActorView {
  const root = new THREE.Group();
  const body = group(root);
  const scale = rank >= 3 ? 1.82 : rank > 1 ? 1.62 : 1.22;
  root.scale.setScalar(scale);
  blobShadow(1.55, root);
  const col = team === "ally" ? (rank > 1 ? 0x1f7a62 : 0x3a9438) : 0xb89252;
  const dark = team === "ally" ? 0x276828 : 0x7a5c30;
  const hull = plastic(col, { clearcoat: 1, roughness: 0.24 });
  const track = plastic(0x243024);

  mesh(G.rbox(1.15, 0.34, 1.5, 0.1), hull, body, 0, 0.38, 0);
  mesh(G.rbox(0.32, 0.26, 1.55, 0.07), track, body, -0.62, 0.22, 0);
  mesh(G.rbox(0.32, 0.26, 1.55, 0.07), track, body, 0.62, 0.22, 0);
  for (let i = -2; i <= 2; i++) {
    mesh(G.cyl(0.12, 0.12, 0.34, 12), plastic(0x1c2218), body, -0.62, 0.22, i * 0.28).rotation.z = Math.PI / 2;
    mesh(G.cyl(0.12, 0.12, 0.34, 12), plastic(0x1c2218), body, 0.62, 0.22, i * 0.28).rotation.z = Math.PI / 2;
  }
  const turret = group(body, 0, 0.6, -0.06);
  mesh(G.rbox(0.74, 0.32, 0.74, 0.12), plastic(dark, { clearcoat: 0.9 }), turret, 0, 0.14, 0);
  mesh(G.cyl(0.18, 0.2, 0.14, 16), hull, turret, 0, 0.36, 0);
  if (rank > 1) {
    mesh(G.rbox(0.8, 0.06, 0.8, 0.03), plastic(0xf0c14a, { clearcoat: 1 }), turret, 0, 0.02, 0);
    const star = mesh(G.cyl(0.1, 0.1, 0.05, 5), plastic(0xffe08a), turret, 0, 0.48, 0);
    star.rotation.x = Math.PI / 2;
  }
  const barrel = mesh(G.cyl(0.07, 0.08, 0.85, 12), plastic(dark), turret, 0, 0.18, 0.58);
  barrel.rotation.x = Math.PI / 2;
  const face = mesh(G.sph(0.16, 14), skinMat(team === "ally" ? faceAlly : faceEnemy), body, 0, 0.42, 0.74);
  face.scale.set(1.15, 0.85, 0.55);
  face.rotation.y = -Math.PI / 2;

  const bar = hpBar(root, 1.35);
  let t = 0;
  return {
    root, body, kind: "tank",
    flash() {},
    setHp(k) {
      bar.g.visible = k < 0.999;
      bar.fg.scale.x = Math.max(0.02, k);
      bar.fg.position.x = -(1 - k) * 0.21;
    },
    update(dt, speed, attacking, dead) {
      t += dt;
      body.position.y = Math.sin(t * 9) * 0.018 * Math.min(1, speed);
      turret.rotation.y = attacking ? Math.sin(t * 12) * 0.04 : Math.sin(t * 1.1) * 0.18;
      if (dead > 0) {
        body.rotation.z = dead * 0.7;
        root.scale.setScalar(scale * Math.max(0.2, 1 - dead * 0.6));
      }
      bar.g.quaternion.copy(root.quaternion).invert();
    },
  };
}

export function makeBoss(kind: "robot" | "car" | "kettle" | "lamp" | "jack" = "robot"): ActorView {
  if (kind === "car") return makeCarBoss();
  if (kind === "kettle") return makeKettleBoss();
  if (kind === "lamp") return makeLampBoss();
  if (kind === "jack") return makeJackBoss();
  return makeRobotBoss();
}

function bossBar(root: THREE.Group, y: number) {
  const bar = hpBar(root, y);
  return {
    setHp(k: number) {
      bar.g.visible = true;
      bar.fg.scale.x = Math.max(0.02, k);
      bar.fg.position.x = -(1 - k) * 0.21;
      bar.g.scale.setScalar(1.15);
    },
    face() { bar.g.quaternion.copy(root.quaternion).invert(); },
  };
}

function makeCarBoss(): ActorView {
  const root = new THREE.Group();
  const body = group(root);
  root.scale.setScalar(1.85);
  blobShadow(2.4, root);
  floorGlow(0xff5a3a, 3.2, 0.28, root);
  const red = plastic(0xd6453a, { clearcoat: 1, roughness: 0.2 });
  const dark = plastic(0x2a2118);
  mesh(G.rbox(1.7, 0.42, 2.3, 0.12), red, body, 0, 0.48, 0);
  mesh(G.rbox(1.15, 0.42, 0.9, 0.1), plastic(0xf0c43a), body, 0, 0.86, -0.15);
  mesh(G.rbox(0.9, 0.08, 0.7, 0.03), plastic(0x8fd0ff), body, 0, 0.92, 0.22);
  for (const [x, z] of [[-0.78, 0.72], [0.78, 0.72], [-0.78, -0.72], [0.78, -0.72]] as const) {
    const wh = mesh(G.cyl(0.28, 0.28, 0.18, 14), dark, body, x, 0.28, z);
    wh.rotation.z = Math.PI / 2;
  }
  mesh(G.cyl(0.08, 0.08, 0.7, 8), plastic(0xf2efe6), body, 0, 1.2, -0.7);
  mesh(G.sph(0.12), plastic(0x3d7ad6), body, 0, 1.58, -0.7);
  const eyeL = mesh(G.sph(0.1), plastic(0xfff6dc), body, -0.28, 0.62, 1.05);
  const eyeR = mesh(G.sph(0.1), plastic(0xfff6dc), body, 0.28, 0.62, 1.05);
  mesh(G.sph(0.045), plastic(0x2a2118), eyeL, 0, 0, 0.08);
  mesh(G.sph(0.045), plastic(0x2a2118), eyeR, 0, 0, 0.08);
  const bar = bossBar(root, 2.3);
  let t = 0;
  return {
    root, body, kind: "boss",
    flash() {},
    setHp: bar.setHp,
    update(dt, speed, attacking, dead) {
      t += dt;
      body.position.y = Math.sin(t * 10) * 0.03 * Math.min(1, speed + (attacking ? 0.6 : 0));
      body.rotation.z = attacking ? Math.sin(t * 14) * 0.06 : 0;
      if (dead > 0) { body.rotation.x = dead * 0.6; root.scale.setScalar(1.85 * Math.max(0.3, 1 - dead * 0.5)); }
      bar.face();
    },
  };
}

function makeKettleBoss(): ActorView {
  const root = new THREE.Group();
  const body = group(root);
  root.scale.setScalar(1.9);
  blobShadow(2.5, root);
  floorGlow(0xff8a3a, 3.3, 0.3, root);
  const copper = metal(0xc8783a, { metalness: 0.55, roughness: 0.24 });
  mesh(G.cyl(0.85, 0.95, 1.15, 20), copper, body, 0, 0.85, 0);
  mesh(G.sph(0.72, 18), copper, body, 0, 1.45, 0);
  mesh(G.cyl(0.16, 0.22, 0.28, 12), copper, body, 0, 2.05, 0);
  const spout = mesh(G.cyl(0.1, 0.16, 0.7, 12), copper, body, 0.85, 1.15, 0.15);
  spout.rotation.z = -0.9;
  mesh(G.tor(0.42, 0.07), copper, body, -0.15, 1.7, 0).rotation.y = Math.PI / 2;
  mesh(G.sph(0.09), plastic(0xfff6dc), body, -0.22, 1.15, 0.78);
  mesh(G.sph(0.09), plastic(0xfff6dc), body, 0.22, 1.15, 0.78);
  mesh(G.sph(0.04), plastic(0x2a2118), body, -0.22, 1.15, 0.86);
  mesh(G.sph(0.04), plastic(0x2a2118), body, 0.22, 1.15, 0.86);
  const steam = mesh(G.sph(0.16), plastic(0xf4f0e6, { transparent: true, opacity: 0.55 }), body, 0.95, 1.55, 0.2);
  const bar = bossBar(root, 2.7);
  let t = 0;
  return {
    root, body, kind: "boss",
    flash() {},
    setHp: bar.setHp,
    update(dt, speed, attacking, dead) {
      t += dt;
      steam.scale.setScalar(0.8 + Math.sin(t * 6) * 0.25 + (attacking ? 0.4 : 0));
      body.position.y = Math.abs(Math.sin(t * 3)) * 0.04 * Math.min(1, speed);
      if (dead > 0) { body.rotation.z = dead * 0.8; root.scale.setScalar(1.9 * Math.max(0.3, 1 - dead * 0.5)); }
      bar.face();
    },
  };
}

function makeLampBoss(): ActorView {
  const root = new THREE.Group();
  const body = group(root);
  root.scale.setScalar(1.7);
  blobShadow(2.2, root);
  floorGlow(0xffe08a, 3.4, 0.32, root);
  const brass = metal(0xd7a84e, { metalness: 0.5, roughness: 0.22 });
  mesh(G.cyl(0.42, 0.5, 0.16, 16), brass, body, 0, 0.1, 0);
  mesh(G.cyl(0.08, 0.1, 1.5, 12), brass, body, 0, 0.9, 0);
  const head = group(body, 0, 1.7, 0.15);
  mesh(G.cone(0.55, 0.7, 16), plastic(0x3f6f9a), head, 0, 0.1, 0);
  const bulb = mesh(G.sph(0.18), plastic(0xfff1b0, { emissive: 0xffcc66, emissiveIntensity: 0.8 }), head, 0, -0.15, 0.1);
  mesh(G.sph(0.07), plastic(0x2a2118), head, -0.16, 0.05, 0.38);
  mesh(G.sph(0.07), plastic(0x2a2118), head, 0.16, 0.05, 0.38);
  const bar = bossBar(root, 2.8);
  let t = 0;
  return {
    root, body, kind: "boss",
    flash() {},
    setHp: bar.setHp,
    update(dt, _speed, attacking, dead) {
      t += dt;
      head.rotation.y = Math.sin(t * (attacking ? 6 : 1.4)) * (attacking ? 0.7 : 0.25);
      bulb.scale.setScalar(attacking ? 1.25 : 1);
      if (dead > 0) { body.rotation.z = dead * 0.9; root.scale.setScalar(1.7 * Math.max(0.3, 1 - dead * 0.5)); }
      bar.face();
    },
  };
}

function makeJackBoss(): ActorView {
  const root = new THREE.Group();
  const body = group(root);
  root.scale.setScalar(1.8);
  blobShadow(2.4, root);
  floorGlow(0xff4a6a, 3.2, 0.3, root);
  const box = plastic(0xf0c43a, { clearcoat: 1 });
  mesh(G.rbox(1.35, 1.15, 1.35, 0.1), box, body, 0, 0.7, 0);
  mesh(G.rbox(1.42, 0.16, 1.42, 0.05), plastic(0xd6453a), body, 0, 1.28, 0);
  const lid = group(body, 0, 1.28, -0.55);
  mesh(G.rbox(1.3, 0.12, 1.2, 0.05), plastic(0xe23a4a), lid, 0, 0.2, 0.5);
  const clown = group(body, 0, 1.15, 0);
  mesh(G.sph(0.32), plastic(0xfff1d2), clown, 0, 0.35, 0);
  mesh(G.sph(0.08), plastic(0xd6453a), clown, 0, 0.28, 0.28);
  mesh(G.sph(0.05), plastic(0x2a2118), clown, -0.1, 0.42, 0.26);
  mesh(G.sph(0.05), plastic(0x2a2118), clown, 0.1, 0.42, 0.26);
  mesh(G.cone(0.16, 0.28, 10), plastic(0x3d7ad6), clown, 0, 0.72, 0);
  clown.visible = false;
  const bar = bossBar(root, 2.5);
  let t = 0;
  return {
    root, body, kind: "boss",
    flash() {},
    setHp: bar.setHp,
    update(dt, speed, attacking, dead) {
      t += dt;
      clown.visible = attacking || Math.sin(t * 2) > 0.2;
      lid.rotation.x = clown.visible ? -0.9 : -0.15;
      body.position.y = Math.abs(Math.sin(t * 5)) * 0.08 * Math.min(1, speed + (attacking ? 1 : 0));
      if (dead > 0) { body.rotation.x = dead * 0.7; root.scale.setScalar(1.8 * Math.max(0.3, 1 - dead * 0.5)); }
      bar.face();
    },
  };
}

function makeRobotBoss(): ActorView {
  const root = new THREE.Group();
  const body = group(root);
  root.scale.setScalar(2.15);
  blobShadow(2.8, root);
  floorGlow(0xff7a3a, 3.6, 0.3, root);
  const brass = metal(0xd7a84e, { metalness: 0.58, roughness: 0.22, clearcoat: 0.7 });
  const brassD = metal(0xa87830, { metalness: 0.52, roughness: 0.28 });
  const dark = plastic(0x3a2a1c);

  const legL = group(body, -0.36, 0.82, 0);
  const legR = group(body, 0.36, 0.82, 0);
  for (const leg of [legL, legR]) {
    mesh(G.rbox(0.42, 0.78, 0.46, 0.1), brassD, leg, 0, -0.3, 0);
    mesh(G.rbox(0.52, 0.18, 0.62, 0.06), dark, leg, 0, -0.74, 0.08);
  }
  const torso = group(body, 0, 0.9, 0);
  mesh(G.rbox(1.28, 1.15, 0.86, 0.16), brass, torso, 0, 0.6, 0);
  mesh(G.cyl(0.18, 0.18, 0.08, 18), brassD, torso, -0.3, 0.78, 0.44).rotation.x = Math.PI / 2;
  mesh(G.cyl(0.18, 0.18, 0.08, 18), brassD, torso, 0.3, 0.78, 0.44).rotation.x = Math.PI / 2;
  mesh(G.cyl(0.07, 0.07, 0.04, 12), plastic(0x3a2a12), torso, -0.3, 0.78, 0.49).rotation.x = Math.PI / 2;
  mesh(G.cyl(0.07, 0.07, 0.04, 12), plastic(0x3a2a12), torso, 0.3, 0.78, 0.49).rotation.x = Math.PI / 2;
  mesh(G.rbox(0.32, 0.32, 0.08, 0.05), plastic(0xf0c43a), torso, 0, 0.46, 0.44);
  halo(0xffcc66, 0.9, 0.45, torso, 0, 0.46, 0.55);

  const armL = group(torso, -0.86, 0.95, 0);
  const armR = group(torso, 0.86, 0.95, 0);
  for (const arm of [armL, armR]) {
    mesh(G.sph(0.24), brass, arm);
    mesh(G.rbox(0.32, 0.78, 0.34, 0.1), brassD, arm, 0, -0.46, 0);
    mesh(G.rbox(0.4, 0.3, 0.4, 0.1), dark, arm, 0, -0.96, 0.05);
  }

  const head = group(torso, 0, 1.4, 0.04);
  mesh(G.rbox(0.82, 0.66, 0.7, 0.14), brass, head);
  for (const sx of [-1, 1]) {
    mesh(G.cyl(0.15, 0.15, 0.08, 18), plastic(0xf7f1dc), head, sx * 0.2, 0.05, 0.34).rotation.x = Math.PI / 2;
    mesh(G.sph(0.07), plastic(0x2a2118), head, sx * 0.2, 0.05, 0.4);
    mesh(G.sph(0.025), plastic(0xffffff), head, sx * 0.2 + 0.03, 0.08, 0.45);
  }
  mesh(G.rbox(0.32, 0.07, 0.06, 0.02), dark, head, 0, -0.18, 0.36);
  mesh(G.cyl(0.035, 0.035, 0.52, 8), brassD, head, 0, 0.56, 0);
  const ball = mesh(G.sph(0.12), plastic(0xd6453a, { clearcoat: 1 }), head, 0, 0.86, 0);
  halo(0xff4a3a, 0.7, 0.75, head, 0, 0.86, 0);
  const key = group(body, 0, 1.55, -0.62);
  mesh(G.cyl(0.055, 0.055, 0.32, 8), brassD, key).rotation.x = Math.PI / 2;
  mesh(G.tor(0.18, 0.045), brass, key, 0, 0, -0.2);
  mesh(G.box(0.08, 0.28, 0.05), brass, key, 0, 0, -0.2);

  const bar = hpBar(root, 3.7);
  let t = 0, ph = 0;
  return {
    root, body, kind: "boss",
    flash() {},
    setHp(k) {
      bar.g.visible = true;
      bar.fg.scale.x = Math.max(0.02, k);
      bar.fg.position.x = -(1 - k) * 0.21;
      bar.g.scale.setScalar(1.15);
    },
    update(dt, speed, attacking, dead) {
      t += dt;
      const mv = Math.min(1, speed / 1.6);
      ph += dt * (3 + speed * 2);
      legL.rotation.x = Math.sin(ph) * 0.32 * mv;
      legR.rotation.x = -Math.sin(ph) * 0.32 * mv;
      armL.rotation.x = attacking ? -0.95 : Math.sin(ph) * 0.22;
      armR.rotation.x = attacking ? -0.35 : -Math.sin(ph) * 0.22;
      key.rotation.z = t * (attacking ? 8 : 1.6);
      ball.position.y = 0.86 + Math.sin(t * 4) * 0.025;
      body.position.y = Math.abs(Math.sin(ph)) * 0.045 * mv;
      if (dead > 0) {
        body.rotation.x = dead * 0.7;
        root.scale.setScalar(2.15 * Math.max(0.3, 1 - dead * 0.5));
      }
      bar.g.quaternion.copy(root.quaternion).invert();
    },
  };
}

export function makeFlag(color: number) {
  const g = new THREE.Group();
  mesh(G.cyl(0.045, 0.055, 1.7, 10), plastic(0xf4f0e6), g, 0, 0.85, 0);
  const cloth = mesh(G.box(0.62, 0.36, 0.035), plastic(color), g, 0.34, 1.46, 0);
  mesh(G.sph(0.07), plastic(0xf0c43a), g, 0, 1.74, 0);
  return { root: g, cloth };
}
