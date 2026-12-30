import * as THREE from "three";
import { glowMat, haloTex } from "./kit";

export class Particles {
  n = 700;
  pos: Float32Array; col: Float32Array; vel: Float32Array; life: Float32Array; max: Float32Array; base: Float32Array;
  pts: THREE.Points;
  i = 0;
  constructor(parent: THREE.Object3D) {
    this.pos = new Float32Array(this.n * 3); this.col = new Float32Array(this.n * 3); this.base = new Float32Array(this.n * 3);
    this.vel = new Float32Array(this.n * 3); this.life = new Float32Array(this.n); this.max = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) this.pos[i * 3 + 1] = -100;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("color", new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.28, map: haloTex(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    this.pts.frustumCulled = false;
    this.pts.renderOrder = 6;
    parent.add(this.pts);
  }
  burst(x: number, y: number, z: number, color: number, count: number, speed = 4, life = 0.45) {
    const c = new THREE.Color(color);
    for (let k = 0; k < count; k++) {
      const i = this.i; this.i = (this.i + 1) % this.n;
      const a = Math.random() * Math.PI * 2, e = Math.random() * 1.1 - 0.15, s = speed * (0.3 + Math.random() * 0.8);
      this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
      this.vel[i * 3] = Math.cos(a) * Math.cos(e) * s;
      this.vel[i * 3 + 1] = Math.sin(e) * s + 1.2;
      this.vel[i * 3 + 2] = Math.sin(a) * Math.cos(e) * s;
      const w = Math.random() < 0.22;
      this.base[i * 3] = w ? 1 : c.r; this.base[i * 3 + 1] = w ? 1 : c.g; this.base[i * 3 + 2] = w ? 1 : c.b;
      this.life[i] = this.max[i] = life * (0.5 + Math.random() * 0.7);
    }
  }
  update(dt: number) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const j = i * 3;
      if (this.life[i] <= 0) { this.pos[j + 1] = -100; continue; }
      this.vel[j + 1] -= 8 * dt;
      this.pos[j] += this.vel[j] * dt;
      this.pos[j + 1] = Math.max(0.04, this.pos[j + 1] + this.vel[j + 1] * dt);
      this.pos[j + 2] += this.vel[j + 2] * dt;
      const f = this.life[i] / this.max[i];
      this.col[j] = this.base[j] * f; this.col[j + 1] = this.base[j + 1] * f; this.col[j + 2] = this.base[j + 2] * f;
    }
    this.pts.geometry.attributes.position.needsUpdate = true;
    this.pts.geometry.attributes.color.needsUpdate = true;
  }
}

interface Timed { o: THREE.Object3D; t: number; d: number; fn: (k: number) => void }

export class Fx {
  list: Timed[] = [];
  constructor(public parent: THREE.Object3D) {}
  add(o: THREE.Object3D, d: number, fn: (k: number) => void) {
    this.parent.add(o); fn(0); this.list.push({ o, t: 0, d, fn });
  }
  ring(x: number, z: number, color: number, r0: number, r1: number, d = 0.4) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), glowMat(color, 1));
    m.position.set(x, 0.06, z); m.renderOrder = 5;
    this.add(m, d, (k) => {
      const s = r0 + (r1 - r0) * (1 - (1 - k) * (1 - k));
      m.scale.set(s, 1, s);
      (m.material as THREE.MeshBasicMaterial).opacity = 1 - k;
    });
  }
  flash(x: number, y: number, z: number, color: number, size = 0.7) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex(), color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    s.position.set(x, y, z); s.scale.setScalar(size);
    this.add(s, 0.12, (k) => { s.scale.setScalar(size * (1 + k)); (s.material as THREE.SpriteMaterial).opacity = 1 - k; });
  }
  sphere(x: number, y: number, z: number, color: number, r1: number, d = 0.35) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), glowMat(color, 0.35));
    m.position.set(x, y, z);
    this.add(m, d, (k) => { m.scale.setScalar(0.2 + r1 * k); (m.material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - k); });
  }
  update(dt: number) {
    this.list = this.list.filter((f) => {
      f.t += dt;
      const k = Math.min(1, f.t / f.d);
      f.fn(k);
      if (k >= 1) { this.parent.remove(f.o); return false; }
      return true;
    });
  }
}
