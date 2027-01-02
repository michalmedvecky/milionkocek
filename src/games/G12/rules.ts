import { z } from "zod";
import { random, type Run } from "../../core/rules";
export const schema = z.strictObject({
  grid: z.array(z.int().min(0).max(5)).length(96),
  odd: z.boolean(),
  next: z.int().min(1).max(5),
  reserve: z.int().min(1).max(5),
  swapped: z.boolean(),
  miss: z.int().min(0).max(6),
});
export type Bay = z.infer<typeof schema>;
export function point(i: number, odd: boolean) {
  const row = Math.floor(i / 8);
  return [20 + 40 * (i % 8) + 20 * ((row + Number(odd)) % 2), 20 + 35 * row];
}
function available(i: number, odd: boolean) {
  return i >= 0 && i < 96 && point(i, odd)[0] <= 300;
}
export function neighbors(i: number, odd: boolean) {
  const shift = point(i, odd)[0] % 40 === 0 ? 1 : -1;
  return [i - 1, i + 1, i + 8, i - 8, i + 8 + shift, i - 8 + shift].filter(
    (j) => available(j, odd) && Math.abs(point(i, odd)[0] - point(j, odd)[0]) <= 40,
  );
}
function flood(d: Bay, roots: number[], color?: number) {
  const q = new Set(roots);
  for (const i of q)
    for (const j of neighbors(i, d.odd)) if (d.grid[j] && (!color || d.grid[j] === color)) q.add(j);
  return q;
}
export function aim(d: Bay, angle: number) {
  const dy = -Math.cos(angle) * 3;
  let dx = Math.sin(angle) * 3,
    x = 160,
    y = 464;
  const pts = [[x, y]],
    occupied = d.grid.flatMap((c, i) => (c ? [i] : []));
  for (let k = 0; k < 600; k++) {
    x += dx;
    y += dy;
    if (x <= 20 || x >= 300) {
      dx *= -1;
      x = Math.max(20, Math.min(x, 300));
      pts.push([x, y]);
    }
    const dist = (i: number) => {
      const [cx, cy] = point(i, d.odd);
      return Math.hypot(cx - x, cy - y);
    };
    const hit = occupied.find((i) => dist(i) < 39.9);
    if (hit !== undefined || y <= 20) {
      const slots = hit === undefined ? [0, 1, 2, 3, 4, 5, 6, 7] : neighbors(hit, d.odd);
      const index = slots
        .filter((i) => available(i, d.odd) && !d.grid[i])
        .sort((a, b) => dist(a) - dist(b))[0];
      pts.push([x, y]);
      return { pts, index: index ?? -1 };
    }
  }
  return { pts, index: -1 };
}
export function init(s: Run): Bay {
  const rows = 3 + Math.floor((s.level - 1) / 5),
    kinds = 3 + Math.floor((s.level - 1) / 10);
  const grid = Array.from({ length: 96 }, (_, i) =>
    !available(i, false) || i >= 8 * rows
      ? 0
      : 1 + ((Math.floor(i / 8) + s.level + Number(s.level > 1 && i % 8 >= 3 + (s.level % 2))) % kinds),
  );
  // Cut shallow recesses into the reef without splitting a row.
  for (let y = 0; y < rows; y++) {
    const cut = (s.level * (y + 3) + y) % 2;
    for (let k = 0; k < cut; k++) grid[8 * y + ((y + s.level) % 2 ? k : 7 - (y % 2) - k)] = 0;
  }
  const next =
    grid
      .slice()
      .reverse()
      .find((v) => v > 0) ?? 1;
  return {
    grid,
    next,
    reserve: grid.find((v) => v && v !== next) ?? next,
    odd: false,
    swapped: false,
    miss: 0,
  };
}
export function canPop(d: Bay, index: number) {
  return index >= 0 && flood(d, [index], d.next).size >= 3;
}
export function fire(s: Run, angle: number) {
  if (s.end) return s;
  const result = structuredClone(s),
    d = result.data as Bay;
  const { index } = aim(d, angle);
  if (index < 0) {
    result.end = "loss";
    return result;
  }
  d.grid[index] = d.next;
  result.steps++;
  d.swapped = false;
  const cluster = flood(d, [index], d.next);
  if (cluster.size >= 3) {
    for (const i of cluster) d.grid[i] = 0;
    const anchored = flood(
      d,
      d.grid.slice(0, 8).flatMap((v, i) => (v ? [i] : [])),
    );
    d.grid.forEach((v, i) => {
      if (v && !anchored.has(i)) {
        d.grid[i] = 0;
        result.score += 15;
      }
    });
    d.miss = 0;
    result.score += 10 * cluster.size;
  } else d.miss++;
  const colors = [...new Set(d.grid.filter(Boolean))];
  if (!colors.length) {
    result.end = "win";
    return result;
  }
  if (d.miss >= [7, 5, 4][s.mode]) {
    d.miss = 0;
    d.odd = !d.odd;
    d.grid = Array.from({ length: 8 }, (_, i) =>
      available(i, d.odd) ? colors[random(result, colors.length)] : 0,
    ).concat(d.grid.slice(0, 88));
  }
  if (d.grid.slice(88).some(Boolean)) result.end = "loss";
  const bottom =
    d.grid
      .slice()
      .reverse()
      .find((c) => c > 0) ?? colors[0];
  d.next = colors.includes(d.reserve) ? d.reserve : bottom;
  d.reserve = bottom;
  return result;
}
