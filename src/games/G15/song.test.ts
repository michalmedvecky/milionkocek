import { it, expect } from "vitest";
import { create } from "../../core/rules";
import { rhythm, press, step, type Song } from ".";
it("scores exact chord edges and finishes six songs", () => {
  for (let level = 1; level <= 6; level++) {
    const s = create(rhythm, 2, level),
      d = s.data as Song;
    d.ms = 1730;
    press(d, s, d.notes[0].lane, true);
    d.ms = 1950;
    press(d, s, d.notes[1].lane, true);
    expect(s.score).toBe(150);
    while (!s.end) step(s, d);
    expect(d.ms).toBeGreaterThan(45000);
    expect(d.ms).toBeLessThan(90000);
  }
});
