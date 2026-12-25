import { it, expect } from "vitest";
import { create } from "../core/rules";
import { tower, stop, type Tower } from "../games/G10";
import { beat, jump, step, type Jump } from "../games/G17";
import { paint, stroke, type Paint } from "../games/G38";

it("allows a wider alignment margin only on the easy tower", () => {
  for (const mode of [0, 1, 2] as const) {
    const s = create(tower, mode),
      d = s.data as Tower;
    d.off = 5;
    stop(d, s);
    expect(d.tower[1].w).toBe(mode === 0 ? 100 : 95);
    expect(s.score).toBe(mode === 0 ? 2 : 1);
  }
});
it("queues a press just before landing but never starts a midair jump", () => {
  const s = create(beat, 1),
    d = s.data as Jump;
  d.air = 8;
  jump(d);
  expect(d.buffer).toBe(0);
  step(s, d);
  jump(d);
  for (let i = 0; i < 6; i++) step(s, d);
  expect(d.air).toBe(1);
  step(s, d);
  expect([d.air, d.buffer]).toEqual([32, 0]);
});
it("widens near misses only for colored balloons in easy mode", () => {
  for (const mode of [0, 1, 2] as const) {
    const s = create(paint, mode),
      d = s.data as Paint;
    d.balls = [0, 1].map((c) => ({ x: 50 + c * 100, y: 63, c, vx: 0, vy: 0 }));
    expect(stroke(s, d, [5, 40], [225, 40])).toBe(mode === 0 ? 1 : 0);
    expect(d.balls[0].c).toBe(0);
  }
});
