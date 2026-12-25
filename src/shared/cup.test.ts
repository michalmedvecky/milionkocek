import { it, expect } from "vitest";
import { tally, finishRound, cupSchema } from "./cup";
it("averages ties and persists each round once across a reload", () => {
  expect(tally([3, 3, 2, 1])).toEqual([6, 6, 3, 1]);
  expect(tally([3, 4, 2])).toEqual([3, 5, 1]);
  let c = cupSchema.parse({
    id: crypto.randomUUID(),
    team: false,
    players: 2,
    seed: 1,
    lineup: ["G07", "G08", "G09", "G18", "G19"],
    rounds: [],
  });
  for (let i = 0; i < 3; i++) c = finishRound(c, i, [4, 1]);
  c = cupSchema.parse(JSON.parse(JSON.stringify(c)));
  expect(c.rounds).toEqual([
    [3, 1],
    [1, 3],
    [3, 1],
  ]);
  expect(finishRound(c, 2, [9, 8])).toBe(c);
});
