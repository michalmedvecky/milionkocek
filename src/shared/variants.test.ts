import { it, expect } from "vitest";
import { create } from "../core/rules";
import { wishes } from "../games/G31";
import { exchange, legal, type Gems } from "../games/G02/rules";
import { map, pour, sorted } from "../games/G03";
import { attic, setup, collect } from "../games/G33";
import { wood } from "../games/G34";
import { move, type Garden } from "../games/G01/rules";
it("clears thorns and delivers pots in 18 gardens", () => {
  for (let l = 1; l <= 18; l++) {
    let s = create(wishes, 2, l);
    while (!s.end) {
      const options = legal((s.data as Gems).cells).map(([a, b]) => requireMove(exchange(s, a, b)).next);
      s = options.reduce((a, b) => {
        const cost = (v: typeof s) => {
          const d = v.data as Gems;
          return d.need * 10000 - requireMove(d.pots).reduce((a, b) => a + b, 0) * 100 - v.score * 0.01;
        };
        return cost(a) < cost(b) ? a : b;
      });
    }
    expect(s.end, `garden ${l}`).toBe("win");
  }
});
it("moves one marble even if several match", () => {
  const t = [[1, 1, 1], []];
  pour(t, 0, 1, 4, true);
  expect(t[1]).toHaveLength(1);
  for (let i = 1; i <= 30; i++)
    for (const m of [0, 1, 2]) {
      const cap = 3 + Math.floor((i - 1) / 10),
        { tubes, path } = map(i, m, cap, true);
      expect(sorted(tubes, cap)).toBe(false);
      for (const [a, b] of path) expect(pour(tubes, a, b, cap, true)).toBe(true);
      expect(sorted(tubes, cap)).toBe(true);
    }
});
it("clears every attic from the top", () => {
  for (let i = 1; i <= 24; i++) {
    let s = create(attic, 2, i);
    for (const k of setup(s).path) s = collect(s, k);
    expect(s.end).toBe("win");
  }
});
it("scores a row, column and box without reusing a tile", () => {
  const s = create(wood, 1),
    d = s.data as Garden;
  d.cells = d.cells.map((_, i) => (i && (i < 9 || i % 9 === 0 || (i < 27 && i % 9 < 3)) ? 1 : 0));
  d.pieces[0] = { shape: "1", color: 1 };
  expect(move(s, 0, 0)?.next.score).toBe(21 + 15);
});

function requireMove<T>(value: T | null | undefined) {
  if (value == null) throw Error("Invalid solution path");
  return value;
}
