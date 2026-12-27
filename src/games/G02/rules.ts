import { random, shuffle, type Run } from "../../core/rules";
export type Gems = {
  cells: number[];
  moves: number;
  need: number;
  target: number;
  thorns?: number[];
  pots?: number[];
};
export function adjacent(a: number, b: number) {
  return Math.abs((a % 7) - (b % 7)) + Math.abs(Math.floor(a / 7) - Math.floor(b / 7)) === 1;
}
export function groups(c: number[]) {
  const result: number[][] = [];
  for (let i = 0; i < 49; i++) {
    if (!c[i] || c[i] === 30) continue;
    for (const d of [1, 7]) {
      if (i >= d && (d === 7 || i % 7 > 0) && c[i - d] % 10 === c[i] % 10) continue;
      let j = i;
      while (j + d < 49 && (d === 7 || j % 7 !== 6) && c[j + d] % 10 === c[i] % 10) j += d;
      if (j - i >= d * 2) result.push(Array.from({ length: (j - i) / d + 1 }, (_, k) => i + k * d));
    }
  }
  return result;
}
function swap(c: number[], a: number, b: number) {
  [c[a], c[b]] = [c[b], c[a]];
}
export function legal(c: number[]) {
  const pairs: number[][] = [];
  for (let i = 0; i < 49; i++)
    for (const j of [i + 1, i + 7]) {
      if (j >= 49 || !adjacent(i, j)) continue;
      swap(c, i, j);
      if (c[i] === 30 || c[j] === 30 || groups(c).length) pairs.push([i, j]);
      swap(c, i, j);
    }
  return pairs;
}
export function build(s: Run): number[] {
  const c: number[] = [];
  for (let i = 0; i < 49; i++) {
    let n: number;
    do {
      n = 1 + random(s, 5);
    } while (
      (i % 7 > 1 && n === c[i - 1] && n === c[i - 2]) ||
      (i >= 14 && n === c[i - 7] && n === c[i - 14])
    );
    c.push(n);
  }
  return legal(c).length ? c : build(s);
}
export function init(s: Run): Gems {
  return {
    cells: build(s),
    target: ((s.level - 1) % 5) + 1,
    need: 18 + Math.floor((s.level - 1) * 0.65),
    moves: 22 + [8, 0, -4][s.mode],
  };
}
export function exchange(s: Run, a: number, b: number) {
  if (s.end || !adjacent(a, b) || a < 0 || b < 0 || a > 48 || b > 48) return;
  const next = structuredClone(s),
    d = next.data as Gems,
    c = d.cells,
    frames: number[][] = [];
  swap(c, a, b);
  const rainbow = [a, b].find((i) => c[i] === 30);
  if (rainbow === undefined && !groups(c).length) return;
  next.steps++;
  d.moves--;
  for (let turn = 0; turn < 100; turn++) {
    const matches = groups(c),
      gone = new Set(matches.flat()),
      special = new Map<number, number>();
    if (!turn && rainbow !== undefined) {
      const kind = c[a === rainbow ? b : a] % 10;
      gone.add(rainbow);
      c.forEach((v, i) => {
        if (!kind || v % 10 === kind) gone.add(i);
      });
    }
    if (!gone.size) break;
    for (const g of matches) {
      if (g.length < 4) continue;
      const i = (!turn ? [b, a].find((i) => g.includes(i)) : undefined) ?? g[Math.floor(g.length / 2)];
      if (special.get(i) !== 30)
        special.set(i, g.length >= 5 ? 30 : (g[1] - g[0] === 1 ? 10 : 20) + (c[i] % 10));
    }
    for (const i of gone) {
      if (c[i] >= 10 && c[i] < 30)
        for (let k = 0; k < 7; k++) gone.add(c[i] < 20 ? i - (i % 7) + k : (i % 7) + 7 * k);
    }
    next.score += gone.size * (turn + 1) * 10;
    if (d.thorns && d.pots) {
      d.thorns = d.thorns.filter((i) => ![...gone].some((j) => adjacent(i, j)));
      d.pots = d.pots
        .map((i) => i + 7 * [...gone].filter((j) => j % 7 === i % 7 && j >= i).length)
        .filter((i) => i < 42);
    }
    for (const i of gone) {
      if (!d.thorns && c[i] % 10 === d.target) d.need = Math.max(0, d.need - 1);
      c[i] = special.get(i) ?? 0;
    }
    if (d.thorns && d.pots) d.need = d.thorns.length + d.pots.length;
    frames.push([...c]);
    for (let x = 0; x < 7; x++) {
      let pos = x + 42;
      for (let y = x + 42; y >= 0; y -= 7)
        if (c[y]) {
          c[pos] = c[y];
          pos -= 7;
        }
      while (pos >= 0) {
        c[pos] = 1 + random(next, 5);
        pos -= 7;
      }
    }
    frames.push([...c]);
  }
  if (!d.need) next.end = "win";
  else if (!d.moves) next.end = "loss";
  else if (!legal(c).length) {
    for (let tries = 0; tries < 128; tries++) {
      shuffle(next, c);
      if (!groups(c).length && legal(c).length) break;
      if (tries === 127) d.cells = build(next);
    }
  }
  return { next, frames };
}

// Evaluate only the current swap and its automatic cascades. The player
// decides what to do next, even when the previous suggestion was ignored.
export function suggest(s: Run) {
  const d = s.data as Gems;
  let best: number[] = [],
    high = -Infinity;
  for (const pair of legal(d.cells)) {
    const result = exchange(s, pair[0], pair[1]);
    if (!result) continue;
    const v = result.next.data as Gems;
    const rows = (v.pots ?? []).reduce((sum, i) => sum + Math.floor(i / 7), 0);
    const value = (d.need - v.need) * 100000 + rows * 1000 + Math.min(999, result.next.score - s.score);
    if (value >= high) {
      high = value;
      best = pair;
    }
  }
  return best;
}
