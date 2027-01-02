export type Text = (cs: string, en: string) => string;
export type Mode = 0 | 1 | 2;
export type Run = {
  id: string;
  mode: Mode;
  players: number;
  level: number;
  seed: number;
  // Only live tournament games carry this. Profiles store the cup between events.
  event?: { quick: boolean; seats: number[]; team: boolean; decider: boolean };
  score: number;
  end?: "saved" | "win" | "loss" | "done" | "draw";
  winner?: string;
  steps: number;
  data: unknown;
};
export function playerNumber(run: Run, seat: number) {
  return (run.event?.seats[seat] ?? seat) + 1;
}
export function random(s: { seed: number }, n: number) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((s.seed / 4294967296) * n);
}
export function shuffle<T>(s: { seed: number }, a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = random(s, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export type Options = {
  run: Run;
  t: Text;
  change: (next: Run, sound?: number) => void;
  paused: boolean;
  reduced: boolean;
  song: boolean;
  effects: boolean;
};
export type Game = {
  id: string;
  title: [string, string];
  cats: number[];
  creative?: boolean;
  variants?: [string, string][];
  min?: number;
  max?: number;
  levels?: number;
  action?: boolean;
  goal: [string, string];
  hint: [string, string];
  advice?: (s: Run, t: Text) => string;
  easy: [string, string];
  hard: [string, string];
  init: (s: Run) => unknown;
  valid: (data: unknown, s: Run) => boolean;
  Board: React.ComponentType<Options>;
};
export function create(
  game: Game,
  mode: Mode,
  level = 1,
  players = 1,
  seed = crypto.getRandomValues(new Uint32Array(1))[0],
) {
  const run: Run = { id: game.id, mode, level, players, seed, score: 0, steps: 0, data: null };
  run.data = game.init(run);
  return run;
}
