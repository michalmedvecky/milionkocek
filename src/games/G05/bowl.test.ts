import { it, expect } from "vitest";
import { create } from "../../core/rules";
import { bowl, step, type Bowl } from ".";
it("merges three touching fruits only once", () => {
  const s = create(bowl, 1),
    d = s.data as Bowl;
  d.balls = [41, 60, 79].map((x) => ({ x, y: 280, vx: 0, vy: 0, kind: 1, rest: 0 }));
  step(s, d);
  expect(d.balls).toHaveLength(2);
  expect(s.score).toBe(2);
});
