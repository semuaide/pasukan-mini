import { describe, expect, it } from "vitest";
import { LEVELS, Sim } from "../src/game/sim";

describe("gabung", () => {
  it("needs three soldiers of the same type and rank", () => {
    const sim = new Sim(LEVELS[0], 1, false);
    expect(sim.canMerge()).toBe(true);
    expect(sim.mergeHave()).toBe(3);
    expect(sim.gabung()).toBe(true);
    for (let i = 0; i < 20; i++) sim.step(1 / 30);
    const allies = sim.alive("ally");
    const star = allies.find((u) => u.rank === 2);
    expect(star).toBeTruthy();
    expect(star!.max).toBeGreaterThan(48 * 3);
    expect(allies.length).toBe(4);
    expect(sim.canMerge()).toBe(true);
  });

  it("refuses a merge when no trio exists", () => {
    const sim = new Sim(LEVELS[0], 1, false);
    for (const u of sim.alive("ally")) {
      if (u.type === "rifle") u.hp = 0;
    }
    sim.alive("ally").find((u) => u.type === "shield")!.hp = 0;
    expect(sim.canMerge()).toBe(false);
    expect(sim.gabung()).toBe(false);
    expect(sim.mergeHave()).toBe(2);
  });
});
