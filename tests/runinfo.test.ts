import { it } from "vitest";
import { LEVELS, Sim } from "../src/game/sim";
import { runUntilEnd } from "../src/game/autopilot";

it("prints autopilot details", () => {
  for (const help of [false, true]) {
    for (const ch of [0.9, 1, 1.1]) {
      const sim = new Sim(LEVELS[0], ch, help);
      const r = runUntilEnd(sim, 300);
      console.log(JSON.stringify({ help, ch, ...r, castle: sim.castleOpen, bossHp: sim.boss?.hp ?? null, allies: sim.alive("ally").length, enemies: sim.alive("enemy").length }));
    }
  }
});
