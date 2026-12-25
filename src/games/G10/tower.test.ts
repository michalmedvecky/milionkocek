import { it, expect } from "vitest";
import { create } from "../../core/rules";
import { tower, step, stop, type Tower } from ".";
it("preserves size within 3%, clips the next floor and stops on a miss", () => {
  const s = create(tower, 1),
    d = s.data as Tower;
  for (let i = 0; i < 60; i++) step(s, d);
  stop(d, s);
  expect(s.score).toBe(2);
  expect(d.tower[1].w).toBe(100);
  d.off = 50;
  stop(d, s);
  expect(d.tower[2].h).toBe(50);
  stop(d, s);
  expect(s.end).toBe("done");
});
