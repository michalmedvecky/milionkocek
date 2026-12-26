import { z } from "zod";
import { create, type Run, type Game, type Text } from "../core/rules";
export const disciplines = [
  "G07",
  "G08",
  "G09",
  "G18",
  "G19",
  ...Array.from({ length: 10 }, (_, i) => `G${21 + i}`),
];
export const teams = ["G21", "G23"];
export function candidates(list: Game[], players: number, team: boolean) {
  return list.filter(
    (g) =>
      disciplines.includes(g.id) &&
      players <= (g.max ?? 1) &&
      (team ? teams.includes(g.id) : players <= 2 || !teams.includes(g.id)),
  );
}
const cupData = z.strictObject({
  id: z.string().uuid(),
  players: z.int().min(2).max(4),
  team: z.boolean(),
  lineup: z.array(z.enum(disciplines)).min(1).max(7),
  quick: z.boolean().optional(),
  starter: z.int().min(0).max(3).optional(),
  decider: z.union([z.literal("share"), z.array(z.int().min(0).max(3)).min(2).max(4)]).optional(),
  seed: z.int().nonnegative().max(4294967295),
  rounds: z.array(z.array(z.number().min(1).max(7)).min(2).max(4)).max(7),
});
export const cupSchema = cupData.refine(
  (c) =>
    new Set(c.lineup).size === c.lineup.length &&
    c.rounds.length <= c.lineup.length &&
    c.rounds.every((r) => r.length === (c.team ? 2 : c.players)) &&
    (!c.team || (c.players === 4 && c.lineup.every((k) => teams.includes(k)))) &&
    (c.starter ?? 0) < (c.team ? 2 : c.players) &&
    (!c.decider ||
      (c.rounds.length === c.lineup.length &&
        leaders(c).length > 1 &&
        (c.decider === "share" || c.decider.length === leaders(c).length))),
);
export type Cup = z.infer<typeof cupData>;
export function tally(scores: number[]) {
  return scores.map((score) => {
    const higher = scores.filter((v) => v > score).length;
    const tied = scores.filter((v) => v === score).length;
    return (scores.length - higher) * 2 - tied;
  });
}
export function rankings(r: Run): number[] {
  const d = r.data as {
    score: number[];
    points: number[];
    map: number[];
    snakes: { alive: boolean; body: number[] }[];
    results: number[];
  };
  switch (r.id) {
    case "G07":
      return d.score;
    case "G08":
    case "G09":
      return d.points;
    case "G18":
      return d.snakes.map((v) => (v.alive ? v.body.length : 0));
    case "G19":
      return Array.from({ length: r.players }, (_, i) => d.map.filter((k) => k === i).length);
    default:
      return d.results;
  }
}
export function finishRound(c: Cup, round: number, scores: number[]) {
  if (round !== c.rounds.length || round >= c.lineup.length || scores.length !== (c.team ? 2 : c.players))
    return c;
  const points = tally(scores);
  const order = Array<number>(points.length);
  positions(c, round).forEach((contestant, i) => {
    order[contestant] = points[i];
  });
  return { ...c, rounds: [...c.rounds, order] };
}

export function positions(c: Cup, round = c.rounds.length) {
  const n = c.team ? 2 : c.players;
  return Array.from({ length: n }, (_, i) => (i + round + (c.starter ?? 0)) % n);
}

export function totals(c: Cup) {
  return Array.from({ length: c.team ? 2 : c.players }, (_, i) => c.rounds.reduce((sum, r) => sum + r[i], 0));
}
export function leaders(c: Cup) {
  const scores = totals(c);
  return scores.flatMap((v, i) => (v === Math.max(...scores) ? [i] : []));
}
export function winners(c: Cup) {
  const tied = leaders(c);
  const marks = c.decider;
  if (!Array.isArray(marks)) return tied;
  return tied.filter((_, i) => marks[i] === Math.max(...marks));
}

export function resolveTie(c: Cup, result: "share" | number[]): Cup {
  const seats = leaders(c);
  if (
    c.decider ||
    c.rounds.length !== c.lineup.length ||
    seats.length < 2 ||
    (result !== "share" &&
      (result.length !== seats.length || result.some((n) => !Number.isInteger(n) || n < 0 || n > 3)))
  )
    return c;
  return { ...c, decider: result };
}

export function rematch(c: Cup): Cup {
  return {
    id: crypto.randomUUID(),
    team: c.team,
    players: c.players,
    lineup: [...c.lineup],
    quick: c.quick,
    seed: crypto.getRandomValues(new Uint32Array(1))[0],
    rounds: [],
    starter: ((c.starter ?? 0) + 1) % (c.team ? 2 : c.players),
  };
}

export function eventRun(c: Cup, allowed: Game[]) {
  const i = c.rounds.length;
  const decider = i === c.lineup.length;
  const seats = decider ? leaders(c) : positions(c);
  if (decider && (c.decider || seats.length < 2)) return;
  const game = decider
    ? allowed.find((g) => g.id === "G08")
    : candidates(allowed, c.players, c.team).find((g) => g.id === c.lineup[i]);
  if (!game) return;
  const quick = decider || !!c.quick;
  const mode = quick && ["G09", "G26"].includes(game.id) ? 0 : 1;
  const run = create(game, mode, 1, decider ? seats.length : c.players, (c.seed + i) >>> 0);
  run.event = { quick, seats, team: c.team, decider };
  return run;
}

const quickRules: Record<string, [string, string]> = {
  G07: ["První dva góly", "First to two goals"],
  G08: ["Tři reakce", "Three reactions"],
  G09: ["Šest dvojic", "Six pairs"],
  G18: ["45 sekund", "45 seconds"],
  G19: ["45 sekund", "45 seconds"],
  G21: ["Jedno přetahování", "One tug"],
  G22: ["Šest kol", "Six rounds"],
  G23: ["Dva góly nebo 45 sekund", "Two goals or 45 seconds"],
  G24: ["První dva body", "First to two points"],
  G25: ["Jeden okruh", "One lap"],
  G26: ["Tři v řadě na 3 × 3", "Three in a row on 3 × 3"],
  G29: ["Jedna jamka", "One hole"],
  G30: ["30 sekund", "30 seconds"],
};
export function eventRule(id: string, t: Text, fallback: [string, string] = ["Celá partie", "Full game"]) {
  return t(...(quickRules[id] ?? fallback));
}
