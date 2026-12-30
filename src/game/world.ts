import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { G, canvasTex, group, matte, mesh, plastic, seeded } from "./kit";

export const ROOM = { w: 28, d: 34 };

function woodTexture() {
  return canvasTex(1024, 1024, (c, w, h) => {
    const r = seeded(19);
    const plank = 64;
    for (let y = 0; y < h; y += plank) {
      const tone = 132 + r() * 22;
      c.fillStyle = `rgb(${tone + 28},${tone - 8},${tone - 48})`;
      c.fillRect(0, y, w, plank);
      c.fillStyle = "rgba(90,48,18,0.18)";
      c.fillRect(0, y, w, 2);
      for (let i = 0; i < 18; i++) {
        c.strokeStyle = `rgba(120,70,30,${0.05 + r() * 0.08})`;
        c.lineWidth = 1 + r();
        c.beginPath();
        const yy = y + 6 + r() * (plank - 12);
        c.moveTo(0, yy);
        c.bezierCurveTo(w * 0.3, yy + r() * 6 - 3, w * 0.7, yy + r() * 6 - 3, w, yy);
        c.stroke();
      }
      const seam = Math.floor(r() * 4) * 240 + 40;
      c.fillStyle = "rgba(70,36,12,0.22)";
      c.fillRect(seam, y, 3, plank);
    }
  });
}

function parquetTexture(seed: number, a: string, b: string) {
  return canvasTex(512, 512, (c, w, h) => {
    const r = seeded(seed);
    c.fillStyle = a;
    c.fillRect(0, 0, w, h);
    const plank = 56;
    for (let y = 0; y < h; y += plank) {
      for (let x = 0; x < w; x += plank * 2) {
        const odd = ((y / plank) | 0) % 2;
        c.fillStyle = odd ? a : b;
        c.fillRect(x + (odd ? plank : 0), y, plank * 2, plank);
        c.fillStyle = `rgba(92,58,32,${0.16 + r() * 0.06})`;
        c.fillRect(x + (odd ? plank : 0), y, plank * 2, 1);
      }
    }
  });
}

function tileTexture() {
  return canvasTex(512, 512, (c, w, h) => {
    const n = 8, s = w / n;
    c.fillStyle = "#6d8f84";
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      c.fillStyle = (x + y) % 2 ? "#7fbfb0" : "#f3efe4";
      c.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
    }
  });
}

function carpetTexture(base: string, accent: string, motif: string) {
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = accent;
    c.lineWidth = 10;
    c.strokeRect(18, 18, w - 36, h - 36);
    for (let y = 128; y < h; y += 256) {
      for (let x = 128; x < w; x += 256) {
        c.save();
        c.translate(x, y);
        c.rotate(Math.PI / 4);
        c.strokeStyle = accent;
        c.lineWidth = 7;
        c.strokeRect(-46, -46, 92, 92);
        c.restore();
        c.fillStyle = motif;
        c.beginPath();
        c.arc(x, y, 16, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
}

function foamTexture() {
  return canvasTex(512, 512, (c, w, h) => {
    const cols = ["#e4c98a", "#9eb6d4", "#d7a39a", "#a9c4a4", "#d4b0c4", "#efe6d6"];
    const n = 2, s = w / n;
    c.fillStyle = "#d8cbb8";
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      c.fillStyle = cols[(x + y * 2) % cols.length];
      c.fillRect(x * s + 8, y * s + 8, s - 16, s - 16);
      c.fillStyle = "rgba(255,255,255,0.12)";
      c.fillRect(x * s + 22, y * s + 22, s - 48, 14);
    }
  });
}

function wallTexture(base: string, stripe: string, motif: string) {
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    c.fillStyle = stripe;
    for (let x = 0; x < w; x += 42) c.fillRect(x, 0, 14, h);
    c.fillStyle = motif;
    for (let y = 24; y < h - 90; y += 64) for (let x = 22; x < w; x += 64) {
      c.beginPath();
      c.arc(x, y, 9, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "rgba(62,36,18,0.42)";
    c.fillRect(0, h - 118, w, 118);
    c.fillStyle = "rgba(255,244,220,0.18)";
    c.fillRect(0, h - 118, w, 6);
  });
}

function rugTexture() {
  return canvasTex(1024, 1024, (c, w, h) => {
    const r = seeded(4);
    c.fillStyle = "#2f6fbf";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = 90 + r() * 50;
      c.fillStyle = `rgba(${v * 0.45},${v * 0.7},${v + 40},${0.08 + r() * 0.1})`;
      c.fillRect(r() * w, r() * h, 2, 2);
    }
    c.strokeStyle = "#3f8f45";
    c.lineWidth = 54;
    c.strokeRect(28, 28, w - 56, h - 56);
    c.strokeStyle = "#2f6e38";
    c.lineWidth = 10;
    c.strokeRect(62, 62, w - 124, h - 124);
    const cx = w / 2, cy = h / 2;
    const rings = [
      [300, "#d9c7a2"],
      [230, "#2a63ad"],
      [150, "#d9c7a2"],
      [78, "#2a63ad"],
    ] as const;
    for (const [rad, col] of rings) {
      c.beginPath();
      c.arc(cx, cy, rad, 0, Math.PI * 2);
      c.fillStyle = col;
      c.fill();
    }
    c.beginPath();
    c.arc(cx, cy, 28, 0, Math.PI * 2);
    c.fillStyle = "#efe2c4";
    c.fill();
  });
}

function bookCover(title: string, color: string, accent: string) {
  return canvasTex(256, 360, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.fillStyle = accent;
    c.fillRect(0, 0, 18, h);
    c.fillStyle = "rgba(255,255,255,0.16)";
    c.fillRect(28, 28, w - 48, 10);
    c.fillStyle = "#fff8ea";
    c.font = "700 28px Fredoka, sans-serif";
    c.textAlign = "center";
    const words = title.split(" ");
    words.slice(0, 4).forEach((word, i) => c.fillText(word, w / 2 + 6, 150 + i * 34));
    c.fillStyle = "rgba(255,255,255,0.35)";
    c.fillRect(40, h - 48, w - 70, 8);
  });
}

function pageTexture() {
  return canvasTex(128, 256, (c, w, h) => {
    c.fillStyle = "#f3ead6";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(160,140,110,0.35)";
    for (let y = 10; y < h; y += 8) {
      c.beginPath(); c.moveTo(8, y); c.lineTo(w - 8, y); c.stroke();
    }
  });
}

const BOOK_COLORS: [string, string, string][] = [
  ["Petualangan", "#2f5ea8", "#1d3d72"],
  ["Rimba", "#2f7a45", "#1d5230"],
  ["Sahabat", "#b4453a", "#7a2c26"],
  ["Bintang", "#c9a24a", "#8a6a28"],
  ["Laut", "#2a6f8f", "#18485c"],
  ["Kastel", "#6a4a8a", "#432e5c"],
];

export interface Obstacle { x: number; z: number; r: number }

export class World {
  scene = new THREE.Scene();
  root = new THREE.Group();
  obstacles: Obstacle[] = [];
  castleGate: THREE.Group;
  castleOpen = 0;
  train: THREE.Group | null = null;
  trainT = 0;
  roomName = "";
  key: THREE.DirectionalLight;
  flagCloths: THREE.Mesh[] = [];

  constructor(renderer: THREE.WebGLRenderer) {
    const s = this.scene;
    s.background = new THREE.Color(0x6a4a32);
    s.fog = new THREE.Fog(0x8a6240, 28, 52);

    const pm = new THREE.PMREMGenerator(renderer);
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.SphereGeometry(12, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffe2b8, side: THREE.BackSide })));
    const panel = (col: number, x: number, y: number, z: number, w = 8, h = 3) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.2), side: THREE.DoubleSide }));
      p.position.set(x, y, z); p.lookAt(0, 0, 0); env.add(p);
    };
    panel(0xfff1d2, 0, 8, 4, 10, 4);
    panel(0xffc98a, -8, 3, 2);
    panel(0xffe7c4, 8, 4, -2);
    panel(0xd7ecff, 0, 6, -8, 8, 3);
    s.environment = pm.fromScene(env, 0.04).texture;
    s.environmentIntensity = 0.52;
    pm.dispose();

    s.add(new THREE.HemisphereLight(0xffe6c4, 0x4a301c, 0.78));
    this.key = new THREE.DirectionalLight(0xffe1b0, 1.72);
    this.key.position.set(-6, 16, 8);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.camera.near = 2;
    this.key.shadow.camera.far = 40;
    this.key.shadow.camera.left = -16;
    this.key.shadow.camera.right = 16;
    this.key.shadow.camera.top = 16;
    this.key.shadow.camera.bottom = -16;
    this.key.shadow.bias = -0.0008;
    this.key.shadow.radius = 3;
    s.add(this.key);
    const fill = new THREE.DirectionalLight(0xb9d4ff, 0.28);
    fill.position.set(8, 8, -6);
    s.add(fill);
    const rim = new THREE.DirectionalLight(0xfff4dc, 0.22);
    rim.position.set(0, 6, 12);
    s.add(rim);

    s.add(this.root);
    this.castleGate = new THREE.Group();
    this.loadRoom("bedroom");
  }

  loadRoom(name: string) {
    if (this.roomName === name && this.root.children.length) return;
    this.roomName = name;
    while (this.root.children.length) this.root.remove(this.root.children[0]);
    this.obstacles = [];
    this.flagCloths = [];
    this.train = null;
    this.trainT = 0;
    this.castleOpen = 0;
    const look: Record<string, { bg: number; fog: number; wall: string; stripe: string; motif: string; base: number; floor: "wood" | "parquet" | "tile" | "carpet" | "foam"; carpet?: [string, string, string]; plank?: [string, string] }> = {
      bedroom: { bg: 0x3e2a1e, fog: 0x5c4030, wall: "#d7b48a", stripe: "#c49a6c", motif: "#a87848", base: 0x6e4528, floor: "wood" },
      living: { bg: 0x3e2420, fog: 0x5c3832, wall: "#e2b49a", stripe: "#c88870", motif: "#a85a48", base: 0x7a3e30, floor: "carpet", carpet: ["#a56a5c", "#b98476", "#966054"] },
      kitchen: { bg: 0x243834, fog: 0x3e5c54, wall: "#c5e0d6", stripe: "#9ec8ba", motif: "#6a9e90", base: 0x4e7c70, floor: "tile" },
      study: { bg: 0x1c2838, fog: 0x31425a, wall: "#b7c6da", stripe: "#93a6c0", motif: "#6d82a0", base: 0x4e6078, floor: "parquet", plank: ["#6d4a32", "#5e3e28"] },
      playroom: { bg: 0x322448, fog: 0x4a3a64, wall: "#e6d0f0", stripe: "#d0a8e4", motif: "#b078cc", base: 0x8a54a4, floor: "foam" },
    };
    const pal = look[name] ?? look.bedroom;
    this.scene.background = new THREE.Color(pal.bg);
    this.scene.fog = new THREE.Fog(pal.fog, 34, 62);
    this.buildFloor(pal.floor, pal.carpet, pal.plank);
    if (name === "bedroom") {
      this.buildRug();
      this.buildBooks();
      this.castleGate = this.buildCastle();
      this.train = this.buildTrain();
      this.buildProps();
      this.buildBedroomFurniture();
    } else if (name === "living") this.buildLiving();
    else if (name === "kitchen") this.buildKitchen();
    else if (name === "study") this.buildStudy();
    else this.buildPlayroom();
    this.buildRoomShell(pal.wall, pal.stripe, pal.motif, pal.base, name);
    this.keep(this.castleGate);
    if (this.train) this.keep(this.train);
    for (const f of this.flagCloths) this.keep(f);
    this.mergeStatic();
  }

  private addObstacle(x: number, z: number, r: number) {
    this.obstacles.push({ x, z, r });
  }

  private buildFloor(kind: "wood" | "parquet" | "tile" | "carpet" | "foam", carpet?: [string, string, string], plank?: [string, string]) {
    const tex = kind === "tile" ? tileTexture()
      : kind === "foam" ? foamTexture()
      : kind === "carpet" && carpet ? carpetTexture(carpet[0], carpet[1], carpet[2])
      : kind === "parquet" ? parquetTexture(11, plank?.[0] ?? "#6a4328", plank?.[1] ?? "#4e301c")
      : woodTexture();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(kind === "foam" ? 3.2 : kind === "tile" ? 8 : kind === "carpet" ? 3.4 : 5.2, kind === "foam" ? 4 : kind === "tile" ? 10 : kind === "carpet" ? 4.2 : 6.4);
    const floor = mesh(
      new THREE.PlaneGeometry(ROOM.w, ROOM.d).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: tex, roughness: kind === "tile" ? 0.42 : 0.78, metalness: 0.02, envMapIntensity: 0.16 }),
      this.root,
    );
    floor.receiveShadow = true;
    floor.castShadow = false;
    floor.userData.keep = true;
  }

  private mergeStatic() {
    this.root.updateMatrixWorld(true);
    const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const drop: THREE.Mesh[] = [];
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || m.userData.keep) return;
      let p: THREE.Object3D | null = m.parent;
      while (p) { if (p.userData.keep) return; p = p.parent; }
      const mat = m.material as THREE.Material;
      if (Array.isArray(m.material) || mat.transparent) return;
      const cloned = m.geometry.clone();
      const g = cloned.index ? cloned.toNonIndexed() : cloned;
      if (g !== cloned) cloned.dispose();
      for (const name of Object.keys(g.attributes)) {
        if (name !== "position" && name !== "normal" && name !== "uv") g.deleteAttribute(name);
      }
      if (!g.getAttribute("normal")) g.computeVertexNormals();
      if (!g.getAttribute("uv")) {
        const count = g.getAttribute("position").count;
        g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      g.applyMatrix4(m.matrixWorld);
      if (!buckets.has(mat)) buckets.set(mat, []);
      buckets.get(mat)!.push(g);
      drop.push(m);
    });
    for (const m of drop) {
      for (const child of [...m.children]) {
        if (child.userData.keep) this.root.attach(child);
      }
      m.parent?.remove(m);
    }
    for (const [mat, geos] of buckets) {
      const merged = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
      if (!merged) {
        for (const g of geos) {
          const loose = new THREE.Mesh(g, mat);
          loose.castShadow = true;
          loose.receiveShadow = true;
          loose.userData.keep = true;
          this.root.add(loose);
        }
        continue;
      }
      if (merged !== geos[0]) geos.forEach((g) => g.dispose());
      const out = new THREE.Mesh(merged, mat);
      out.castShadow = true;
      out.receiveShadow = true;
      out.userData.keep = true;
      this.root.add(out);
    }
  }

  private keep(o: THREE.Object3D) {
    o.userData.keep = true;
    o.traverse((c) => { c.userData.keep = true; });
    return o;
  }

  private buildRug() {
    const tex = rugTexture();
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    const rug = mesh(
      new THREE.PlaneGeometry(10.6, 12.6).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, envMapIntensity: 0.12 }),
      this.root, 0, 0.03, 1.1,
    );
    rug.receiveShadow = true;
    rug.castShadow = false;
    const lip = mesh(G.rbox(10.95, 0.035, 12.95, 0.03), matte(0x2f7a3c), this.root, 0, 0.012, 1.1);
    lip.castShadow = false;
    lip.receiveShadow = true;
  }

  private bookStack(x: number, z: number, n: number, rot: number, scale = 1) {
    const g = group(this.root, x, 0, z);
    g.rotation.y = rot;
    const pages = new THREE.MeshStandardMaterial({ map: pageTexture(), roughness: 0.85 });
    for (let i = 0; i < n; i++) {
      const [title, col, acc] = BOOK_COLORS[(i + Math.abs(Math.round(x))) % BOOK_COLORS.length];
      const cover = new THREE.MeshStandardMaterial({ map: bookCover(title, col, acc), roughness: 0.55 });
      const w = (1.55 + (i % 3) * 0.08) * scale;
      const d = (2.15 + (i % 2) * 0.1) * scale;
      const h = 0.28 * scale;
      const book = group(g, (i % 2) * 0.04, 0.16 * scale + i * h, (i % 3) * 0.03);
      book.rotation.y = (i % 2 ? 0.04 : -0.03);
      const body = mesh(G.rbox(w, h * 0.92, d, 0.03), cover, book);
      body.castShadow = true;
      mesh(G.box(w * 0.9, h * 0.55, d * 0.9), pages, book, 0.02, 0, 0).castShadow = false;
      mesh(G.box(0.08, h * 0.9, d * 0.98), plastic(new THREE.Color(acc).getHex()), book, -w / 2 + 0.03, 0, 0);
    }
    this.addObstacle(x, z, 1.15 * scale);
    return g;
  }

  private buildBooks() {
    this.bookStack(-5.35, -1.6, 8, 0.12, 1.22);
    this.bookStack(-5.15, 2.15, 6, -0.18, 1.08);
    this.bookStack(-5.4, 5.0, 4, 0.28, 0.96);
    this.bookStack(5.55, 5.6, 3, -0.25, 0.88);
    // alas kastel: tumpukan buku yang terlihat dari depan
    this.bookStack(-1.7, -7.15, 5, 0.02, 1.28);
    this.bookStack(1.75, -7.2, 5, -0.04, 1.28);
    this.bookStack(0.02, -7.85, 4, 0.01, 1.38);
    this.bookStack(-3.15, -6.55, 3, 0.4, 1.05);
    this.bookStack(3.2, -6.6, 3, -0.35, 1.05);
  }

  private block(parent: THREE.Object3D, color: number, x: number, y: number, z: number, s = 0.72) {
    const b = mesh(G.rbox(s, s, s, 0.08), plastic(color), parent, x, y, z);
    const stud = mesh(G.cyl(s * 0.18, s * 0.18, s * 0.12, 12), plastic(color), b, 0, s * 0.52, 0);
    stud.castShadow = false;
    return b;
  }

  private buildCastle() {
    const baseY = 1.72;
    const castle = group(this.root, 0.05, baseY, -7.45);
    const cols = [0x2f6fd0, 0xd6453a, 0xf0c43a, 0x3f9a3a, 0xe8e2d4, 0x2f6fd0];
    const s = 0.62;
    const step = 0.64;
    // dinding depan berlapis, dengan lubang gerbang
    for (let depth = 0; depth < 2; depth++) {
      for (let y = 0; y < 5; y++) {
        for (let x = -3; x <= 3; x++) {
          if (depth === 0 && y < 3 && Math.abs(x) <= 1) continue;
          if (depth === 1 && y < 2 && x === 0) continue;
          const col = cols[(x + y + depth + 6) % cols.length];
          this.block(castle, col, x * step, y * step + s * 0.5, -depth * step, s);
        }
      }
    }
    // dinding samping agar kastel punya kedalaman
    for (const sx of [-1, 1]) {
      for (let y = 0; y < 4; y++) {
        for (let z = 1; z <= 3; z++) {
          this.block(castle, cols[(y + z) % cols.length], sx * 3 * step, y * step + s * 0.5, -z * step, s);
        }
      }
    }
    // menara sudut
    for (const sx of [-1, 1]) {
      for (let y = 0; y < 7; y++) {
        const col = y % 2 ? 0x2f6fd0 : 0xd6453a;
        this.block(castle, col, sx * 3.55 * step, y * step + s * 0.5, 0.08, s * 0.95);
        if (y < 5) this.block(castle, col, sx * 3.55 * step, y * step + s * 0.5, -step, s * 0.95);
      }
      this.block(castle, 0xf0c43a, sx * 3.55 * step, 7 * step + 0.2, -0.2, s * 0.82);
    }
    // gerbang kayu dan lengkung
    const arch = mesh(G.tor(0.78, 0.11, Math.PI), plastic(0xc4a46a), castle, 0, 1.55, 0.42);
    arch.rotation.z = Math.PI;
    mesh(G.rbox(0.2, 1.5, 0.2, 0.04), plastic(0xc4a46a), castle, -0.78, 0.75, 0.42);
    mesh(G.rbox(0.2, 1.5, 0.2, 0.04), plastic(0xc4a46a), castle, 0.78, 0.75, 0.42);

    const gate = group(castle, 0, 0, 0.28);
    mesh(G.rbox(1.35, 1.7, 0.14, 0.05), plastic(0x8a5a32), gate, 0, 0.88, 0);
    mesh(G.rbox(0.08, 1.55, 0.04, 0.02), plastic(0x6a4224), gate, 0, 0.88, 0.08);
    mesh(G.cyl(0.08, 0.08, 0.08, 10), metalish(), gate, 0.38, 0.88, 0.1);

    for (const sx of [-1, 1]) {
      const pole = mesh(G.cyl(0.035, 0.035, 1.05, 8), plastic(0xf2efe6), castle, sx * 3.55 * step, 7 * step + 0.85, -0.15);
      const flag = mesh(G.box(0.48, 0.28, 0.03), plastic(0xf0c43a), pole, 0.26, 0.32, 0);
      this.flagCloths.push(flag);
    }
    this.addObstacle(0.05, -7.35, 2.55);
    return gate;
  }

  private rail(parent: THREE.Object3D, x: number, z: number, rot: number) {
    const g = group(parent, x, 0.04, z);
    g.rotation.y = rot;
    mesh(G.rbox(0.12, 0.06, 1.15, 0.02), plastic(0x8a5a32), g, -0.28, 0, 0);
    mesh(G.rbox(0.12, 0.06, 1.15, 0.02), plastic(0x8a5a32), g, 0.28, 0, 0);
    mesh(G.box(0.7, 0.03, 0.1), plastic(0x6a4424), g, 0, -0.01, 0);
  }

  private buildTrain() {
    const track = group(this.root);
    // oval on the right
    const cx = 5.85, cz = -0.4, rx = 1.55, rz = 3.7;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const x = cx + Math.cos(a) * rx;
      const z = cz + Math.sin(a) * rz;
      const a2 = ((i + 1) / 28) * Math.PI * 2;
      const x2 = cx + Math.cos(a2) * rx;
      const z2 = cz + Math.sin(a2) * rz;
      this.rail(track, (x + x2) / 2, (z + z2) / 2, Math.atan2(x2 - x, z2 - z));
    }
    const train = group(this.root, cx + rx, 0.12, cz);
    const red = plastic(0xd6453a);
    const blue = plastic(0x2f6fd0);
    mesh(G.rbox(0.7, 0.42, 1.05, 0.08), red, train, 0, 0.28, 0);
    mesh(G.rbox(0.55, 0.38, 0.5, 0.08), blue, train, 0, 0.62, -0.15);
    mesh(G.cyl(0.12, 0.14, 0.28, 12), plastic(0xf0c43a), train, 0, 0.55, 0.42);
    for (const [x, z] of [[-0.28, 0.32], [0.28, 0.32], [-0.28, -0.32], [0.28, -0.32]] as const) {
      const wh = mesh(G.cyl(0.12, 0.12, 0.08, 12), plastic(0x2a2118), train, x, 0.12, z);
      wh.rotation.z = Math.PI / 2;
    }
    this.addObstacle(cx, cz, 1.15);
    return train;
  }

  private buildProps() {
    const colors = [0xd6453a, 0x2f6fd0, 0xf0c43a, 0x3f9a3a, 0xf2efe6];
    const spots: [number, number, number][] = [
      [-3.2, 6.4, 0.46], [3.4, 6.8, 0.42], [-4.6, -5.2, 0.5], [4.4, -5.4, 0.44],
      [-2.2, -4.0, 0.38], [2.6, 4.2, 0.4], [4.7, 3.0, 0.36], [-4.8, 6.6, 0.42],
      [1.5, 7.1, 0.34], [-1.1, 7.2, 0.38], [6.4, 4.2, 0.4], [-6.6, -4.8, 0.46],
      [-3.6, 3.6, 0.4], [3.8, -3.2, 0.36], [-2.8, -6.2, 0.42], [2.9, -6.0, 0.4],
    ];
    spots.forEach(([x, z, s], i) => {
      const b = this.block(this.root, colors[i % colors.length], x, s / 2, z, s);
      b.rotation.y = i * 0.4;
      if (i % 3 === 0) this.block(this.root, colors[(i + 2) % colors.length], x + 0.05, s + s * 0.45, z, s * 0.9);
      this.addObstacle(x, z, s * 0.7);
    });

    // toy bin
    const bin = group(this.root, -4.8, 0, 6.8);
    mesh(G.rbox(1.7, 0.9, 1.25, 0.08), plastic(0x2f6fd0), bin, 0, 0.45, 0);
    mesh(G.rbox(1.78, 0.1, 1.32, 0.04), plastic(0x2458a8), bin, 0, 0.92, 0);
    this.block(bin, 0xd6453a, -0.3, 1.15, 0.1, 0.4);
    this.block(bin, 0xf0c43a, 0.25, 1.2, -0.1, 0.36);
    this.addObstacle(-4.8, 6.8, 1.05);

    // rocket book
    const rocket = group(this.root, 4.9, 0.05, 6.9);
    rocket.rotation.y = -0.4;
    mesh(G.rbox(1.5, 0.12, 1.9, 0.03), plastic(0x2f6fd0), rocket, 0, 0.06, 0);
    mesh(G.box(1.3, 0.02, 1.6), new THREE.MeshStandardMaterial({
      map: canvasTex(256, 320, (c, w, h) => {
        c.fillStyle = "#1d4f9a"; c.fillRect(0, 0, w, h);
        c.fillStyle = "#f0c43a"; c.beginPath(); c.moveTo(128, 40); c.lineTo(168, 150); c.lineTo(88, 150); c.fill();
        c.fillStyle = "#d6453a"; c.fillRect(108, 150, 40, 70);
        c.fillStyle = "#fff"; c.font = "700 28px sans-serif"; c.textAlign = "center"; c.fillText("ROKET", 128, 270);
      }), roughness: 0.6,
    }), rocket, 0, 0.13, 0);
    this.addObstacle(4.9, 6.9, 0.9);

    // crayons and dice
    const crayon = (x: number, z: number, col: number, rot: number) => {
      const g = group(this.root, x, 0.08, z);
      g.rotation.z = Math.PI / 2;
      g.rotation.y = rot;
      mesh(G.cyl(0.07, 0.07, 0.7, 10), plastic(col), g);
      mesh(G.cone(0.07, 0.16, 10), plastic(0xf4e6c8), g, 0, 0.42, 0);
    };
    crayon(-3.8, 4.8, 0xd6453a, 0.4);
    crayon(-3.4, 5.1, 0x2f6fd0, 0.9);
    crayon(3.2, -3.6, 0x3f9a3a, -0.3);
    const die = mesh(G.rbox(0.38, 0.38, 0.38, 0.05), plastic(0xf7f4ee), this.root, 2.4, 0.2, 6.6);
    die.rotation.set(0.3, 0.5, 0.1);

    // loose yellow block near rug like concept
    this.block(this.root, 0xf0c43a, -3.4, 0.28, 3.4, 0.56);
  }

  private buildRoomShell(wallBase: string, stripe: string, motif: string, baseCol: number, room: string) {
    const tex = wallTexture(wallBase, stripe, motif);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 1.4);
    const wall = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.02 });
    const base = matte(baseCol);
    const back = mesh(G.box(ROOM.w + 1, 7.2, 0.3), wall, this.root, 0, 3.6, -ROOM.d / 2 - 0.1);
    back.castShadow = false;
    mesh(G.box(0.3, 7.2, ROOM.d + 1), wall, this.root, -ROOM.w / 2 - 0.1, 3.6, 0).castShadow = false;
    mesh(G.box(0.3, 7.2, ROOM.d + 1), wall, this.root, ROOM.w / 2 + 0.1, 3.6, 0).castShadow = false;
    mesh(G.box(ROOM.w, 0.42, 0.18), base, this.root, 0, 0.21, -ROOM.d / 2 + 0.1).castShadow = false;
    mesh(G.box(0.18, 0.42, ROOM.d), base, this.root, -ROOM.w / 2 + 0.12, 0.21, 0).castShadow = false;
    mesh(G.box(0.18, 0.42, ROOM.d), base, this.root, ROOM.w / 2 - 0.12, 0.21, 0).castShadow = false;
    const winX = room === "kitchen" ? 5.4 : room === "study" ? -5.6 : 5.2;
    const win = group(this.root, winX, 2.55, -ROOM.d / 2 + 0.16);
    mesh(G.rbox(2.8, 2.05, 0.1, 0.04), plastic(0xf7f1e4), win);
    mesh(G.rbox(2.35, 1.62, 0.05, 0.02), plastic(room === "study" ? 0x7eacd4 : 0x8ec8e4), win, 0, 0, 0.05);
    mesh(G.box(0.07, 1.62, 0.06), plastic(0xf7f1e4), win, 0, 0, 0.08);
    mesh(G.box(2.35, 0.07, 0.06), plastic(0xf7f1e4), win, 0, 0, 0.08);
    mesh(G.rbox(0.28, 2.15, 0.12, 0.03), plastic(room === "living" ? 0x8a3a32 : 0xc4a46a), win, -1.55, 0, 0.04);
    mesh(G.rbox(0.28, 2.15, 0.12, 0.03), plastic(room === "living" ? 0x8a3a32 : 0xc4a46a), win, 1.55, 0, 0.04);
    const pic = (x: number, col: number, y = 2.35) => {
      mesh(G.rbox(1.35, 1.05, 0.07, 0.03), plastic(0x5a381c), this.root, x, y, -ROOM.d / 2 + 0.16);
      mesh(G.rbox(1.12, 0.82, 0.04, 0.02), plastic(col), this.root, x, y, -ROOM.d / 2 + 0.2);
    };
    if (room === "bedroom") { pic(-6.2, 0x3d7ad6); pic(-4.4, 0xd6453a); pic(-2.6, 0xf0c43a); }
    if (room === "living") { pic(-6.4, 0xc45a3a); pic(-4.6, 0x2f6f8f); pic(2.4, 0xf0c43a); pic(4.2, 0x3f9a3a); }
    if (room === "kitchen") {
      for (let i = 0; i < 5; i++) {
        mesh(G.rbox(1.9, 1.7, 0.62, 0.05), plastic(0xf4f0e6), this.root, -6.4 + i * 1.85, 2.7, -ROOM.d / 2 + 0.46);
        mesh(G.rbox(0.14, 0.14, 0.08, 0.02), plastic(0xc4a46a), this.root, -6.4 + i * 1.85, 2.7, -ROOM.d / 2 + 0.8);
      }
      pic(-7.4, 0x3f9a3a, 3.15);
    }
    if (room === "study") { pic(-2.4, 0x2f4f78); pic(-0.6, 0xc4a46a); pic(1.4, 0x8a5a32); }
    if (room === "playroom") {
      pic(-6.6, 0xe23a8a); pic(-4.8, 0x3d7ad6); pic(-3.0, 0xf0c43a); pic(3.2, 0x3f9a3a);
      for (let i = 0; i < 7; i++) {
        mesh(G.cone(0.28, 0.48, 3), plastic([0xd6453a, 0xf0c43a, 0x3d7ad6, 0x3f9a3a, 0xe23a8a][i % 5]), this.root, -4.2 + i * 1.15, 3.7, -ROOM.d / 2 + 0.28);
      }
    }
  }

  private buildBedroomFurniture() {
    const bed = group(this.root, -6.15, 0, 6.9);
    bed.rotation.y = 0.08;
    mesh(G.rbox(4.6, 1.15, 6.4, 0.1), plastic(0x7a4e2c), bed, 0, 0.7, 0);
    mesh(G.rbox(4.25, 0.55, 6.0, 0.1), plastic(0xf7f1e6), bed, 0, 1.45, 0);
    mesh(G.rbox(4.15, 0.28, 3.3, 0.08), plastic(0x2f6fbf), bed, 0, 1.82, 1.05);
    mesh(G.rbox(1.7, 0.38, 0.85, 0.1), plastic(0xfff8ee), bed, -0.95, 1.9, -2.15);
    mesh(G.rbox(1.7, 0.38, 0.85, 0.1), plastic(0xfff8ee), bed, 0.95, 1.9, -2.15);
    mesh(G.rbox(4.6, 3.3, 0.28, 0.06), plastic(0x6a4224), bed, 0, 2.15, -3.1);
    const wardrobe = group(this.root, 3.2, 0, 7.55);
    wardrobe.rotation.y = -0.42;
    mesh(G.rbox(2.8, 6.1, 2.1, 0.08), plastic(0x7a4e2c), wardrobe, 0, 3.05, 0);
    mesh(G.rbox(1.15, 5.3, 0.1, 0.03), plastic(0xc4a46a), wardrobe, -0.62, 3.0, 1.08);
    mesh(G.rbox(1.15, 5.3, 0.1, 0.03), plastic(0xc4a46a), wardrobe, 0.62, 3.0, 1.08);
    mesh(G.sph(0.1), plastic(0xf0c43a), wardrobe, -0.16, 3.0, 1.18);
    mesh(G.sph(0.1), plastic(0xf0c43a), wardrobe, 0.16, 3.0, 1.18);
    const lamp = group(this.root, -2.7, 0, 7.3);
    mesh(G.cyl(0.32, 0.4, 0.2, 12), plastic(0x6a4224), lamp, 0, 0.1, 0);
    mesh(G.cyl(0.09, 0.09, 2.8, 8), plastic(0xc4a46a), lamp, 0, 1.55, 0);
    mesh(G.cone(0.85, 0.95, 12), plastic(0xffe2a8), lamp, 0, 3.2, 0);
    mesh(G.sph(0.42), plastic(0xd6453a), this.root, 1.55, 0.42, 8.05);
    mesh(G.sph(0.32), plastic(0x3d7ad6), this.root, 2.15, 0.32, 8.25);
    this.block(this.root, 0xf0c43a, -1.6, 0.42, 8.0, 0.8);
    this.block(this.root, 0x3f9a3a, 1.5, 0.38, 8.1, 0.72);
  }

  private rugPatch(color: number, lip: number, w: number, d: number, x: number, z: number) {
    const rug = mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), matte(color, { roughness: 0.92 }), this.root, x, 0.03, z);
    rug.receiveShadow = true;
    rug.castShadow = false;
    mesh(G.rbox(w + 0.3, 0.03, d + 0.3, 0.03), matte(lip), this.root, x, 0.012, z).castShadow = false;
  }

  private gateDoor(x: number, z: number, color: number, label: number) {
    const gate = group(this.root, x, 0, z);
    mesh(G.rbox(2.4, 2.3, 0.18, 0.06), plastic(color), gate, 0, 1.15, 0);
    mesh(G.rbox(0.18, 0.18, 0.08, 0.03), plastic(label), gate, 0.7, 1.15, 0.12);
    return gate;
  }

  private buildLiving() {
    this.rugPatch(0x8a342c, 0x5c221c, 8.4, 6.6, 0.1, 0.2);
    const sofa = (x: number, z: number, rot: number) => {
      const g = group(this.root, x, 0, z);
      g.rotation.y = rot;
      mesh(G.rbox(5.4, 1.25, 2.35, 0.14), plastic(0x245e7c), g, 0, 0.85, 0);
      mesh(G.rbox(5.4, 2.15, 0.48, 0.12), plastic(0x1c4c66), g, 0, 2.15, -0.95);
      mesh(G.rbox(0.5, 1.45, 2.15, 0.12), plastic(0x1c4c66), g, -2.5, 1.55, 0);
      mesh(G.rbox(0.5, 1.45, 2.15, 0.12), plastic(0x1c4c66), g, 2.5, 1.55, 0);
      mesh(G.rbox(1.15, 0.42, 0.78, 0.1), plastic(0xf0c43a), g, -1.15, 1.62, 0.25);
      mesh(G.rbox(1.15, 0.42, 0.78, 0.1), plastic(0xd6453a), g, 0.95, 1.62, 0.18);
      mesh(G.rbox(0.9, 0.36, 0.68, 0.1), plastic(0xf4efe4), g, 0.05, 1.58, -0.2);
    };
    sofa(-5.55, 1.7, Math.PI / 2);
    sofa(4.25, 2.2, -Math.PI / 2);
    const table = group(this.root, 0.05, 0, 0.55);
    mesh(G.rbox(3.6, 0.22, 2.1, 0.07), plastic(0xb8884e), table, 0, 1.15, 0);
    mesh(G.cyl(0.14, 0.14, 1.05, 10), plastic(0x6a4224), table, -1.25, 0.52, -0.65);
    mesh(G.cyl(0.14, 0.14, 1.05, 10), plastic(0x6a4224), table, 1.25, 0.52, 0.65);
    mesh(G.cyl(0.36, 0.28, 0.18, 12), plastic(0xf4f0e6), table, 0.35, 1.36, 0.1);
    mesh(G.sph(0.14), plastic(0xd6453a), table, 0.25, 1.52, 0.02);
    mesh(G.rbox(0.75, 0.08, 0.55, 0.02), plastic(0x3d7ad6), table, -0.5, 1.32, -0.15);
    const plant = (x: number, z: number) => {
      mesh(G.cyl(0.52, 0.64, 1.15, 12), plastic(0xc46a32), this.root, x, 0.58, z);
      mesh(G.sph(0.95), plastic(0x2a7230), this.root, x, 1.75, z);
      mesh(G.sph(0.62), plastic(0x3f9a3a), this.root, x + 0.48, 2.1, z - 0.16);
      mesh(G.sph(0.5), plastic(0x348a38), this.root, x - 0.4, 2.0, z + 0.14);
    };
    plant(-5.3, -3.4);
    plant(5.2, -3.1);
    const lamp = group(this.root, -5.6, 0, 5.8);
    mesh(G.cyl(0.3, 0.38, 0.18, 12), plastic(0x6a4224), lamp, 0, 0.1, 0);
    mesh(G.cyl(0.08, 0.08, 3.1, 8), plastic(0xc4a46a), lamp, 0, 1.7, 0);
    mesh(G.cone(0.78, 0.85, 12), plastic(0xffe7b0), lamp, 0, 3.5, 0);
    mesh(G.rbox(1.9, 1.35, 1.2, 0.07), plastic(0x8a5a32), this.root, 5.5, 0.68, 5.7);
    mesh(G.rbox(0.9, 0.1, 0.65, 0.02), plastic(0xf4efe4), this.root, 5.5, 1.42, 5.7);
    const tv = group(this.root, 0, 0, -7.55);
    mesh(G.rbox(7.2, 1.55, 1.8, 0.1), plastic(0x6a4224), tv, 0, 0.78, 0);
    mesh(G.rbox(6.2, 3.5, 0.28, 0.07), plastic(0x1c242c), tv, 0, 3.35, -0.1);
    mesh(G.rbox(5.5, 2.9, 0.06, 0.02), plastic(0x4aa0d8), tv, 0, 3.35, 0.08);
    mesh(G.rbox(0.95, 0.22, 0.5, 0.04), plastic(0x2a2118), tv, -2.1, 1.68, 0.45);
    mesh(G.rbox(1.15, 0.16, 0.36, 0.03), plastic(0xc0c6cc), tv, 2.0, 1.66, 0.42);
    this.castleGate = this.gateDoor(0, -6.55, 0x8a5a32, 0xf0c43a);
  }

  private buildKitchen() {
    const fridge = group(this.root, -5.85, 0, 3.2);
    fridge.rotation.y = 0.38;
    mesh(G.rbox(3.15, 6.3, 2.35, 0.1), plastic(0xe8eef2), fridge, 0, 3.15, 0);
    mesh(G.rbox(2.6, 0.12, 0.12, 0.02), plastic(0x8aa0b0), fridge, 0.05, 4.15, 1.22);
    mesh(G.rbox(2.6, 0.12, 0.12, 0.02), plastic(0x8aa0b0), fridge, 0.05, 1.85, 1.22);
    mesh(G.rbox(1.05, 1.45, 0.06, 0.02), plastic(0x8fd0ff), fridge, 0.5, 4.35, 1.22);
    const stove = group(this.root, 3.25, 0, 3.2);
    stove.rotation.y = 0;
    mesh(G.rbox(4.1, 2.15, 2.6, 0.1), plastic(0xd5dbe0), stove, 0, 1.08, 0);
    mesh(G.rbox(4.1, 1.45, 0.24, 0.04), plastic(0x2a3038), stove, 0, 2.85, -1.15);
    mesh(G.rbox(1.7, 0.9, 0.85, 0.05), plastic(0xc0c6cc), stove, 0, 3.45, -0.85);
    for (const [x, z] of [[-0.75, 0.4], [0.75, 0.4], [-0.75, -0.4], [0.75, -0.4]] as const) {
      mesh(G.cyl(0.38, 0.38, 0.08, 14), plastic(0x2a2118), stove, x, 2.2, z);
    }
    mesh(G.cyl(0.42, 0.48, 0.46, 14), plastic(0xc0c6cc), stove, -0.7, 2.5, 0.35);
    mesh(G.cyl(0.34, 0.4, 0.38, 12), plastic(0xd6453a), stove, 0.7, 2.46, -0.28);
    mesh(G.cyl(0.1, 0.1, 0.36, 8), plastic(0x2a2118), stove, -0.7, 2.88, 0.35);
    const island = group(this.root, 0, 0, -0.7);
    mesh(G.rbox(4.2, 1.85, 2.4, 0.1), plastic(0xf7f4ee), island, 0, 0.92, 0);
    mesh(G.rbox(4.4, 0.16, 2.55, 0.04), plastic(0xc4a46a), island, 0, 1.92, 0);
    mesh(G.sph(0.24), plastic(0xd6453a), island, -0.7, 2.16, -0.2);
    mesh(G.sph(0.2), plastic(0xf0c43a), island, -0.15, 2.14, 0.3);
    mesh(G.sph(0.2), plastic(0x3f9a3a), island, 0.45, 2.14, -0.25);
    mesh(G.sph(0.18), plastic(0xe07a2a), island, 0.9, 2.12, 0.25);
    mesh(G.cyl(0.36, 0.3, 0.2, 12), plastic(0xf4f0e6), island, -0.1, 2.12, 0.55);
    const sink = group(this.root, -5.7, 0, -2.9);
    sink.rotation.y = 0.3;
    mesh(G.rbox(2.9, 1.7, 1.7, 0.08), plastic(0xd9dde2), sink, 0, 0.85, 0);
    mesh(G.rbox(2.1, 0.16, 1.05, 0.04), plastic(0x8fd0ff), sink, 0, 1.76, 0);
    mesh(G.cyl(0.1, 0.1, 0.55, 10), plastic(0xc0c6cc), sink, 0.15, 2.1, -0.35);
    mesh(G.rbox(2.3, 3.1, 1.15, 0.06), plastic(0xc46a32), this.root, 5.6, 1.55, -3.3);
    mesh(G.rbox(1.9, 0.1, 0.85, 0.02), plastic(0x8a5a32), this.root, 5.6, 2.3, -3.3);
    mesh(G.cyl(0.28, 0.34, 0.36, 12), plastic(0xc0c6cc), this.root, 5.25, 2.6, -3.15);
    mesh(G.rbox(5.6, 1.55, 1.4, 0.07), plastic(0xf4f0e6), this.root, 0, 0.78, -7.7);
    mesh(G.rbox(5.75, 0.12, 1.5, 0.03), plastic(0xc4a46a), this.root, 0, 1.62, -7.7);
    mesh(G.cyl(0.34, 0.28, 0.1, 12), plastic(0xf0c43a), this.root, 2.15, 0.06, 4.7);
    mesh(G.sph(0.13), plastic(0xd6453a), this.root, 1.95, 0.14, 4.55);
    mesh(G.sph(0.11), plastic(0xf0c43a), this.root, 2.35, 0.12, 4.85);
    mesh(G.rbox(0.85, 0.05, 0.55, 0.02), plastic(0xf4e6c8), this.root, -1.7, 0.04, 4.9);
    mesh(G.sph(0.08), plastic(0xc46a32), this.root, -1.55, 0.1, 4.8);
    mesh(G.cyl(0.3, 0.34, 0.32, 12), plastic(0xc0c6cc), this.root, 2.6, 0.18, 6.3);
    this.castleGate = this.gateDoor(0, -7.2, 0x3f9a3a, 0xf0c43a);
  }

  private buildStudy() {
    this.rugPatch(0x243e66, 0x16283f, 8.6, 7.0, 0, 1.0);
    const shelf = (x: number, z: number, rot: number) => {
      const g = group(this.root, x, 0, z);
      g.rotation.y = rot;
      mesh(G.rbox(4.3, 5.8, 0.22, 0.04), plastic(0x5c3820), g, 0, 2.9, -0.62);
      mesh(G.rbox(0.22, 5.8, 1.35, 0.04), plastic(0x5c3820), g, -2.15, 2.9, 0);
      mesh(G.rbox(0.22, 5.8, 1.35, 0.04), plastic(0x5c3820), g, 2.15, 2.9, 0);
      mesh(G.rbox(4.3, 0.18, 1.35, 0.03), plastic(0x6a4224), g, 0, 0.2, 0);
      for (const y of [1.45, 2.75, 4.05, 5.35]) mesh(G.rbox(4.05, 0.1, 1.2, 0.02), plastic(0x8a5a32), g, 0, y, 0.02);
      const colors = [0xd6453a, 0x2f6fd0, 0xf0c43a, 0x3f9a3a, 0x6a4a8a];
      const books = new THREE.InstancedMesh(G.rbox(0.28, 0.95, 0.42, 0.02), plastic(0xffffff), 48);
      books.userData.keep = true;
      books.castShadow = true;
      const dummy = new THREE.Object3D();
      let n = 0;
      for (let row = 0; row < 4; row++) for (let i = 0; i < 12; i++) {
        dummy.position.set(-1.7 + i * 0.3, 1.98 + row * 1.3, 0.28);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        books.setMatrixAt(n, dummy.matrix);
        books.setColorAt(n, new THREE.Color(colors[(row + i) % colors.length]));
        n++;
      }
      books.instanceColor!.needsUpdate = true;
      g.add(books);
    };
    shelf(-6.15, 0.15, 0.42);
    shelf(5.55, 2.35, -0.28);
    mesh(G.rbox(1.8, 1.25, 1.25, 0.07), plastic(0x6a4224), this.root, -5.1, 0.62, 5.3);
    mesh(G.rbox(1.5, 0.14, 0.95, 0.03), plastic(0x8a5a32), this.root, -5.1, 1.32, 5.3);
    mesh(G.sph(1.05), plastic(0x2f6fbf), this.root, 5.0, 1.7, 5.1);
    mesh(G.cyl(0.18, 0.26, 1.15, 10), plastic(0xc4a46a), this.root, 5.0, 0.58, 5.1);
    mesh(G.tor(1.18, 0.06), plastic(0xc4a46a), this.root, 5.0, 1.7, 5.1).rotation.y = 0.55;
    const pencil = (x: number, z: number, col: number, rot: number) => {
      const g = group(this.root, x, 0.09, z);
      g.rotation.z = Math.PI / 2;
      g.rotation.y = rot;
      mesh(G.cyl(0.07, 0.07, 1.05, 8), plastic(col), g);
      mesh(G.cone(0.07, 0.18, 8), plastic(0xf4e6c8), g, 0, 0.6, 0);
    };
    pencil(-2.0, 6.3, 0xf0c43a, 0.4);
    pencil(-1.3, 6.55, 0xd6453a, 0.9);
    pencil(2.2, 6.1, 0x2f6fd0, -0.3);
    mesh(G.rbox(1.05, 0.035, 0.78, 0.01), plastic(0xf7f1e4), this.root, -2.8, 0.04, 5.5);
    mesh(G.rbox(0.85, 0.035, 0.62, 0.01), plastic(0xfff8ea), this.root, 1.5, 0.04, 5.8);
    mesh(G.rbox(0.7, 0.03, 0.5, 0.01), plastic(0xf4efe4), this.root, 0.4, 0.04, 6.4);
    const chair = group(this.root, 2.3, 0, -3.1);
    chair.rotation.y = Math.PI;
    mesh(G.rbox(1.25, 0.16, 1.25, 0.04), plastic(0x6a4224), chair, 0, 1.15, 0);
    mesh(G.rbox(1.25, 1.55, 0.14, 0.04), plastic(0x6a4224), chair, 0, 2.0, -0.55);
    mesh(G.cyl(0.1, 0.1, 1.05, 8), plastic(0x6a4224), chair, -0.42, 0.55, -0.38);
    mesh(G.cyl(0.1, 0.1, 1.05, 8), plastic(0x6a4224), chair, 0.42, 0.55, 0.38);
    mesh(G.cyl(0.62, 0.72, 1.35, 12), plastic(0xc4a46a), this.root, -2.4, 0.68, -2.6);
    const desk = group(this.root, 0, 0, -7.75);
    mesh(G.rbox(7.4, 0.24, 2.6, 0.06), plastic(0x7a4e2c), desk, 0, 2.15, 0);
    mesh(G.rbox(0.26, 2.15, 2.2, 0.04), plastic(0x5c3820), desk, -3.3, 1.08, 0);
    mesh(G.rbox(0.26, 2.15, 2.2, 0.04), plastic(0x5c3820), desk, 3.3, 1.08, 0);
    mesh(G.rbox(1.15, 0.1, 0.78, 0.02), plastic(0xf7f1e4), desk, -1.2, 2.34, 0.2);
    mesh(G.rbox(0.95, 0.08, 0.62, 0.02), plastic(0x3d7ad6), desk, 0.3, 2.32, -0.25);
    mesh(G.cyl(0.12, 0.16, 1.15, 8), plastic(0x3f6f9a), desk, 2.0, 2.85, -0.2);
    mesh(G.cone(0.46, 0.46, 10), plastic(0xffe2a8), desk, 2.0, 3.5, -0.2);
    this.castleGate = this.gateDoor(0, -6.35, 0x2f4f78, 0xf0c43a);
  }

  private buildPlayroom() {
    this.rugPatch(0x6a3cbc, 0x3e246e, 7.2, 5.8, 0.15, 1.1);
    const pit = group(this.root, -5.7, 0, -1.85);
    mesh(G.cyl(2.05, 2.2, 0.95, 20), plastic(0x2f68c4), pit, 0, 0.48, 0);
    mesh(G.cyl(1.75, 1.75, 0.1, 18), plastic(0x1d4f9a), pit, 0, 0.9, 0);
    const balls = new THREE.InstancedMesh(G.sph(0.32, 12), plastic(0xffffff), 22);
    balls.userData.keep = true;
    balls.castShadow = true;
    const dummy = new THREE.Object3D();
    const cols = [0xd6453a, 0xf0c43a, 0x3f9a3a, 0x3d7ad6, 0xe23a8a];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const rad = 0.28 + (i % 3) * 0.34;
      dummy.position.set(Math.cos(a) * rad * 1.35, 1.05 + (i % 2) * 0.18, Math.sin(a) * rad * 1.35);
      dummy.updateMatrix();
      balls.setMatrixAt(i, dummy.matrix);
      balls.setColorAt(i, new THREE.Color(cols[i % cols.length]));
    }
    balls.instanceColor!.needsUpdate = true;
    pit.add(balls);
    for (let i = 0; i < 6; i++) this.block(this.root, [0xd6453a, 0x2f6fd0, 0xf0c43a, 0x3f9a3a, 0xe23a8a, 0xf4f0e6][i], 5.5, 0.62 + i * 1.15, 1.2, 1.15);
    this.block(this.root, 0x3d7ad6, 5.6, 0.55, 5.6, 1.05);
    this.block(this.root, 0xf0c43a, 6.3, 0.42, 5.95, 0.78);
    const slide = group(this.root, 2.75, 0, -3.7);
    slide.rotation.y = -0.12;
    mesh(G.rbox(2.3, 3.3, 1.7, 0.1), plastic(0xf0c43a), slide, 0, 1.7, -0.7);
    const ramp = mesh(G.rbox(1.9, 0.2, 3.5, 0.04), plastic(0xd6453a), slide, 0, 1.25, 1.15);
    ramp.rotation.x = -0.48;
    mesh(G.rbox(0.18, 1.15, 3.2, 0.03), plastic(0x3d7ad6), slide, -0.95, 1.7, 0.95);
    mesh(G.rbox(0.18, 1.15, 3.2, 0.03), plastic(0x3d7ad6), slide, 0.95, 1.7, 0.95);
    const plush = (x: number, z: number, col: number) => {
      mesh(G.sph(0.9), plastic(col), this.root, x, 0.9, z);
      mesh(G.sph(0.55), plastic(col), this.root, x, 1.85, z);
      mesh(G.sph(0.2), plastic(col), this.root, x - 0.38, 2.25, z);
      mesh(G.sph(0.2), plastic(col), this.root, x + 0.38, 2.25, z);
      mesh(G.sph(0.1), plastic(0x2a2118), this.root, x - 0.16, 1.95, z + 0.46);
      mesh(G.sph(0.1), plastic(0x2a2118), this.root, x + 0.16, 1.95, z + 0.46);
    };
    plush(-5.3, 4.6, 0xe23a8a);
    plush(-3.6, 6.8, 0xc4a46a);
    plush(3.8, 6.9, 0x7ec8ff);
    const chest = group(this.root, 0, 0, -7.45);
    mesh(G.rbox(5.2, 2.7, 2.5, 0.12), plastic(0xc46a32), chest, 0, 1.35, 0);
    mesh(G.rbox(5.4, 0.42, 2.65, 0.08), plastic(0x8a4520), chest, 0, 2.85, 0);
    mesh(G.sph(0.2), plastic(0xf0c43a), chest, 0, 1.55, 1.28);
    this.castleGate = this.gateDoor(0, -6.4, 0xf0c43a, 0xd6453a);
  }

  setCastleOpen(k: number) {
    this.castleOpen = k;
    if (!this.castleGate) return;
    this.castleGate.position.y = k * 1.7;
    this.castleGate.visible = k < 0.98;
  }

  update(dt: number) {
    this.trainT += dt * 0.35;
    if (this.train) {
      const cx = 5.85, cz = -0.4, rx = 1.55, rz = 3.7;
      const a = this.trainT;
      this.train.position.set(cx + Math.cos(a) * rx, 0.12, cz + Math.sin(a) * rz);
      this.train.rotation.y = Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz);
    }
    this.flagCloths.forEach((f, i) => { f.rotation.y = Math.sin(this.trainT * 3 + i) * 0.25; });
  }
}

function metalish() {
  return plastic(0xd8c48a, { metalness: 0.55, roughness: 0.28 });
}
