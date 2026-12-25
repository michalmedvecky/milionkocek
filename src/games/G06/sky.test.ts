import { it, expect } from "vitest";
import { paths, complete, near } from ".";
it("all maps have adjacent disjoint paths that fill the sky", () => {
  for (let m = 0; m < 3; m++)
    for (let i = 1; i <= 40; i++) {
      const { n, solution } = paths(i, m);
      expect(solution.every((p) => p.every((v, k) => !k || near(v, p[k - 1], n)))).toBe(true);
      expect(complete({ active: 0, trails: solution }, solution, n)).toBe(true);
      const trails = structuredClone(solution);
      trails[0].splice(1, 1);
      expect(complete({ active: 0, trails }, solution, n)).toBe(false);
    }
});
