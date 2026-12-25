import { it, expect } from "vitest";
import { create } from "../../core/rules";
import { memory, flip, type Cards } from ".";
it("protects against double clicking and completes all pairs", () => {
  let s = create(memory, 0),
    d = s.data as Cards;
  s = flip(s, 0);
  expect(flip(s, 0)).toBe(s);
  for (const v of new Set(d.deck)) s = flip(flip(s, d.deck.indexOf(v)), d.deck.lastIndexOf(v));
  expect(s.end).toBe("win");
  expect(s.steps).toBe(6);
});
