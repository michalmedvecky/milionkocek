import { it, expect } from "vitest";
import { create } from "../../core/rules";
import { hockey, step, type Ice } from ".";
it("scores only once after the whole puck has crossed", () => {
  const s = create(hockey, 1),
    d = s.data as Ice;
  Object.assign(d, { wait: 0, y: -4, vy: -5, x: 135 });
  step(s, d);
  expect(s.score).toBe(0);
  step(s, d);
  step(s, d);
  expect(s.score).toBe(1);
  d.wait = 0;
  d.y = 13;
  d.x = 99;
  d.vy = -12;
  d.vx = 0;
  step(s, d);
  expect(d.vy).toBeGreaterThan(0);
});
