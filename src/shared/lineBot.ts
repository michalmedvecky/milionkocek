import { random, type Run } from "../core/rules";

// All winning segments that pass through a cell. No wrapping at row boundaries.
const boards = new Map<number, number[][][]>();
function segments(w: number, h: number, need: number) {
  const prior = boards.get(w);
  if (prior) return prior;
  const cells: number[][][] = Array.from({ length: w * h }, () => []);
  for (let i = 0; i < cells.length; i++) {
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, -1],
    ]) {
      const x = (i % w) + dx * (need - 1),
        y = Math.floor(i / w) + dy * (need - 1);
      if (x >= w || y < 0 || y >= h) continue;
      const path = Array.from({ length: need }, (_, j) => i + j * (dx + w * dy));
      for (const k of path) cells[k].push(path);
    }
  }
  boards.set(w, cells);
  return cells;
}

const win = 10_000_000;
const value = [0, 2, 20, 240, 4800, 100000];
// Gain in viable lines for each side, including gaps and both ends of open lines.
function evaluate(c: number[], lines: number[][], player: number, need: number) {
  let attack = 0,
    guard = 0,
    won = false,
    danger = false;
  for (const path of lines) {
    let own = 0,
      other = 0;
    for (const i of path) {
      if (c[i] === player) own++;
      else if (c[i]) other++;
    }
    if (!other) {
      if (own === need - 1) won = true;
      attack += value[own + 1] - value[own];
    }
    if (!own) {
      if (other === need - 1) danger = true;
      guard += value[other];
    }
  }
  return { won, danger, gain: attack + guard, priority: attack + guard * 14 };
}

export function chooseMove(s: Run, cells: number[], [w, h, need]: number[], player: number) {
  const gravity = s.id === "G27",
    paths = segments(w, h, need);
  const c = cells.slice();
  function candidates(side: number) {
    const choices = [];
    for (let i = 0; i < c.length; i++) {
      if (c[i] || (gravity && c[i + w] === 0)) continue;
      const grade = evaluate(c, paths[i], side, need);
      if (grade.won) return [{ i, ...grade }];
      choices.push({ i, ...grade });
    }
    const forced = choices.filter((v) => v.danger);
    if (forced.length) return forced;
    return choices.sort((a, b) => b.priority - a.priority);
  }

  // Search every open column in Four in Line. On larger boards only branch
  // on the strongest threats, after checking every legal win and defence.
  function search(side: number, depth: number, alpha: number, beta: number): number {
    const options = candidates(side);
    let best = -Infinity;
    for (const { i, won, gain } of options.slice(0, gravity ? 7 : 4 + depth)) {
      if (won) return win + depth * 100_000;
      c[i] = side;
      const score = depth === 1 ? gain : gain - search(3 - side, depth - 1, gain - beta, gain - alpha);
      c[i] = 0;
      best = Math.max(score, best);
      alpha = Math.max(alpha, score);
      if (alpha >= beta) break;
    }
    return options.length ? best : 0;
  }
  if (s.mode === 0) {
    const choices = c.flatMap((v, i) => (!v && (!gravity || c[i + w] !== 0) ? [i] : []));
    return choices[random(s, choices.length)];
  }
  const depth = gravity ? (s.mode === 1 ? 4 : 6) : s.mode === 1 ? 2 : 4;
  const options = candidates(player);
  let best = -Infinity,
    pick = options[0]?.i;
  for (const { i, won, gain } of options.slice(0, gravity ? 7 : 12)) {
    if (won) return i;
    c[i] = player;
    const score = gain - search(3 - player, depth - 1, -Infinity, Infinity) + random(s, 8);
    c[i] = 0;
    if (score > best) {
      best = score;
      pick = i;
    }
  }
  return pick;
}
