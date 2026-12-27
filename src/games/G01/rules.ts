import { z } from "zod";
import { random, type Run } from "../../core/rules";
const shapes = [
  "1",
  "11",
  "111",
  "1111",
  "11111",
  "1/1",
  "1/1/1",
  "1/1/1/1",
  "11/11",
  "10/11",
  "01/11",
  "11/01",
  "11/10",
  "111/010",
  "010/111",
  "10/10/11",
  "011/110",
  "110/011",
  "010/111/010",
  "101/111",
  "111/100/100",
  "010/010/111",
];
const piece = z.strictObject({
  shape: z.string().regex(/^[01]{1,5}(\/[01]{1,5}){0,4}$/),
  color: z.int().min(1).max(5),
});
export const schema = z.strictObject({
  cells: z.array(z.int().min(0).max(5)).length(81),
  pieces: z.array(piece.nullable()).length(3),
  lines: z.int().nonnegative(),
  swapped: z.boolean().optional(),
});
export type Garden = z.infer<typeof schema>;
export function batch(s: Run) {
  return Array.from({ length: 3 }, () => ({
    shape: shapes[random(s, s.mode === 2 ? shapes.length : 18)],
    color: 1 + random(s, 5),
  }));
}
export function rotate(shape: string) {
  const rows = shape.split("/").reverse();
  return Array.from(rows[0], (_, i) => rows.map((r) => r[i]).join("")).join("/");
}
export function targets(cells: number[], shape: string, i: number) {
  const rows = shape.split("/");
  if (i < 0 || (i % 9) + rows[0].length > 9 || Math.floor(i / 9) + rows.length > 9) return [];
  const tiles = rows.flatMap((row, y) =>
    Array.from(row, (c, x) => (c === "1" ? i + x + 9 * y : -1)).filter((x) => x >= 0),
  );
  return tiles.some((j) => cells[j]) ? [] : tiles;
}
export function move(s: Run, index: number, i: number) {
  const next = structuredClone(s),
    d = next.data as Garden,
    p = d.pieces[index];
  if (!p || s.end) return;
  const tiles = targets(d.cells, p.shape, i);
  if (!tiles.length) return;
  for (const j of tiles) d.cells[j] = p.color;
  const cleared = new Set<number>();
  let lines = 0;
  for (let a = 0; a < 18; a++) {
    const row = Array.from({ length: 9 }, (_, j) => (a < 9 ? a * 9 + j : a - 9 + 9 * j));
    if (row.every((j) => d.cells[j])) {
      lines++;
      for (const j of row) cleared.add(j);
    }
  }
  if (s.id === "G34")
    for (let k = 0; k < 9; k++) {
      const box = Array.from(
        { length: 9 },
        (_, j) => (k % 3) * 3 + Math.floor(k / 3) * 27 + (j % 3) + Math.floor(j / 3) * 9,
      );
      if (box.every((i) => d.cells[i])) {
        lines++;
        for (const j of box) cleared.add(j);
      }
    }
  for (const j of cleared) d.cells[j] = 0;
  next.score += s.id === "G34" ? cleared.size + lines * 5 : tiles.length + 10 * lines ** 2;
  next.steps++;
  d.lines += lines;
  d.pieces[index] = null;
  if (!d.pieces.some(Boolean)) d.pieces = batch(next);
  if (!fits(d, s) && !(s.id === "G34" && s.mode === 0 && !d.swapped)) next.end = "done";
  return { next, cleared };
}
export function fits(d: Garden, s: Run) {
  return d.pieces.some((piece) => {
    if (!piece) return false;
    let shape = piece.shape;
    for (let k = 0; k < (s.mode === 0 && s.id === "G01" ? 4 : 1); k++) {
      if (d.cells.some((_, j) => targets(d.cells, shape, j).length)) return true;
      shape = rotate(shape);
    }
    return false;
  });
}
