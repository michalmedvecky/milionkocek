import { init, exchange, legal, type Gems } from "./rules";
import type { Run, Mode } from "../../core/rules";
export function solve(level: number, mode: Mode, seed: number) {
  let s: Run = { level, mode, seed, id: "G02", players: 1, score: 0, steps: 0, data: null };
  s.data = init(s);
  const path: number[][] = [];
  while (!s.end) {
    const c = legal((s.data as Gems).cells);
    const options = c.map(([a, b]) => requireMove(exchange(s, a, b)).next);
    const cost = (n: Run) => (n.data as Gems).need * 100000 - n.score;
    const best = options.reduce((a, b) => (cost(a) < cost(b) ? a : b));
    path.push(c[options.indexOf(best)]);
    s = best;
  }
  return s.end === "win" ? path : undefined;
}

function requireMove<T>(value: T | null | undefined) {
  if (value == null) throw Error("Invalid solution path");
  return value;
}
