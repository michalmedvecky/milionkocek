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

it("finishes repeated rallies at each reaction speed without a time-limit victory", () => {
  for (const mode of [0, 1, 2] as const)
    for (let rate = 5; rate <= 15; rate += 2)
      for (const offset of [-16, -8, 0, 8, 16]) {
        const s = create(hockey, mode),
          d = s.data as Ice;
        for (let f = 0; !s.end && f < 36000; f++) {
          if (f % rate === 0) {
            d.p[0].tx = d.y > 235 ? d.x + offset : 150;
            d.p[0].ty = d.y > 235 ? d.y + 12 : 415;
          }
          step(s, d);
        }
        expect(Math.max(...d.score), `mode ${mode}, rate ${rate}, offset ${offset}`).toBe(5);
        expect(s.end).toBeDefined();
      }
});
