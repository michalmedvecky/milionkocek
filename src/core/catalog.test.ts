import { it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { games } from "../games";
import { create } from "./rules";
it("registers 58 consecutive illustrated games with valid levels and localised instructions", () => {
  expect(games).toHaveLength(58);
  const covers = new Set<string>();
  for (const [i, g] of games.entries()) {
    const id = `G${String(i + 1).padStart(2, "0")}`;
    expect(g.id).toBe(id);
    const asset = `public/assets/${id}.webp`;
    expect(existsSync(asset)).toBe(true);
    covers.add(readFileSync(asset).subarray(20, 300).toString("base64"));
    for (const pair of [g.title, g.goal, g.hint, g.easy, g.hard, ...(g.variants ?? [])])
      expect(pair.every((s) => s.trim().length > 0)).toBe(true);
    for (let l = 1; l <= (g.levels ?? 1); l++)
      for (const mode of [0, 1, 2] as const) {
        const run = create(g, mode, l, g.min ?? 1, 41);
        expect(g.valid(run.data, run), `${id} ${l} ${mode}`).toBe(true);
      }
  }
  expect(covers.size).toBe(58);
});
