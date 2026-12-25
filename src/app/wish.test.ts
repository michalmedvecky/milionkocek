import { expect, it } from "vitest";
import { findWish } from "./Wish";
import { games } from "../games";
it("matches Czech wishes and restricts results to allowed player counts and titles", () => {
  const { value, found } = findWish(games, "Přeji si závody pro dva");
  expect(value).toBe(2);
  expect(found[0].game.id).toBe("G25");
  expect(
    findWish(
      games.filter((g) => g.id !== "G25"),
      "zavody ve dvou",
    ).found.every((v) => v.game.id !== "G25"),
  ).toBe(true);
  expect(findWish(games, "pro osm").found.map((v) => v.game.id)).toEqual(["G54"]);
  expect(findWish(games, "2048").found[0].game.id).toBe("G04");
  expect(findWish(games, "play chess for two").found[0].game.id).toBe("G49");
});
