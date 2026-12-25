import { it, expect } from "vitest";
import { Chess } from "chess.js";
import { fill } from "./pixels";
import { world, edit } from "../games/G44";
import { replay } from "../games/G49";
import { quiz, question, robot } from "../games/G50";
import { create } from "../core/rules";
import { profile, backup, restore } from "../storage";
it("flood fills all pixels including transparent corners", () => {
  const image = Array(4096).fill(-1);
  fill(image, 64, 0, 3);
  expect(image.every((c) => c === 3)).toBe(true);
  fill(image, 64, 4095, -1);
  expect(image.every((c) => c === -1)).toBe(true);
});
it("restores gallery, layers and twenty edits across backup", () => {
  const p = profile("Mína");
  let s = create(world, 2);
  for (let i = 0; i < 30; i++) s = edit(s, 6900 - i, 5);
  p.gallery = [s];
  const copy = restore(backup(p));
  expect(copy.gallery).toEqual(p.gallery);
  for (let i = 0; i < 20; i++) s = edit(s, 0, 0, true);
  expect((s.data as { blocks: unknown[] }).blocks).toHaveLength(10);
});
it("rejects castling through check, permits knight promotion and preserves history", () => {
  const g = new Chess("4k3/8/8/8/8/8/5r2/4K2R w K - 0 1");
  expect(g.moves()).not.toContain("O-O");
  const p = new Chess("8/2P5/7k/8/8/8/8/K7 w - - 0 1");
  p.move("c8=N");
  expect(p.get("c8")?.type).toBe("n");
  expect(new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1").isStalemate()).toBe(true);
  const moves = ["e4", "a6", "e5", "d5", "exd6"];
  expect(replay({ moves, rotated: false }).history()).toEqual(moves);
});
it("generates unique choices for all five sets and two languages", () => {
  for (let l = 1; l <= 5; l++)
    for (let i = 0; i < 30; i++)
      for (const lang of [false, true]) {
        const q = question(create(quiz, 1, l), i, (a, b) => (lang ? b : a));
        expect(q.options.filter((v) => v === q.index)).toHaveLength(1);
        const values = q.options.map((v) => q.label(v));
        if (values.every((v) => typeof v === "string")) expect(new Set(values).size).toBe(4);
      }
  for (let i = 0; i < 12; i++) expect(robot(i, 1).blocked.length).toBe(5);
});
import { template } from "../games/G41/pictures";
it("builds 24 distinct color-by-number drawings at each resolution", () => {
  for (const n of [12, 24, 48]) {
    const output = new Set<string>();
    for (let l = 1; l <= 24; l++) {
      const cells = Array.from({ length: n * n }, (_, i) => template(i, n, l));
      expect(cells.every((v) => Number.isInteger(v) && v >= 0 && v < 9)).toBe(true);
      output.add(cells.join(""));
    }
    expect(output.size).toBe(24);
  }
});
