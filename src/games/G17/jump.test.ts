import { it, expect } from "vitest";
import { create } from "../../core/rules";
import { beat, jump, step, type Jump } from ".";
it("replays 12 timed courses without sound", () => {
  for (let l = 1; l <= 12; l++)
    for (const m of [0, 1, 2] as const) {
      const s = create(beat, m, l),
        d = s.data as Jump;
      for (let i = 0; i < 2100 && !s.end; i++) {
        if (!(d.frame % [41, 36, 33][m])) jump(d);
        step(s, d);
      }
      expect(s.end).toBe("win");
      expect(d.attempts).toBe(0);
    }
});
