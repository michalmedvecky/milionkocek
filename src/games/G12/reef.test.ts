import { it, expect } from "vitest";
import { create } from "../../core/rules";
import { bay } from ".";
import { fire, neighbors, type Bay } from "./rules";
it("connects even and odd rows", () => {
  expect(neighbors(9, false).sort()).toEqual([1, 2, 8, 10, 17, 18].sort());
});
it("can clear each of 25 reefs with no unreachable starts", () => {
  for (const mode of [0, 1, 2] as const)
    for (let l = 1; l <= 25; l++) {
      let s = create(bay, mode, l, 1, 51);
      for (let shot = 0; shot < 30 && !s.end; shot++) {
        const d = s.data as Bay;
        const bottom = d.grid
          .slice()
          .reverse()
          .find((x) => x > 0);
        if (d.next !== bottom && d.reserve === bottom) [d.next, d.reserve] = [d.reserve, d.next];
        const options = Array.from({ length: 25 }, (_, i) => fire(s, (i - 12) * 0.08));
        s = options.reduce((a, b) => (a.score > b.score ? a : b));
      }
      expect(s.end, `reef ${l}`).toBe("win");
    }
});
