import { it, expect } from "vitest";
import { garden } from ".";
import { create } from "../../core/rules";
import { move, rotate, type Garden } from "./rules";
it("scores intersecting rows once and gives 40 bonus", () => {
  const s = create(garden, 1);
  const d = s.data as Garden;
  d.cells = d.cells.map((_, i) => (i && (i < 9 || i % 9 === 0) ? 1 : 0));
  d.pieces[0] = { shape: "1", color: 1 };
  expect(move(s, 0, 1)).toBeUndefined();
  const result = move(s, 0, 0);
  if (!result) throw Error("Expected a valid garden move");
  expect(result.next.score).toBe(41);
  expect(result.cleared.size).toBe(17);
  expect(rotate("11/10")).toBe("11/01");
});
it("ends only when no remaining shape fits", () => {
  const s = create(garden, 1),
    d = s.data as Garden;
  d.cells = d.cells.map((_, i) => i % 2);
  d.pieces = [{ shape: "1", color: 2 }, { shape: "11", color: 1 }, null];
  expect(move(s, 0, 0)?.next.end).toBe("done");
});
