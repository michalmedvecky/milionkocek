import { it, expect } from "vitest";
import { create } from "../core/rules";
import { games } from "../games";
import { rope, step as ropeStep, tug, type Rope } from "../games/G21";
import { tanks, fire, type Tanks } from "../games/G22";
import { soccer } from "../games/G23";
import { sumo } from "../games/G24";
import { move, type Match } from "./sport";
import { race, track, step as drive, type Race } from "../games/G25";
import { crosses } from "../games/G26";
import { four } from "../games/G27";
import { place, line } from "./line";
import { ships, lay, shot, type Sea } from "../games/G28";
import { golf, step as roll, type Golf } from "../games/G29";
import { circus, move as dodge, type Ring } from "../games/G30";
import { restore, backup, profile, slot } from "../storage";
import { candidates } from "./cup";
it("registers unique games and validates initial saves across modes", () => {
  expect(new Set(games.map((g) => g.id)).size).toBe(games.length);
  const p = profile("Test");
  for (const g of games)
    for (const mode of [0, 1, 2] as const)
      for (let players = g.min ?? 1; players <= (g.max ?? 1); players++) {
        const s = create(g, mode, 1, players);
        expect(g.valid(s.data, s), g.id).toBe(true);
        if (g.id !== "G54") p.saves[slot(s)] = s;
      }
  expect(restore(backup(p))).toEqual(p);
  expect(candidates(games, 2, false)).toHaveLength(15);
});
it("balances two versus one and ignores repeated taps", () => {
  const s = create(rope, 1, 1, 3),
    d = s.data as Rope;
  for (const i of [0, 1, 2, 2]) tug(s, d, i);
  expect(d.pull).toBe(0);
  for (let i = 0; i < 500; i++) {
    tug(s, d, 1);
    ropeStep(s, d);
    if (s.end) break;
  }
  expect(d.results).toEqual([0, 2]);
});
it("resolves at most one hit and terminates after 12 rounds", () => {
  let s = create(tanks, 1, 1, 2);
  for (let i = 0; i < 24 && !s.end; i++) {
    const before = (s.data as Tanks).results.reduce((a, b) => a + b);
    s = fire(s, 0.35, 95);
    expect(before - (s.data as Tanks).results.reduce((a, b) => a + b)).toBeLessThanOrEqual(1);
  }
  expect(s.end).toBeDefined();
});
const pads = () => Array.from({ length: 4 }, () => ({ x: 0, y: 0, dash: false }));
it("handles own goal, reset, and simultaneous elimination", () => {
  const s = create(soccer, 1, 1, 2),
    d = s.data as Match;
  d.ball.x = 327;
  d.ball.vx = 5;
  move(s, d, pads());
  expect(d.results).toEqual([1, 0]);
  expect(d.ball.x).toBe(160);
  const v = create(sumo, 1, 1, 2),
    m = v.data as Match;
  m.p[0].x = 0;
  m.p[1].x = 320;
  move(v, m, pads());
  expect(m.results).toEqual([0, 0]);
  expect(m.wait).toBeGreaterThan(0);
});
it("never rewards a shortcut and can run all three laps on six tracks", () => {
  for (let l = 1; l <= 6; l++) {
    const s = create(race, 1, l, 2),
      d = s.data as Race;
    const road = track(l),
      input = Array(4).fill({ l: false, r: false });
    d.cars[0].x = road[8][0];
    d.cars[0].y = road[8][1];
    drive(s, d, road, input);
    expect(d.cars[0].gate).toBe(0);
    for (let i = 0; i < 108; i++) {
      for (const car of d.cars) [car.x, car.y] = road[(i + 1) % 36];
      drive(s, d, road, input);
    }
    expect(s.end).toBe("done");
  }
});
it("checks edge diagonals and refuses a seventh disc", () => {
  let s = create(crosses, 0, 1, 2);
  for (const i of [0, 1, 4, 5, 8]) s = place(s, i);
  expect(s.end).toBe("win");
  expect(line([1, 1, 1, 1, 1, 1], 10, 3, 1)).toHaveLength(6);
  s = create(four, 1, 1, 2);
  for (let i = 0; i < 6; i++) s = place(s, 2);
  expect(place(s, 2)).toBe(s);
});
it("rejects overlapping ships and repeated shots", () => {
  const s = create(ships, 1),
    d = s.data as Sea;
  expect(lay([[0, 1, 2, 3]], 0, true)).toHaveLength(0);
  d.deploy = false;
  d.p[0].shots.push(7);
  expect(shot(s, 7)).toBe(s);
});
it("fast ball crosses the cup and a landing checks the missing floor", () => {
  const s = create(golf, 1),
    d = s.data as Golf;
  Object.assign(d.balls[0], { x: 55, y: 36, vx: 5 });
  d.rolling = true;
  roll(s, d);
  expect(d.balls[0].done).toBe(false);
  const r = create(circus, 1),
    a = r.data as Ring;
  a.frame = 220;
  a.p[0].air = 1;
  a.p[0].x = 84;
  a.p[0].y = 30;
  dodge(r, a, pads());
  expect(r.end).toBe("done");
});
