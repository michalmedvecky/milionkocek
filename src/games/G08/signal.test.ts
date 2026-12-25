import { it, expect } from "vitest";
import { create } from "../../core/rules";
import { signal, step, tap, type Reaction } from ".";
it("splits a 20 ms tie and rejects early presses", () => {
  const s = create(signal, 1, 1, 3),
    d = s.data as Reaction;
  tap(d, 0);
  d.ms = d.delay;
  tap(d, 1);
  d.ms += 20;
  tap(d, 2);
  tap(d, 0);
  step(s, d);
  expect(d.points).toEqual([0, 1, 1]);
});
it("avoids a false solo record", () => {
  const s = create(signal, 1),
    d = s.data as Reaction;
  for (let n = 0; n < 5; n++) {
    tap(d, 0);
    for (let i = 0; i < 81; i++) step(s, d);
  }
  expect(s.end).toBe("loss");
  expect(s.score).toBe(0);
});
