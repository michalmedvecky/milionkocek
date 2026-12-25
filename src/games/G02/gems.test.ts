import { it, expect } from "vitest";
import levels from "./levels.json";
import { gems } from ".";
import { exchange, groups, type Gems } from "./rules";
import { create } from "../../core/rules";
it("replays 30 witnesses in all modes including last cascades", () => {
  for (const [i, l] of levels.entries())
    for (const mode of [0, 1, 2] as const) {
      let s = create(gems, mode, i + 1);
      expect(groups((s.data as Gems).cells)).toEqual([]);
      for (const [a, b] of l.path) {
        s = requireMove(exchange(s, a, b)).next;
        if (s.end) break;
      }
      expect(s.end).toBe("win");
    }
});
it("invalid swaps are free, a miss on last turn loses", () => {
  const s = create(gems, 1);
  expect(exchange(s, 0, 8)).toBeUndefined();
  expect(s.steps).toBe(0);
  (s.data as Gems).moves = 1;
  const [a, b] = levels[0].path[0];
  expect(exchange(s, a, b)?.next.end).toBe("loss");
});

function requireMove<T>(value: T | null | undefined) {
  if (value == null) throw Error("Invalid solution path");
  return value;
}
