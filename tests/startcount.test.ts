import { it, expect } from "vitest";
import { LEVELS, Sim } from "../src/game/sim";
it("starts with a squad", () => {
  const s = new Sim(LEVELS[0], 1, false);
  console.log("allies", s.alive("ally").length, "enemies", s.alive("enemy").length, "units", s.units.length);
  s.step(0.2);
  console.log("after", s.alive("ally").map(u => ({t:u.type, hp:u.hp, x:u.x.toFixed(1), z:u.z.toFixed(1)})));
  expect(s.alive("ally").length).toBeGreaterThan(3);
});
