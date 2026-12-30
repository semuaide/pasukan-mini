import { describe, expect, it } from "vitest";
import { LEVELS, Sim } from "../src/game/sim";
import { runUntilEnd } from "../src/game/autopilot";

describe("lima level", () => {
  for (const level of LEVELS) {
    it(`autopilot dapat menang di ${level.name}`, () => {
      const sim = new Sim(level, 0.9, true);
      const result = runUntilEnd(sim, 300);
      expect(sim.castleOpen).toBe(true);
      expect(result.status).toBe("win");
    });
  }
});
