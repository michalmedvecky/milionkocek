import { it, expect } from "vitest";
import { map, pour, sorted } from ".";
it("replays 40 distinct maps at every difficulty", () => {
  for (let m = 0; m < 3; m++) {
    const seen = new Set();
    for (let n = 1; n <= 40; n++) {
      const { tubes, path } = map(n, m);
      seen.add(JSON.stringify(tubes));
      expect(sorted(tubes)).toBe(false);
      for (const [a, b] of path) expect(pour(tubes, a, b)).toBe(true);
      expect(sorted(tubes)).toBe(true);
    }
    expect(seen.size).toBe(40);
  }
});
it("respects capacity", () => {
  const t = [
    [1, 1, 1],
    [1, 1, 1],
  ];
  pour(t, 0, 1);
  expect(t[0]).toHaveLength(2);
  expect(pour(t, 0, 1)).toBe(false);
});
