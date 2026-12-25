import { it, expect } from "vitest";
import { create } from "../../core/rules";
import { generate, take, workshop } from ".";
it("clears each layer including automatic transfers", () => {
  for (const mode of [0, 1, 2] as const)
    for (let l = 1; l <= 25; l++) {
      let s = create(workshop, mode, l);
      const { path } = generate(l, mode);
      for (const k of path) s = take(s, k);
      expect(s.end).toBe("win");
    }
});
