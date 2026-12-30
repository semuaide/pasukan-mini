import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const C = {
  gold: 0xf0c14a,
  goldDeep: 0xc8922a,
  green: 0x3f9a3a,
  greenDeep: 0x2a6e2c,
  khaki: 0xc4a46a,
  khakiDeep: 0x8d7040,
  rug: 0x2f6fbf,
  rugDeep: 0x245894,
  wood: 0xc48a52,
  cream: 0xf4e6c8,
  red: 0xd6453a,
  blue: 0x3d7ad6,
  yellow: 0xf0c43a,
  white: 0xf7f4ee,
  ink: 0x2a2118,
};

export function rand(a: number, b: number) { return a + Math.random() * (b - a); }
export function clamp(v: number, a: number, b: number) { return v < a ? a : v > b ? b : v; }
export function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const geoCache = new Map<string, THREE.BufferGeometry>();
function cached(k: string, f: () => THREE.BufferGeometry) {
  let g = geoCache.get(k);
  if (!g) { g = f(); geoCache.set(k, g); }
  return g;
}

export const G = {
  box: (w: number, h: number, d: number) => cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  rbox: (w: number, h: number, d: number, r = 0.06) =>
    cached(`r${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, Math.min(w, h, d) / 2 - 0.001))),
  sph: (r: number, s = 18) => cached(`s${r},${s}`, () => new THREE.SphereGeometry(r, s, Math.max(10, (s * 0.7) | 0))),
  cyl: (t: number, b: number, h: number, s = 18) => cached(`c${t},${b},${h},${s}`, () => new THREE.CylinderGeometry(t, b, h, s)),
  cone: (r: number, h: number, s = 12) => cached(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s)),
  cap: (r: number, l: number) => cached(`p${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 5, 12)),
  tor: (r: number, t: number, arc = Math.PI * 2) => cached(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 8, 36, arc)),
};

const plasticCache = new Map<string, THREE.MeshPhysicalMaterial>();
export function plastic(color: number, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  const key = color + JSON.stringify(o);
  let m = plasticCache.get(key);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.15,
      ...o,
    });
    plasticCache.set(key, m);
  }
  return m;
}

export function matte(color: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02, ...o });
}

export function metal(color: number, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.22, metalness: 0.72, clearcoat: 0.45, clearcoatRoughness: 0.2, envMapIntensity: 1.3, ...o,
  });
}

export function glowMat(color: number, opacity = 0.6) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
}

export function mesh(g: THREE.BufferGeometry, m: THREE.Material, parent?: THREE.Object3D, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  parent?.add(o);
  return o;
}

export function group(parent?: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d")!;
  draw(c, w, h);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

let haloT: THREE.Texture | null = null;
export function haloTex() {
  if (!haloT) haloT = canvasTex(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.2, "rgba(255,255,255,0.7)");
    g.addColorStop(0.5, "rgba(255,255,255,0.18)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(0, 0, w, w);
  });
  return haloT;
}

let shadowT: THREE.Texture | null = null;
export function shadowTex() {
  if (!shadowT) shadowT = canvasTex(64, 64, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, "rgba(40,22,10,0.55)");
    g.addColorStop(1, "rgba(40,22,10,0)");
    c.fillStyle = g; c.fillRect(0, 0, w, w);
  });
  return shadowT;
}

const planeG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export function blobShadow(size: number, parent?: THREE.Object3D) {
  const m = new THREE.Mesh(planeG, new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.9 }));
  m.scale.set(size, 1, size);
  m.position.y = 0.015;
  m.renderOrder = 1;
  m.castShadow = false;
  parent?.add(m);
  return m;
}

export function floorGlow(color: number, size: number, opacity: number, parent?: THREE.Object3D) {
  const m = new THREE.Mesh(planeG, new THREE.MeshBasicMaterial({
    map: haloTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  m.scale.set(size, 1, size);
  m.position.y = 0.03;
  m.renderOrder = 2;
  parent?.add(m);
  return m;
}

export function halo(color: number, size: number, opacity: number, parent?: THREE.Object3D, x = 0, y = 0, z = 0) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  s.scale.set(size, size, 1);
  s.position.set(x, y, z);
  parent?.add(s);
  return s;
}
