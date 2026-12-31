import * as THREE from "three";
import { ActorView, makeBoss, makeFlag, makeHero, makeSoldier, makeTank, type SoldierKind } from "../game/chars";
import { glowMat } from "../game/kit";
import type { Sim, SimEvent, Unit } from "../game/sim";
import type { Engine } from "./engine";
import { sound } from "../core/audio";

interface Bound { view: ActorView; id: number }

export class View {
  hero: ActorView;
  units = new Map<number, Bound>();
  boss: ActorView | null = null;
  flags = new Map<number, { root: THREE.Group; cloth: THREE.Mesh; ring: THREE.Mesh; fill: THREE.Mesh }>();
  marks: THREE.Group[] = [];
  warn: THREE.Mesh | null = null;
  hazardMarks: THREE.Mesh[] = [];
  nums: { x: number; y: number; z: number; v: number | string; t: number; color: string }[] = [];

  constructor(public eng: Engine, public sim: Sim) {
    eng.world.loadRoom(sim.level.layout.room);
    this.hero = makeHero();
    eng.world.scene.add(this.hero.root);
    for (const z of sim.zones) {
      const flag = makeFlag(0xf3efe4);
      flag.root.position.set(z.x, 0, z.z);
      eng.world.scene.add(flag.root);
      const ring = new THREE.Mesh(new THREE.RingGeometry(z.r * 0.96, z.r, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.34, depthWrite: false }));
      ring.position.set(z.x, 0.045, z.z);
      eng.world.scene.add(ring);
      const fill = new THREE.Mesh(new THREE.CircleGeometry(z.r * 0.9, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7ec8ff, transparent: true, opacity: 0.06, depthWrite: false }));
      fill.position.set(z.x, 0.04, z.z);
      eng.world.scene.add(fill);
      this.flags.set(z.id, { root: flag.root, cloth: flag.cloth, ring, fill });
    }
    for (const r of sim.recruits) {
      const g = new THREE.Group();
      g.position.set(r.x, 0, r.z);
      const col = r.kind === "box" ? 0x3d7ad6 : 0x3f9a3a;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.7), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.3, clearcoat: 0.8 }));
      box.position.y = 0.3; box.castShadow = true;
      g.add(box);
      eng.world.scene.add(g);
      this.marks.push(g);
    }
    for (const h of sim.hazards) {
      const mark = new THREE.Mesh(
        new THREE.CircleGeometry(h.r, 28).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: sim.level.layout.room === "playroom" ? 0xf0c43a : 0xff8a4a, transparent: true, opacity: 0.28, depthWrite: false }),
      );
      mark.position.set(h.x, 0.06, h.z);
      eng.world.scene.add(mark);
      this.hazardMarks.push(mark);
    }
    this.sync(0);
  }

  private viewFor(u: Unit) {
    let b = this.units.get(u.id);
    if (!b) {
      const view = u.type === "tank" ? makeTank(u.team, u.rank) : makeSoldier(u.type as SoldierKind, u.team, u.rank);
      this.eng.world.scene.add(view.root);
      b = { view, id: u.id };
      this.units.set(u.id, b);
    }
    return b.view;
  }

  handle(events: SimEvent[]) {
    for (const e of events) {
      if (e.k === "shot") {
        this.eng.fx.flash(e.x, e.y, e.z, e.team === "ally" ? 0xffe08a : 0xffb070, 0.55);
        this.eng.parts.burst(e.tx, 0.7, e.tz, 0xffd27a, 6, 2.2, 0.25);
        sound.play("shot");
      } else if (e.k === "hit") {
        const crowded = this.nums.some((n) => n.t < 0.18 && Math.hypot(n.x - e.x, n.z - e.z) < 1.1);
        if (this.nums.length < 8 && !crowded) this.nums.push({ x: e.x, y: 1.55, z: e.z, v: e.dmg, t: 0, color: e.team === "ally" ? "#ffe08a" : "#ffb0a0" });
        sound.play("hit");
      } else if (e.k === "ko") {
        this.eng.parts.burst(e.x, 0.6, e.z, e.team === "ally" ? 0x7dce6a : 0xe0b56a, 16, 3.2, 0.5);
        sound.play("ko");
      } else if (e.k === "capture") {
        this.eng.fx.ring(e.x, e.z, 0xf0c14a, 0.4, 1.25, 0.38);
        this.eng.parts.burst(e.x, 0.8, e.z, 0xf0c14a, 28, 4, 0.7);
        sound.play("capture");
      } else if (e.k === "recruit") {
        this.eng.fx.ring(e.x, e.z, 0x7dce6a, 0.4, 1.8, 0.45);
        this.eng.parts.burst(e.x, 0.6, e.z, 0x8be07a, 18, 3, 0.5);
        sound.play("recruit");
      } else if (e.k === "merge") {
        this.eng.fx.sphere(e.x, 0.9, e.z, 0xf0c14a, 2.2, 0.5);
        this.eng.fx.ring(e.x, e.z, 0xffe08a, 0.5, 2.4, 0.45);
        this.eng.parts.burst(e.x, 1.0, e.z, 0xffe08a, 42, 5.2, 0.75);
        this.eng.shake = 0.22;
        this.nums.push({ x: e.x, y: 2.15, z: e.z, v: e.label, t: 0, color: "#ffe08a" });
        sound.play("merge");
      } else if (e.k === "jurus") {
        this.eng.fx.ring(e.x, e.z, 0xf0c14a, 0.8, 3.6, 0.5);
        this.eng.fx.sphere(e.x, 1, e.z, 0xffe08a, 2.4, 0.4);
        this.eng.parts.burst(e.x, 1, e.z, 0xffd24a, 40, 6, 0.6);
        this.eng.shake = 0.25;
        sound.play("jurus");
      } else if (e.k === "warn") {
        if (this.warn) this.eng.world.scene.remove(this.warn);
        this.warn = new THREE.Mesh(new THREE.RingGeometry(e.r * 0.82, e.r, 40).rotateX(-Math.PI / 2), glowMat(0xff4a3a, 0.9));
        this.warn.position.set(e.x, 0.07, e.z);
        this.eng.world.scene.add(this.warn);
        sound.play("warn");
      } else if (e.k === "stomp") {
        this.eng.fx.ring(e.x, e.z, 0xff6a3a, 0.6, 2.8, 0.4);
        this.eng.parts.burst(e.x, 0.4, e.z, 0xff8a4a, 24, 4, 0.45);
        this.eng.shake = 0.4;
        sound.play("stomp");
        if (this.warn) { this.eng.world.scene.remove(this.warn); this.warn = null; }
      } else if (e.k === "castle") {
        sound.play("open");
      }
    }
  }

  sync(dt: number) {
    const s = this.sim;
    this.hero.root.position.set(s.hero.x, 0, s.hero.z);
    this.hero.root.rotation.y = s.hero.face;
    this.hero.setHp(s.hero.hp / s.hero.max);
    this.hero.flash(s.hero.flash);
    this.hero.update(dt, s.hero.speed, s.hero.cd > 0.35, s.status === "lose" ? 1 : 0);

    const seen = new Set<number>();
    for (const u of s.units) {
      seen.add(u.id);
      const v = this.viewFor(u);
      v.root.position.set(u.x, 0, u.z);
      v.root.rotation.y = u.face;
      v.setHp(u.hp / u.max);
      v.flash(u.flash);
      v.update(dt, u.vx, u.cd > 0.4, u.dead);
      v.root.visible = u.dead < 0.9;
    }
    for (const [id, b] of this.units) {
      if (!seen.has(id)) { this.eng.world.scene.remove(b.view.root); this.units.delete(id); }
    }

    if (s.boss && !this.boss) {
      this.boss = makeBoss(this.sim.level.boss?.kind ?? "robot");
      this.eng.world.scene.add(this.boss.root);
    }
    if (s.boss && this.boss) {
      this.boss.root.position.set(s.boss.x, 0, s.boss.z);
      this.boss.root.rotation.y = s.boss.face;
      this.boss.setHp(s.boss.hp / s.boss.max);
      this.boss.update(dt, s.boss.warn > 0 ? 0 : 1.2, s.boss.warn > 0, s.boss.dead);
    }

    s.zones.forEach((z) => {
      const f = this.flags.get(z.id)!;
      const col = z.owner === "ally" ? 0x7dce6a : z.owner === "enemy" ? 0xe8d7b0 : 0xffffff;
      (f.cloth.material as THREE.MeshPhysicalMaterial).color.set(col);
      (f.ring.material as THREE.MeshBasicMaterial).color.set(z.owner === "ally" ? 0x8be07a : 0x8fd0ff);
      (f.ring.material as THREE.MeshBasicMaterial).opacity = 0.32;
      (f.fill.material as THREE.MeshBasicMaterial).opacity = 0.04 + z.progress * 0.06;
      f.cloth.rotation.y = Math.sin(s.time * 3 + z.id) * 0.2;
    });
    s.recruits.forEach((r, i) => { this.marks[i].visible = !r.opened; });
    s.hazards.forEach((h, i) => {
      const m = this.hazardMarks[i];
      if (!m) return;
      m.position.set(h.x, 0.06, h.z);
      (m.material as THREE.MeshBasicMaterial).opacity = h.hot ? 0.55 : 0.18;
      (m.material as THREE.MeshBasicMaterial).color.set(h.hot ? 0xff4a3a : 0xffc48a);
    });
    this.eng.world.setCastleOpen(s.castleOpen ? Math.min(1, this.eng.world.castleOpen + Math.max(dt, 0.016) * 1.4) : 0);

    for (const n of this.nums) n.t += dt;
    this.nums = this.nums.filter((n) => n.t < 0.7);

    this.eng.placeCam(dt || 0.016, s.hero.x, s.hero.z);
  }

  dispose() {
    this.eng.world.scene.remove(this.hero.root);
    for (const b of this.units.values()) this.eng.world.scene.remove(b.view.root);
    if (this.boss) this.eng.world.scene.remove(this.boss.root);
    for (const f of this.flags.values()) {
      this.eng.world.scene.remove(f.root, f.ring, f.fill);
    }
    for (const m of this.marks) this.eng.world.scene.remove(m);
    if (this.warn) this.eng.world.scene.remove(this.warn);
    for (const m of this.hazardMarks) this.eng.world.scene.remove(m);
  }
}
