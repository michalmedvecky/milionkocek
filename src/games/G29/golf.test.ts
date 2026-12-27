import { expect, it } from "vitest";
import { create } from "../../core/rules";
import { type Golf, step, strike, golf, preview, course } from "./index";
it("keeps the preview identical to live play through a side rebound without spending a shot", () => {
  for (let i = 0; i < 18; i++) {
    const run = create(golf, 1, 1, 2),
      d = run.data as Golf;
    d.hole = i;
    const b = d.balls[0];
    const h = course(i),
      sign = h.wall === 0 ? -1 : 1,
      edge = h.wall + (sign === 1 ? -7 : h.width + 7);
    b.x = edge - sign * 13;
    b.y = h.wallY + 5;
    const path = preview(b, i, sign * 62, 0);
    expect(b.shots).toBe(0);
    expect(path.some(([x]) => x === edge)).toBe(true);
    expect((path[path.length - 1][0] - edge) * sign).toBeLessThan(0);
    strike(d, sign * 62, 0);
    for (const point of path.slice(1)) {
      step(run, d);
      expect([b.x, b.y]).toEqual(point);
      expect(b.y).toBe(h.wallY + 5);
    }
    expect(b.shots).toBe(1);
  }
});
it("adds a water penalty once and passes to the next player", () => {
  const run = create(golf, 1, 1, 2),
    d = run.data as Golf,
    b = d.balls[0];
  b.x = course(0).water;
  b.y = 241;
  strike(d, 0, -80);
  step(run, d);
  step(run, d);
  expect([b.x, b.y, b.shots, d.turn, d.waterPenalty]).toEqual([30, 241, 2, 1, true]);
  strike(d, 0, -50);
  expect(d.waterPenalty).toBe(false);
});
