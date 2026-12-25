import { writeFileSync } from "node:fs";
import { it } from "vitest";
import { solve } from "./levels";
it("writes reproducible levels", () => {
  const data = Array.from({ length: 30 }, (_, i) => {
    const start = 1777 + 379 * i;
    for (let seed = start; seed < start + 500; seed++) {
      const path = solve(i + 1, 2, seed);
      if (path) return { seed, path };
    }
    throw Error(`unreachable ${i}`);
  });
  writeFileSync("src/games/G02/levels.json", JSON.stringify(data));
}, 60000);
