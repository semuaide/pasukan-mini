import type { Sim } from "./sim";

function clamp(v: number, a: number, b: number) { return v < a ? a : v > b ? b : v; }

const stuck = new WeakMap<Sim, { x: number; z: number; t: number; side: number }>();

export function drive(sim: Sim) {
  if (sim.status !== "run") { sim.input.x = 0; sim.input.z = 0; return; }
  const mem = stuck.get(sim) ?? { x: sim.hero.x, z: sim.hero.z, t: sim.time, side: 1 };
  if (Math.hypot(sim.hero.x - mem.x, sim.hero.z - mem.z) > 0.18) {
    mem.x = sim.hero.x; mem.z = sim.hero.z; mem.t = sim.time;
  }
  stuck.set(sim, mem);
  if (sim.canMerge()) sim.gabung();

  const enemies = sim.alive("enemy");
  if (sim.hero.jurus <= 0 && (enemies.some((e) => Math.hypot(e.x - sim.hero.x, e.z - sim.hero.z) < 3.2) || (sim.boss?.alive && Math.hypot(sim.boss.x - sim.hero.x, sim.boss.z - sim.hero.z) < 3.6))) {
    sim.doJurus();
  }

  for (const h of sim.hazards) {
    const d = Math.hypot(sim.hero.x - h.x, sim.hero.z - h.z);
    if (d < h.r + 0.95 && (h.hot || (h.t % h.period) > h.period * 0.7)) {
      const dx = sim.hero.x - h.x, dz = sim.hero.z - h.z;
      const n = Math.hypot(dx, dz) || 1;
      sim.input.x = dx / n; sim.input.z = dz / n;
      return;
    }
  }

  if (sim.boss?.alive && sim.boss.warn > 0) {
    const dx = sim.hero.x - sim.boss.wx, dz = sim.hero.z - sim.boss.wz;
    const d = Math.hypot(dx, dz) || 1;
    if (d < sim.boss.wr + 0.85) {
      sim.input.x = dx / d; sim.input.z = dz / d;
      return;
    }
  }

  let tx = sim.hero.x, tz = sim.hero.z;
  const box = sim.recruits.find((r) => !r.opened && Math.hypot(r.x - sim.hero.x, r.z - sim.hero.z) < 4.6);
  const zone = sim.zones.filter((z) => z.owner !== "ally").sort((a, b) => Math.hypot(a.x - sim.hero.x, a.z - sim.hero.z) - Math.hypot(b.x - sim.hero.x, b.z - sim.hero.z))[0];
  if (sim.boss?.alive) {
    const dx = sim.hero.x - sim.boss.x, dz = sim.hero.z - sim.boss.z;
    const d = Math.hypot(dx, dz) || 1;
    const want = 3.1;
    tx = sim.boss.x + (dx / d) * want;
    tz = sim.boss.z + (dz / d) * want;
  } else if (box && sim.alive("ally").length < 8) {
    tx = box.x; tz = box.z;
  } else if (zone) {
    tx = zone.x; tz = zone.z;
  } else if (sim.level.boss) {
    tx = sim.level.boss.x; tz = sim.level.boss.z + 1.5;
  }

  const capturing = !!zone && Math.hypot(sim.hero.x - zone.x, sim.hero.z - zone.z) < zone.r && zone.progress > 0.15;
  if (!capturing && !sim.boss?.alive && sim.hero.hp < sim.hero.max * 0.32 && enemies.length) {
    const e = enemies.slice().sort((a, b) => Math.hypot(a.x - sim.hero.x, a.z - sim.hero.z) - Math.hypot(b.x - sim.hero.x, b.z - sim.hero.z))[0];
    if (Math.hypot(e.x - sim.hero.x, e.z - sim.hero.z) < 2.6) {
      tx = clamp(sim.hero.x + (sim.hero.x - e.x), -7.5, 7.5);
      tz = clamp(sim.hero.z + (sim.hero.z - e.z), -5.5, 7.2);
    }
  }

  if (Math.abs(sim.hero.x) > 9.5 || sim.hero.z > 10 || sim.hero.z < -8) {
    tx = 0; tz = 2;
  }

  const dx = tx - sim.hero.x, dz = tz - sim.hero.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.25) { sim.input.x = 0; sim.input.z = 0; }
  else { sim.input.x = dx / d; sim.input.z = dz / d; }

  if (sim.time - mem.t > 0.7 && d > 0.4) {
    mem.side *= -1;
    mem.t = sim.time;
    const sx = -sim.input.z * mem.side;
    const sz = sim.input.x * mem.side;
    sim.input.x = sim.input.x * 0.25 + sx;
    sim.input.z = sim.input.z * 0.25 + sz;
  }
}

export function runUntilEnd(sim: Sim, maxSec = 240) {
  const dt = 1 / 30;
  let t = 0;
  while (sim.status === "run" && t < maxSec) {
    drive(sim);
    sim.step(dt);
    sim.events.length = 0;
    t += dt;
  }
  return { status: sim.status, time: t, zones: sim.captured, hp: sim.hero.hp, score: sim.score };
}
