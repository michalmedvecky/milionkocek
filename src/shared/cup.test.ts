import { it, expect } from "vitest";
import {
  tally,
  finishRound,
  cupSchema,
  eventRun,
  winners,
  resolveTie,
  rematch,
  positions,
  rankings,
  totals,
  type Cup,
} from "./cup";
import { games } from "../games";
import { advance, type Field } from "../games/G18";
import { move as expand, type Islands } from "../games/G19";
import { fire } from "../games/G22";
import { move as compete, type Match } from "./sport";
import { move as jump, type Ring } from "../games/G30";
import { backup, restore, profile } from "../storage";
import { step as skate, type Ice } from "../games/G07";
import { step as react, tap, type Reaction } from "../games/G08";
import { step as pull, type Rope } from "../games/G21";
import { track, step as drive, type Race } from "../games/G25";
import { course, step as roll, type Golf } from "../games/G29";
it("averages ties and persists each round once across a reload", () => {
  expect(tally([3, 3, 2, 1])).toEqual([6, 6, 3, 1]);
  expect(tally([3, 4, 2])).toEqual([3, 5, 1]);
  let c = cupSchema.parse({
    id: crypto.randomUUID(),
    team: false,
    players: 2,
    seed: 1,
    lineup: ["G07", "G08", "G09", "G18", "G19"],
    rounds: [],
  });
  for (let i = 0; i < 3; i++) c = finishRound(c, i, [4, 1]);
  c = cupSchema.parse(JSON.parse(JSON.stringify(c)));
  expect(c.rounds).toEqual([
    [3, 1],
    [1, 3],
    [3, 1],
  ]);
  expect(finishRound(c, 2, [9, 8])).toBe(c);
});

function start(cup: Cup) {
  const run = eventRun(cup, games);
  if (!run) throw new Error("Missing tournament event");
  return run;
}
function setup(...lineup: string[]): Cup {
  return { id: crypto.randomUUID(), team: false, players: 2, seed: 77, quick: true, lineup, rounds: [] };
}
it("runs a three-signal tie-break only for the actual leaders without changing the table", () => {
  const cup = {
    ...setup("G08", "G09", "G18"),
    players: 4,
    rounds: [
      [1, 7, 3, 5],
      [3, 5, 1, 7],
      [3, 6, 1, 6],
    ],
  };
  expect(
    eventRun(
      cup,
      games.filter((g) => g.id !== "G08"),
    ),
  ).toBeUndefined();
  const run = start(cup);
  expect(run.event?.seats).toEqual([1, 3]);
  expect(run.players).toBe(2);
  const d = run.data as Reaction;
  for (let i = 0; i < 3; i++) {
    tap(d, 0);
    while (d.ms < d.delay) react(run, d);
    tap(d, 1);
    react(run, d);
    while (d.rest) react(run, d);
  }
  expect(run.end).toBe("done");
  const settled = resolveTie(cup, rankings(run));
  expect(winners(settled)).toEqual([3]);
  expect(totals(settled)).toEqual([7, 18, 5, 18]);
  expect(restore(backup({ ...profile("Finale"), cup: settled })).cup).toEqual(settled);
  expect(resolveTie(settled, "share")).toBe(settled);
  expect(eventRun(settled, games)).toBeUndefined();
  expect(winners(resolveTie(cup, "share"))).toEqual([1, 3]);
  expect(winners(resolveTie(cup, [2, 2]))).toEqual([1, 3]);
  expect(cupSchema.safeParse({ ...cup, decider: [1, 2, 0] }).success).toBe(false);
  const again = rematch(settled);
  expect(again.id).not.toBe(settled.id);
  expect(again.decider).toBeUndefined();
  expect(positions(again)).toEqual([1, 2, 3, 0]);
  expect(totals(again)).toEqual([0, 0, 0, 0]);
});
it("switches team sides and repeats interrupted play with the same seed", () => {
  const c = { ...setup("G21", "G23"), players: 4, team: true };
  const run = start(c);
  for (let i = 0; i < 900; i++) pull(run, run.data as Rope);
  expect(run.end).toBe("draw");
  const next = finishRound(c, 0, rankings(run));
  const game = start(next);
  expect(game.players).toBe(4);
  expect(game.event?.seats).toEqual([1, 0]);
  expect(game).toEqual(eventRun(cupSchema.parse(next), games));
  expect(resolveTie(next, "share")).toBe(next);
  expect(totals(finishRound(next, 1, [2, 1]))).toEqual([3, 5]);
  expect(eventRun(finishRound(next, 1, [1, 1]), games)?.players).toBe(2);
});
it("ends quick play after two goals, one full lap or a hole for both players", () => {
  for (const quick of [true, false]) {
    const play = (id: string) => start({ ...setup(id), quick });
    const hockey = play("G07");
    Object.assign(hockey.data as Ice, { score: [1, 0], x: 150, y: -20, wait: 0 });
    skate(hockey, hockey.data as Ice);
    expect(!!hockey.end).toBe(quick);
    const race = play("G25"),
      road = track(1),
      cars = race.data as Race;
    for (let i = 1; i <= 36; i++) {
      for (const car of cars.cars) [car.x, car.y] = road[i % 36];
      drive(race, cars, road, [
        { l: false, r: false },
        { l: false, r: false },
      ]);
    }
    expect(!!race.end).toBe(quick);
    const golf = play("G29"),
      d = golf.data as Golf;
    for (const ball of d.balls) {
      expect(golf.end).toBeUndefined();
      const { x, y } = course(d.hole);
      Object.assign(ball, { x, y, shots: 1 });
      d.rolling = true;
      roll(golf, d);
    }
    expect(!!golf.end).toBe(quick);
  }
});

it("applies shorter limits only to opted-in events", () => {
  for (const quick of [true, false]) {
    const play = (id: string) => start({ ...setup(id), quick });
    const controls = [
      { x: 0, y: 0, dash: false },
      { x: 0, y: 0, dash: false },
    ];
    const snakes = play("G18"),
      meadow = snakes.data as Field;
    meadow.frame = 2700;
    advance(snakes, meadow);
    expect(!!snakes.end).toBe(quick);
    const islands = play("G19"),
      map = islands.data as Islands;
    map.frame = 2700;
    expand(islands, map);
    expect(!!islands.end).toBe(quick);
    const tanks = play("G22");
    tanks.steps = 11;
    expect(!!fire(tanks, 0.35, 95).end).toBe(quick);
    const football = play("G23"),
      pitch = football.data as Match;
    pitch.frame = 2699;
    compete(football, pitch, controls);
    expect(!!football.end).toBe(quick);
    const sumo = play("G24"),
      mat = sumo.data as Match;
    mat.results[0] = 1;
    mat.p[1].out = true;
    compete(sumo, mat, controls);
    expect(!!sumo.end).toBe(quick);
    const obstacle = play("G30"),
      ring = obstacle.data as Ring;
    ring.frame = 1799;
    for (const p of ring.p) p.air = 10;
    jump(obstacle, ring, controls);
    expect(!!obstacle.end).toBe(quick);
    expect(play("G09").mode).toBe(quick ? 0 : 1);
    expect(play("G26").mode).toBe(quick ? 0 : 1);
    expect(play("G27").mode).toBe(1);
    expect(play("G28").mode).toBe(1);
  }
});
