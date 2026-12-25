import { it, expect } from "vitest";
import { create } from "../core/rules";
import { generate, leave } from "./escape";
import { traffic } from "../games/G11";
import { ribbons } from "../games/G14";
it("replays 70 reverse construction witnesses at every difficulty", () => {
  for (const g of [traffic, ribbons])
    for (const mode of [0, 1, 2] as const)
      for (let level = 1; level <= Number(g.levels); level++) {
        const map = generate(g.id, level, mode);
        let s = create(g, mode, level);
        expect(map.pieces.length).toBeGreaterThan(2);
        for (let k = map.pieces.length - 1; k >= 0; k--) s = leave(s, map, k);
        expect(s.end).toBe("win");
        expect(s.score).toBe(map.pieces.length * 10);
      }
});
