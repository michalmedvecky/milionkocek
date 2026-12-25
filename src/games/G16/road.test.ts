import { it, expect } from "vitest";
import { create } from "../../core/rules";
import { forest, step, type Road } from ".";
it("offers a neighboring safe lane with time to react", () => {
  const s = create(forest, 2),
    d = s.data as Road;
  for (let i = 0; i < 100; i++) {
    const r = d.rows[0];
    expect(Math.abs(r.safe - d.lane)).toBeLessThanOrEqual(1);
    d.lane = r.safe;
    while (d.rows[0] === r) step(s, d);
  }
  expect(s.end).toBeUndefined();
  expect(d.letters).toBe(100);
});
