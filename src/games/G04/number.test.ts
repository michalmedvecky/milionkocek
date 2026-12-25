import { it, expect } from "vitest";
import { merge, numbers, slide } from ".";
import { create } from "../../core/rules";
it("combines only once and skips empty turns", () => {
  expect(merge([2, 2, 2, 2])).toEqual({ values: [4, 4, 0, 0], score: 8 });
  const s = create(numbers, 1);
  s.data = { cells: [2, ...Array(15).fill(0)], continued: false };
  expect(slide(s, 0)).toBe(s);
  expect(slide(s, 2).steps).toBe(1);
});
