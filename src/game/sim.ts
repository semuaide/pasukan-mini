import { clamp } from "./kit";
import levelsData from "../data/levels.json";

export type UnitType = "rifle" | "shield" | "tank" | "lobber" | "mortar" | "sniper" | "jumper";
export type BossKind = "robot" | "car" | "kettle" | "lamp" | "jack";
export type Team = "ally" | "enemy";
export type SimEvent =
  | { k: "shot"; x: number; y: number; z: number; tx: number; tz: number; team: Team }
  | { k: "hit"; x: number; z: number; dmg: number; team: Team }
  | { k: "ko"; x: number; z: number; team: Team }
  | { k: "capture"; x: number; z: number; id: number }
  | { k: "recruit"; x: number; z: number }
  | { k: "merge"; x: number; z: number; rank: number; label: string }
  | { k: "jurus"; x: number; z: number }
  | { k: "warn"; x: number; z: number; r: number }
  | { k: "stomp"; x: number; z: number }
  | { k: "castle" }
  | { k: "hint"; text: string }
  | { k: "end"; win: boolean };

export interface Unit {
  id: number;
  team: Team;
  type: UnitType;
  rank: number;
  x: number; z: number;
  vx: number; vz: number;
  hp: number; max: number;
  face: number;
  cd: number;
  flash: number;
  dead: number;
  home: number;
  slot: number;
  guardX: number; guardZ: number;
  shots: number;
  gather: number;
}

export interface Zone {
  id: number; name: string; x: number; z: number; r: number;
  owner: Team | "none";
  progress: number;
  spawnT: number;
}

export interface Recruit {
  kind: "box" | "rescue";
  x: number; z: number;
  opened: boolean;
  units: { type: UnitType; n: number }[];
}

export interface LevelDef {
  id: number;
  name: string;
  playable: boolean;
  spawn: number[];
  zones: { id: number; name: string; x: number; z: number; r: number }[];
  recruits: { kind: "box" | "rescue"; x: number; z: number; units: { type: UnitType; n: number }[] }[];
  boss: { name: string; x: number; z: number; hp: number; kind: BossKind } | null;
  rewards: { coins: number; books: number };
  layout: {
    room: string;
    gate: { x: number; z: number; r: number };
    obstacles: { x: number; z: number; r: number }[];
    hazards?: { x: number; z: number; r: number; period: number; ax?: number; az?: number }[];
  };
  rules: { startUnits?: { type: UnitType; n: number }[]; packs?: UnitType[][] };
}

export const LEVELS = (levelsData as { levels: LevelDef[] }).levels;

function bName(level: LevelDef) { return level.boss?.name ?? "bos"; }

const STATS: Record<UnitType, { hp: number; spd: number; range: number; dmg: number; cd: number; r: number }> = {
  rifle: { hp: 48, spd: 2.35, range: 4.1, dmg: 7, cd: 0.78, r: 0.38 },
  shield: { hp: 92, spd: 1.95, range: 1.45, dmg: 8, cd: 0.9, r: 0.42 },
  tank: { hp: 150, spd: 1.45, range: 3.3, dmg: 15, cd: 1.2, r: 0.7 },
  lobber: { hp: 40, spd: 1.7, range: 6.2, dmg: 9, cd: 1.35, r: 0.4 },
  mortar: { hp: 56, spd: 1.35, range: 6.8, dmg: 10, cd: 1.8, r: 0.44 },
  sniper: { hp: 36, spd: 1.55, range: 7.4, dmg: 8, cd: 1.55, r: 0.36 },
  jumper: { hp: 52, spd: 2.7, range: 1.7, dmg: 10, cd: 1.05, r: 0.4 },
};

function rankHp(rank: number) {
  if (rank >= 3) return 5.4;
  if (rank >= 2) return 3.55;
  return 1;
}

function rankDmg(rank: number) {
  if (rank >= 3) return 4.8;
  if (rank >= 2) return 3.35;
  return 1;
}

function counter(att: UnitType, def: UnitType) {
  if (att === "rifle" && def === "shield") return 0.42;
  if (att === "rifle" && def === "tank") return 1.35;
  if (att === "shield" && def === "rifle") return 1.3;
  if (att === "shield" && def === "tank") return 0.7;
  if (att === "tank" && def === "shield") return 1.5;
  if (att === "tank" && def === "rifle") return 0.75;
  return 1;
}

export class Sim {
  level: LevelDef;
  hero = { x: 0, z: 5.2, hp: 160, max: 160, face: Math.PI, cd: 0, flash: 0, jurus: 0, inv: 0, speed: 0 };
  units: Unit[] = [];
  zones: Zone[] = [];
  recruits: Recruit[] = [];
  boss: { x: number; z: number; hp: number; max: number; face: number; cd: number; phase: number; warn: number; wx: number; wz: number; wr: number; kind: string; alive: boolean; dead: number; flash: number } | null = null;
  hazards: { x: number; z: number; ox: number; oz: number; r: number; period: number; ax: number; az: number; t: number; hot: boolean }[] = [];
  input = { x: 0, z: 0 };
  events: SimEvent[] = [];
  mergeJob: { ids: number[]; x: number; z: number; type: UnitType; rank: number; t: number } | null = null;
  status: "run" | "win" | "lose" = "run";
  time = 0;
  nextId = 1;
  castleOpen = false;
  hintT = 0;
  hints = 0;
  challenge = 1;
  help = false;
  kills = 0;
  score = 0;
  counterT = 8;
  captured = 0;

  constructor(level: LevelDef, challenge = 1, help = false) {
    this.level = level;
    this.challenge = challenge;
    this.help = help;
    this.hero.x = level.spawn[0];
    this.hero.z = level.spawn[2];
    if (help) { this.hero.max = 200; this.hero.hp = 200; }
    this.zones = level.zones.map((z) => ({ ...z, owner: "enemy", progress: 0, spawnT: 6 }));
    this.recruits = level.recruits.map((r) => ({ ...r, opened: false, units: r.units.map((u) => ({ ...u })) }));
    this.hazards = (level.layout.hazards ?? []).map((h) => ({
      x: h.x, z: h.z, ox: h.x, oz: h.z, r: h.r, period: h.period, ax: h.ax ?? 0, az: h.az ?? 0, t: 0, hot: false,
    }));
    const start = level.rules.startUnits ?? [{ type: "rifle" as const, n: 3 }, { type: "shield" as const, n: 2 }];
    let slot = 0;
    for (const s of start) for (let i = 0; i < s.n; i++, slot++) {
      const a = (slot / 5) * Math.PI * 2 + Math.PI;
      this.spawn("ally", s.type, this.hero.x + Math.cos(a) * 2.25, this.hero.z + Math.sin(a) * 1.95, 0);
    }
    if (help) this.spawn("ally", "shield", this.hero.x, this.hero.z + 1.4, 0);
    level.zones.forEach((z, zi) => {
      const fallback: UnitType[] = zi === 0 ? ["rifle", "rifle", "shield", "rifle"] : zi === 3 ? ["rifle", "rifle", "shield", "tank"] : ["rifle", "rifle", "shield", "rifle", "shield"];
      const pack = level.rules.packs?.[zi] ?? fallback;
      pack.forEach((t, i) => {
        const a = (i / pack.length) * Math.PI * 2;
        this.spawn("enemy", t, z.x + Math.cos(a) * 1.55, z.z + Math.sin(a) * 1.55, z.id);
      });
    });
    this.events.push({ k: "hint", text: "Geser untuk memimpin Komandan Emas" });
  }

  spawn(team: Team, type: UnitType, x: number, z: number, home: number, rank = 1) {
    const st = STATS[type];
    const mul = rankHp(rank);
    const hpMul = team === "enemy" ? this.challenge * (this.help ? 0.85 : 1) : 1;
    const u: Unit = {
      id: this.nextId++, team, type, rank, x, z, vx: 0, vz: 0,
      hp: st.hp * mul * hpMul, max: st.hp * mul * hpMul, face: team === "ally" ? Math.PI : 0,
      cd: Math.random() * 0.4, flash: 0, dead: 0, home, slot: this.units.filter((q) => q.team === team && q.dead <= 0).length,
      guardX: x, guardZ: z, shots: 0, gather: 0,
    };
    this.units.push(u);
    return u;
  }

  alive(team?: Team) {
    return this.units.filter((u) => u.dead <= 0 && u.hp > 0 && (!team || u.team === team));
  }

  mergeGroups() {
    const groups = new Map<string, Unit[]>();
    for (const u of this.alive("ally")) {
      if (u.rank >= 3 || u.gather > 0) continue;
      const k = `${u.type}:${u.rank}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(u);
    }
    return groups;
  }

  canMerge() {
    if (this.units.some((u) => u.gather > 0 && u.dead <= 0)) return false;
    for (const list of this.mergeGroups().values()) if (list.length >= 3) return true;
    return false;
  }

  mergeHave() {
    let best = 0;
    for (const list of this.mergeGroups().values()) best = Math.max(best, list.length);
    return best;
  }

  gabung() {
    if (this.status !== "run" || !this.canMerge()) return false;
    for (const list of this.mergeGroups().values()) {
      if (list.length < 3) continue;
      const trio = list.slice(0, 3);
      const x = trio.reduce((a, u) => a + u.x, 0) / 3;
      const z = trio.reduce((a, u) => a + u.z, 0) / 3;
      for (const u of trio) {
        u.gather = 0.42;
        u.guardX = x;
        u.guardZ = z;
      }
      this.mergeJob = { ids: trio.map((u) => u.id), x, z, type: trio[0].type, rank: trio[0].rank + 1, t: 0.42 };
      return true;
    }
    return false;
  }

  private finishMerge() {
    const job = this.mergeJob;
    if (!job) return;
    this.mergeJob = null;
    for (const id of job.ids) {
      const u = this.units.find((q) => q.id === id);
      if (u) { u.hp = 0; u.dead = 0.01; u.gather = 0; }
    }
    this.spawn("ally", job.type, job.x, job.z, 0, job.rank);
    const label = job.rank >= 3 ? "Prajurit Bintang 3!" : "Prajurit Bintang 2!";
    this.events.push({ k: "merge", x: job.x, z: job.z, rank: job.rank, label });
    this.score += job.rank >= 3 ? 80 : 40;
  }

  doJurus() {
    if (this.status !== "run" || this.hero.jurus > 0) return false;
    this.hero.jurus = this.help ? 6.5 : 8.5;
    this.hero.inv = 0.8;
    this.events.push({ k: "jurus", x: this.hero.x, z: this.hero.z });
    const dmg = 28 * (this.help ? 1.15 : 1);
    for (const u of this.alive("enemy")) {
      if (Math.hypot(u.x - this.hero.x, u.z - this.hero.z) < 3.4) this.hurt(u, dmg, "ally");
    }
    if (this.boss?.alive && Math.hypot(this.boss.x - this.hero.x, this.boss.z - this.hero.z) < 4) this.hurtBoss(22);
    return true;
  }

  hurt(u: Unit, dmg: number, from: Team) {
    if (u.dead > 0) return;
    if (u.type === "shield") {
      // frontal block handled by caller via multiplier already; extra chip resist
      dmg *= 0.92;
    }
    u.hp -= dmg;
    u.flash = 1;
    this.events.push({ k: "hit", x: u.x, z: u.z, dmg: Math.round(dmg), team: u.team });
    if (u.hp <= 0) {
      u.hp = 0; u.dead = 0.001;
      if (u.team === "enemy") { this.kills++; this.score += 12 * u.rank; }
      this.events.push({ k: "ko", x: u.x, z: u.z, team: u.team });
    }
    void from;
  }

  hurtBoss(dmg: number) {
    if (!this.boss?.alive) return;
    this.boss.hp -= dmg;
    this.boss.flash = 1;
    this.events.push({ k: "hit", x: this.boss.x, z: this.boss.z, dmg: Math.round(dmg), team: "enemy" });
    if (this.boss.hp <= 0) {
      this.boss.hp = 0; this.boss.alive = false; this.boss.dead = 0.001;
      this.score += 400;
      this.status = "win";
      this.events.push({ k: "end", win: true });
    }
  }

  hurtHero(dmg: number) {
    if (this.hero.inv > 0 || this.status !== "run") return;
    this.hero.hp -= dmg * (this.help ? 0.75 : 1) * this.challenge;
    this.hero.flash = 1;
    this.hero.inv = 0.25;
    if (this.hero.hp <= 0) {
      this.hero.hp = 0;
      this.status = "lose";
      this.events.push({ k: "end", win: false });
    }
  }

  private blocked(x: number, z: number, r: number) {
    if (Math.abs(x) > 12.2 || z > 14.5 || z < -12.5) return true;
    const gate = this.level.layout.gate;
    if (!this.castleOpen && Math.hypot(x - gate.x, z - gate.z) < gate.r + r) return true;
    for (const o of this.level.layout.obstacles) {
      if (Math.hypot(x - o.x, z - o.z) < o.r + r) return true;
    }
    return false;
  }

  private move(e: { x: number; z: number }, dx: number, dz: number, r: number) {
    const nx = e.x + dx, nz = e.z + dz;
    if (!this.blocked(nx, e.z, r)) e.x = nx;
    if (!this.blocked(e.x, nz, r)) e.z = nz;
    e.x = clamp(e.x, -12, 12);
    e.z = clamp(e.z, -12.2, 14.2);
  }

  private nearest(x: number, z: number, team: Team, range: number) {
    let best: Unit | null = null, bd = range;
    for (const u of this.alive(team)) {
      const d = Math.hypot(u.x - x, u.z - z);
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  }

  step(dt: number) {
    if (this.status !== "run") {
      for (const u of this.units) if (u.dead > 0) u.dead += dt;
      if (this.boss && this.boss.dead > 0) this.boss.dead += dt;
      return;
    }
    this.time += dt;
    if (this.mergeJob) {
      this.mergeJob.t -= dt;
      for (const id of this.mergeJob.ids) {
        const u = this.units.find((q) => q.id === id);
        if (!u || u.dead > 0) continue;
        u.gather = Math.max(0, this.mergeJob.t);
        const dx = this.mergeJob.x - u.x, dz = this.mergeJob.z - u.z;
        u.x += dx * Math.min(1, dt * 8);
        u.z += dz * Math.min(1, dt * 8);
        u.vx = 2.4;
      }
      if (this.mergeJob.t <= 0) this.finishMerge();
    }
    this.hero.jurus = Math.max(0, this.hero.jurus - dt);
    this.hero.inv = Math.max(0, this.hero.inv - dt);
    this.hero.flash = Math.max(0, this.hero.flash - dt * 3);
    this.hero.cd = Math.max(0, this.hero.cd - dt);

    const ix = this.input.x, iz = this.input.z;
    const il = Math.hypot(ix, iz);
    const spd = 3.15;
    if (il > 0.08) {
      this.move(this.hero, (ix / Math.max(1, il)) * spd * dt, (iz / Math.max(1, il)) * spd * dt, 0.4);
      this.hero.face = Math.atan2(ix, iz);
      this.hero.speed = spd * Math.min(1, il);
    } else this.hero.speed = 0;

    if (this.hints === 0 && this.time > 4) { this.hints = 1; this.events.push({ k: "hint", text: "Berdiri di lingkaran bendera untuk merebut wilayah" }); }
    if (this.hints === 1 && this.time > 10) { this.hints = 2; this.events.push({ k: "hint", text: "Dekati kotak mainan untuk merekrut prajurit" }); }
    if (this.hints === 2 && this.canMerge()) { this.hints = 3; this.events.push({ k: "hint", text: "Tiga prajurit sama? Ketuk Gabung" }); }

    // hero auto shot
    const ht = this.nearest(this.hero.x, this.hero.z, "enemy", 4.6);
    if (ht && this.hero.cd <= 0) {
      this.hero.cd = 0.55;
      this.hero.face = Math.atan2(ht.x - this.hero.x, ht.z - this.hero.z);
      this.events.push({ k: "shot", x: this.hero.x, y: 1.1, z: this.hero.z, tx: ht.x, tz: ht.z, team: "ally" });
      this.hurt(ht, 11, "ally");
    } else if (this.boss?.alive && this.hero.cd <= 0 && Math.hypot(this.boss.x - this.hero.x, this.boss.z - this.hero.z) < 5) {
      this.hero.cd = 0.5;
      this.events.push({ k: "shot", x: this.hero.x, y: 1.1, z: this.hero.z, tx: this.boss.x, tz: this.boss.z, team: "ally" });
      this.hurtBoss(8);
    }

    // recruits
    for (const r of this.recruits) {
      if (r.opened) continue;
      if (Math.hypot(r.x - this.hero.x, r.z - this.hero.z) < 1.7) {
        r.opened = true;
        for (const pack of r.units) for (let i = 0; i < pack.n; i++) this.spawn("ally", pack.type, r.x + (i - 1) * 0.72, r.z + 0.7, 0);
        this.events.push({ k: "recruit", x: r.x, z: r.z });
        this.score += 25;
      }
    }

    // units
    const allies = this.alive("ally");
    allies.forEach((u, i) => { u.slot = i; });
    for (const u of this.units) {
      u.flash = Math.max(0, u.flash - dt * 3);
      if (u.dead > 0) { u.dead += dt; continue; }
      u.cd = Math.max(0, u.cd - dt);
      const st = STATS[u.type];
      const foeTeam: Team = u.team === "ally" ? "enemy" : "ally";
      let tx = u.x, tz = u.z;
      const foe = this.nearest(u.x, u.z, foeTeam, u.team === "ally" ? 6.5 : 3.4);
      const bossNear = u.team === "ally" && this.boss?.alive && Math.hypot(this.boss.x - u.x, this.boss.z - u.z) < 7;

      if (u.team === "ally") {
        const ang = (u.slot / Math.max(1, allies.length)) * Math.PI * 2 + Math.PI;
        const rad = u.type === "tank" ? 4.15 : 3.45 + (u.slot % 3) * 0.7;
        tx = this.hero.x + Math.cos(ang) * rad;
        tz = this.hero.z + Math.sin(ang) * rad * 0.85;
        if (foe && Math.hypot(foe.x - this.hero.x, foe.z - this.hero.z) < 6) {
          tx = foe.x; tz = foe.z;
        } else if (bossNear && this.boss) { tx = this.boss.x; tz = this.boss.z; }
      } else {
        const zone = this.zones.find((z) => z.id === u.home);
        const playerClose = Math.hypot(this.hero.x - u.guardX, this.hero.z - u.guardZ) < 3.8;
        if (foe && (playerClose || Math.hypot(foe.x - u.x, foe.z - u.z) < 3.2)) { tx = foe.x; tz = foe.z; }
        else if (playerClose) { tx = this.hero.x; tz = this.hero.z; }
        else if (zone) { tx = u.guardX; tz = u.guardZ; }
      }

      if (u.type === "jumper" && foe) {
        const jx = foe.x - u.x, jz = foe.z - u.z;
        const jd = Math.hypot(jx, jz);
        if (jd > 1.25 && jd < 4.3 && u.cd < 0.25) this.move(u, (jx / jd) * 1.15, (jz / jd) * 1.15, st.r);
      }

      if (u.gather > 0) continue;

      const dx = tx - u.x, dz = tz - u.z;
      const dist = Math.hypot(dx, dz);
      const hold = foe ? st.range * 0.82 : 0.35;
      let speed = 0;
      if (dist > hold) {
        const sp = st.spd * (u.rank >= 3 ? 0.96 : u.rank > 1 ? 1.02 : 1);
        this.move(u, (dx / dist) * sp * dt, (dz / dist) * sp * dt, st.r);
        u.face = Math.atan2(dx, dz);
        speed = sp;
      } else if (foe) u.face = Math.atan2(foe.x - u.x, foe.z - u.z);
      u.vx = speed;

      if (foe && Math.hypot(foe.x - u.x, foe.z - u.z) <= st.range && u.cd <= 0) {
        u.cd = st.cd * (u.rank >= 3 ? 0.62 : u.rank > 1 ? 0.72 : 1);
        u.shots++;
        let dmg = st.dmg * rankDmg(u.rank) * counter(u.type, foe.type);
        const burst = u.rank > 1 && u.shots % 3 === 0;
        if (foe.type === "shield") {
          const facing = Math.cos(foe.face - Math.atan2(u.x - foe.x, u.z - foe.z));
          if (facing > 0.15) dmg *= 0.45;
        }
        if (u.team === "enemy") dmg *= this.challenge * (this.help ? 0.8 : 1);
        this.events.push({ k: "shot", x: u.x, y: u.type === "tank" ? 0.8 : 0.9, z: u.z, tx: foe.x, tz: foe.z, team: u.team });
        this.hurt(foe, dmg, u.team);
        if (burst) {
          for (const o of this.alive(foe.team)) {
            if (o !== foe && Math.hypot(o.x - foe.x, o.z - foe.z) < 1.7) this.hurt(o, dmg * 0.55, u.team);
          }
        }
        if (u.type === "mortar") {
          for (const o of this.alive(foe.team)) {
            if (o !== foe && Math.hypot(o.x - foe.x, o.z - foe.z) < 1.2) this.hurt(o, dmg * 0.42, u.team);
          }
          if (foe.team === "ally" && Math.hypot(this.hero.x - foe.x, this.hero.z - foe.z) < 1.25) this.hurtHero(dmg * 0.35);
        }
      } else if (u.team === "ally" && this.boss?.alive && u.cd <= 0 && Math.hypot(this.boss.x - u.x, this.boss.z - u.z) <= st.range + 0.6) {
        u.cd = st.cd;
        this.events.push({ k: "shot", x: u.x, y: 0.9, z: u.z, tx: this.boss.x, tz: this.boss.z, team: "ally" });
        u.shots++;
        const burst = u.rank > 1 && u.shots % 3 === 0;
        this.hurtBoss(st.dmg * rankDmg(u.rank) * (u.type === "tank" ? 1.15 : 0.85) * (burst ? 1.35 : 1));
      } else if (u.team === "enemy" && !foe && Math.hypot(this.hero.x - u.x, this.hero.z - u.z) <= st.range && u.cd <= 0) {
        u.cd = st.cd;
        this.events.push({ k: "shot", x: u.x, y: 0.9, z: u.z, tx: this.hero.x, tz: this.hero.z, team: "enemy" });
        this.hurtHero(st.dmg * 0.7);
      }
    }

    // keep toys from stacking into one blob
    const live = this.units.filter((u) => u.dead <= 0);
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j];
        const dx = b.x - a.x, dz = b.z - a.z;
        const d = Math.hypot(dx, dz) || 0.001;
        const min = (a.type === "tank" || b.type === "tank" ? 2.25 : 1.88) * (a.rank > 1 || b.rank > 1 ? 1.25 : 1);
        if (d < min) {
          const push = (min - d) * 0.5;
          const px = (dx / d) * push, pz = (dz / d) * push;
          this.move(a, -px, -pz, 0.3);
          this.move(b, px, pz, 0.3);
        }
      }
    }
    for (const u of live) {
      const dx = u.x - this.hero.x, dz = u.z - this.hero.z;
      const d = Math.hypot(dx, dz) || 0.001;
      if (d < 1.52) {
        const push = (1.52 - d) * 0.55;
        this.move(u, (dx / d) * push, (dz / d) * push, 0.3);
      }
    }

    // zones
    for (const z of this.zones) {
      const allyIn = Math.hypot(this.hero.x - z.x, this.hero.z - z.z) < z.r + 0.3 || this.alive("ally").some((u) => Math.hypot(u.x - z.x, u.z - z.z) < z.r);
      const enemyIn = this.alive("enemy").some((u) => Math.hypot(u.x - z.x, u.z - z.z) < z.r + 0.2);
      if (z.owner !== "ally") {
        if (allyIn && !enemyIn) z.progress = Math.min(1, z.progress + dt * (this.help ? 0.34 : 0.24));
        else if (!allyIn) z.progress = Math.max(0, z.progress - dt * 0.15);
        if (z.progress >= 1) {
          z.owner = "ally"; z.progress = 1; z.spawnT = 4;
          this.captured++;
          this.score += 80;
          this.events.push({ k: "capture", x: z.x, z: z.z, id: z.id });
          const gift: UnitType = z.id % 3 === 0 ? "tank" : z.id % 2 === 0 ? "shield" : "rifle";
          this.spawn("ally", gift, z.x, z.z + 0.8, 0);
          this.counterT = 5;
        }
      } else {
        z.spawnT -= dt;
        if (z.spawnT <= 0) {
          z.spawnT = 11;
          const gift: UnitType = z.id % 3 === 0 ? "tank" : z.id % 2 === 0 ? "shield" : "rifle";
          this.spawn("ally", gift, z.x, z.z, 0);
          this.events.push({ k: "recruit", x: z.x, z: z.z });
        }
        if (enemyIn && !allyIn) {
          z.progress -= dt * 0.2;
          if (z.progress <= 0) { z.owner = "enemy"; z.progress = 0; this.captured = Math.max(0, this.captured - 1); }
        } else z.progress = 1;
      }
    }

    // counterattack
    this.counterT -= dt;
    if (this.counterT <= 0 && this.captured > 0 && this.captured < 4) {
      this.counterT = 14;
      const owned = this.zones.filter((z) => z.owner === "ally");
      const target = owned[Math.floor(this.time) % owned.length];
      if (target) {
        this.events.push({ k: "hint", text: "Musuh menyerang balik " + target.name + "!" });
        for (let i = 0; i < 3; i++) this.spawn("enemy", i === 2 ? "shield" : "rifle", target.x + 3.2, target.z - 2.2, target.id);
      }
    }

    if (!this.castleOpen && this.zones.every((z) => z.owner === "ally")) {
      this.castleOpen = true;
      this.events.push({ k: "castle" });
      this.events.push({ k: "hint", text: `Markas terbuka! Kalahkan ${bName(this.level)}` });
      const b = this.level.boss!;
      const hp = b.hp * this.challenge * (this.help ? 0.8 : 1);
      this.boss = { x: b.x, z: b.z, hp, max: hp, face: 0, cd: 1.2, phase: 0, warn: 0, wx: b.x, wz: b.z, wr: 2.4, kind: b.kind, alive: true, dead: 0, flash: 0 };
    }

    this.stepHazards(dt);
    if (this.boss?.alive) this.stepBoss(dt);
    if (this.boss && this.boss.dead > 0) this.boss.dead += dt;
  }

  private stepHazards(dt: number) {
    for (const h of this.hazards) {
      h.t += dt;
      h.x = h.ox + Math.sin(h.t * 1.25) * h.ax;
      h.z = h.oz + Math.cos(h.t * 1.05) * h.az;
      const hot = (h.t % h.period) < h.period * 0.38;
      if (hot && !h.hot) this.events.push({ k: "warn", x: h.x, z: h.z, r: h.r });
      h.hot = hot;
      if (!hot) continue;
      if (Math.hypot(this.hero.x - h.x, this.hero.z - h.z) < h.r) this.hurtHero(7 * dt * 3);
      for (const u of this.alive()) {
        if (Math.hypot(u.x - h.x, u.z - h.z) < h.r) this.hurt(u, 5 * dt * 3, "enemy");
      }
    }
  }

  private stepBoss(dt: number) {
    const b = this.boss!;
    b.flash = Math.max(0, b.flash - dt * 3);
    b.cd -= dt;
    const dx = this.hero.x - b.x, dz = this.hero.z - b.z;
    const dist = Math.hypot(dx, dz);
    if (b.warn > 0) {
      b.warn -= dt;
      if (b.warn <= 0) {
        this.events.push({ k: "stomp", x: b.wx, z: b.wz });
        const hitR = b.wr;
        if (Math.hypot(this.hero.x - b.wx, this.hero.z - b.wz) < hitR) this.hurtHero(b.kind === "charge" ? 28 : 22);
        for (const u of this.alive("ally")) {
          if (Math.hypot(u.x - b.wx, u.z - b.wz) < hitR) this.hurt(u, 26, "enemy");
        }
        b.cd = b.kind === "charge" ? 1.6 : 1.3;
      }
      return;
    }
    if (dist > 2.3) {
      const sp = 1.35;
      this.move(b, (dx / dist) * sp * dt, (dz / dist) * sp * dt, 0.9);
      b.face = Math.atan2(dx, dz);
    }
    // chip damage from nearby boss
    if (dist < 1.8 && b.cd <= 0) { this.hurtHero(8); b.cd = 0.8; }
    if (b.cd <= 0) {
      b.phase++;
      const style = this.level.boss?.kind ?? "robot";
      const slot = b.phase % 3;
      b.warn = style === "lamp" ? 1.35 : 1.15;
      if (style === "car") {
        b.kind = slot === 0 ? "charge" : slot === 1 ? "sweep" : "charge";
        b.wx = b.x + Math.sin(b.face) * (slot === 1 ? 0 : 3.4);
        b.wz = b.z + Math.cos(b.face) * (slot === 1 ? 0 : 3.4);
        b.wr = slot === 1 ? 2.6 : 1.5;
      } else if (style === "kettle") {
        b.kind = slot === 0 ? "sweep" : slot === 1 ? "stomp" : "sweep";
        b.wx = slot === 1 ? this.hero.x : b.x;
        b.wz = slot === 1 ? this.hero.z : b.z;
        b.wr = slot === 1 ? 2.1 : 3.6;
      } else if (style === "lamp") {
        b.kind = slot === 2 ? "stomp" : "sweep";
        const a = b.face + (slot === 0 ? -0.7 : 0.7);
        b.wx = b.x + Math.sin(a) * 2.8;
        b.wz = b.z + Math.cos(a) * 2.8;
        b.wr = slot === 2 ? 2.0 : 2.4;
      } else if (style === "jack") {
        b.kind = slot === 1 ? "charge" : "stomp";
        b.wx = this.hero.x;
        b.wz = this.hero.z;
        b.wr = slot === 1 ? 1.7 : 2.5;
      } else {
        b.kind = slot === 0 ? "charge" : slot === 1 ? "stomp" : "sweep";
        if (b.kind === "stomp") { b.wx = this.hero.x; b.wz = this.hero.z; b.wr = 2.3; }
        else if (b.kind === "charge") { b.wx = b.x + Math.sin(b.face) * 2.2; b.wz = b.z + Math.cos(b.face) * 2.2; b.wr = 1.8; }
        else { b.wx = b.x; b.wz = b.z; b.wr = 3.1; }
      }
      this.events.push({ k: "warn", x: b.wx, z: b.wz, r: b.wr });
      b.cd = style === "car" ? 2.0 : 2.4;
    }
  }

  hud() {
    return {
      hp: this.hero.hp, maxHp: this.hero.max,
      zones: this.captured, zoneMax: this.zones.length,
      jurus: this.hero.jurus, jurusMax: this.help ? 6.5 : 8.5,
      merge: this.canMerge(),
      mergeHave: this.mergeHave(),
      merging: !!this.mergeJob,
      allies: this.alive("ally").length,
      boss: this.boss?.alive ? this.boss.hp / this.boss.max : -1,
      bossName: this.level.boss?.name ?? "",
      time: this.time, score: this.score, kills: this.kills,
    };
  }
}
