import { it, expect } from "vitest";
import { create } from "../core/rules";
import { gems } from "../games/G02";
import { wishes } from "../games/G31";
import { exchange, suggest } from "../games/G02/rules";
import { bowl, step as settle, drop, type Bowl } from "../games/G05";
import { hockey, step as skate, type Ice } from "../games/G07";
import { wood } from "../games/G34";
import { move, type Garden } from "../games/G01/rules";
import { garden } from "../games/G01";
import { targets } from "../games/G01/rules";
import { numbers, slide } from "../games/G04";
import { signal, step as wait, tap, type Reaction } from "../games/G08";
import { tower, step as rise, stop, type Tower } from "../games/G10";

for (const game of [gems, wishes])
  it(`${game.id} hints can finish every relaxed board without spending phantom moves`, () => {
    for (let level = 1; level <= (game.levels ?? 1); level++) {
      let run = create(game, 0, level);
      while (!run.end && run.steps < 30) {
        const before = structuredClone(run);
        const [a, b] = suggest(run);
        expect(run).toEqual(before);
        const result = exchange(run, a, b);
        if (!result) throw Error(`Invalid suggestion on level ${level}`);
        run = result.next;
      }
      expect(run.end, `level ${level}`).toBe("win");
    }
  });
it("a stable fruit stack loses after two seconds, even with residual collision velocity", () => {
  const s = create(bowl, 1, 1, 1, 43),
    d = s.data as Bowl;
  for (let f = 0; !s.end && f < 2400; f++) {
    if (f % 46 === 0 && d.can && !d.over) {
      d.x = 130;
      drop(d, s);
    }
    settle(s, d);
  }
  expect(s.end).toBe("done");
  expect(d.over).toBe(120);
});
it("breaks corner pins without awarding a goal", () => {
  const s = create(hockey, 1, 1, 2),
    d = s.data as Ice;
  Object.assign(d, { x: 11, y: 11, vx: -2, vy: -2, wait: 0 });
  Object.assign(d.p[1], { x: 23, y: 23, tx: 23, ty: 23 });
  for (let i = 0; i < 32; i++) skate(s, d);
  expect(d.score).toEqual([0, 0]);
  expect(d.y).toBe(240);
});
it("lets the player use the one remaining swap when stuck in wood mosaic", () => {
  const s = create(wood, 0),
    d = s.data as Garden;
  d.cells = d.cells.map((_, i) => i % 2);
  d.pieces = [{ shape: "1", color: 1 }, { shape: "11", color: 1 }, null];
  expect(move(s, 0, 0)?.next.end).toBeUndefined();
  d.swapped = true;
  expect(move(s, 0, 0)?.next.end).toBe("done");
});

it("plays both gardens to exhaustion and verifies the last set", () => {
  for (const game of [garden, wood]) {
    let s = create(game, 1, 1, 1, 43);
    while (!s.end && s.steps < 500) {
      const d = s.data as Garden;
      const k = d.pieces.findIndex((p) => p && d.cells.some((_, i) => targets(d.cells, p.shape, i).length));
      const piece = d.pieces[k];
      if (!piece) throw Error("stuck before end");
      const i = d.cells.findIndex((_, i) => targets(d.cells, piece.shape, i).length);
      const placement = move(s, k, i);
      if (!placement) throw Error("invalid placement");
      s = placement.next;
    }
    expect(s.end).toBe("done");
    expect(s.steps).toBeGreaterThan(20);
  }
});
it("plays number boards to a dead end and checks every direction", () => {
  for (const m of [0, 1, 2] as const) {
    let s = create(numbers, m, 1, 1, 50);
    for (let f = 0; !s.end && f < 5000; f++) {
      const next = [0, 1, 2, 3].map((i) => slide(s, i)).find((n) => n !== s);
      if (!next) throw Error("stuck");
      s = next;
    }
    expect(s.end).toBe("done");
    for (let i = 0; i < 4; i++) expect(slide(s, i)).toBe(s);
  }
});
it("finishes a reaction round with a miss and four valid taps", () => {
  const s = create(signal, 1, 1, 1, 17),
    d = s.data as Reaction;
  for (let f = 0; !s.end && f < 2400; f++) {
    if (!d.rest && (d.round === 1 || d.ms - d.delay >= 200)) tap(d, 0);
    wait(s, d);
  }
  expect(s.end).toBe("done");
  expect(d.history.length).toBe(4);
  expect(s.steps).toBe(5);
});
it("the same late taps cost more floors on faster towers", () => {
  const heights = [0, 1, 2].map((m) => {
    const s = create(tower, m as 0 | 1 | 2),
      d = s.data as Tower;
    for (let f = 0; !s.end && f < 20000; f++) {
      rise(s, d);
      if (d.off >= 0 && d.sign > 0 && f % 7 === 0) stop(d, s);
    }
    expect(s.end).toBe("done");
    return s.steps;
  });
  expect(heights[0]).toBeGreaterThan(heights[1]);
  expect(heights[1]).toBeGreaterThan(heights[2]);
});
