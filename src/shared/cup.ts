import { z } from "zod";
import type { Run, Game } from "../core/rules";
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
export const cupSchema = z
  .strictObject({
    id: z.string().uuid(),
    players: z.int().min(2).max(4),
    team: z.boolean(),
    lineup: z.array(z.enum(disciplines)).min(1).max(7),
    seed: z.int().nonnegative().max(4294967295),
    rounds: z.array(z.array(z.number().min(1).max(7)).min(2).max(4)).max(7),
  })
  .refine(
    (c) =>
      new Set(c.lineup).size === c.lineup.length &&
      c.rounds.length <= c.lineup.length &&
      c.rounds.every((r) => r.length === (c.team ? 2 : c.players)),
  );
export type Cup = z.infer<typeof cupSchema>;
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
  const order = points.map((_, i) => points[(i + points.length - (round % points.length)) % points.length]);
  return { ...c, rounds: [...c.rounds, order] };
}
