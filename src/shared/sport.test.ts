import { it, expect } from "vitest";
import { create } from "../core/rules";
import { soccer } from "../games/G23";
import { sumo } from "../games/G24";
import { move, type Match } from "./sport";
import type { Control } from "./pads";
const controls = (): Control[] => Array.from({ length: 4 }, () => ({ x: 0, y: 0, dash: false }));
it("reflects a shot off each post instead of awarding a goal", () => {
  for (const right of [true, false])
    for (const y of [76, 164]) {
      const game = create(soccer, 1, 1, 2),
        d = game.data as Match;
      Object.assign(d.ball, { x: right ? 308 : 12, y, vx: right ? 5 : -5 });
      move(game, d, controls());
      expect(d.ball.vx * (right ? -1 : 1)).toBeGreaterThan(0);
      expect(d.results).toEqual([0, 0]);
    }
});
it("transfers the same impact to each side on ice", () => {
  const velocities = [0, 1].map((side) => {
    const game = create(sumo, 1, 1, 2),
      d = game.data as Match;
    d.p[0].x = 145;
    d.p[1].x = 175;
    const pads = controls();
    pads[side].dash = true;
    pads[side].impulse = { x: side ? -1 : 1, y: 0 };
    move(game, d, pads);
    expect(d.p[side].cool).toBe(120);
    expect(pads[side].impulse).toBeUndefined();
    return Math.abs(d.p[1 - side].vx);
  });
  expect(velocities[0]).toBeGreaterThan(3);
  expect(velocities[1]).toBeCloseTo(velocities[0]);
});
it("ignores a queued flick during a pause between rounds", () => {
  const game = create(sumo, 1, 1, 2),
    d = game.data as Match;
  const pads = controls();
  d.wait = 1;
  pads[1].dash = true;
  pads[1].impulse = { x: -1, y: 0 };
  move(game, d, pads);
  move(game, d, pads);
  expect(d.p[1].cool).toBe(0);
  expect(d.p[1].vx).toBe(0);
});
it("punishes an idle defender without scoring automatic own goals", () => {
  for (const mode of [0, 1, 2] as const) {
    const run = create(soccer, mode),
      d = run.data as Match,
      pads = controls();
    while (!run.end && d.frame < 5400) move(run, d, pads);
    expect(d.results).toEqual([0, 3]);
  }
});
it("allows a player to beat the bot to the kickoff and finish a shot", () => {
  for (const mode of [0, 1] as const) {
    const run = create(soccer, mode),
      d = run.data as Match,
      pads = controls();
    while (!d.results.some(Boolean) && d.frame < 600) {
      const dx = d.ball.x - d.p[0].x,
        dy = d.ball.y - d.p[0].y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      pads[0].x = dx / dist;
      pads[0].y = dy / dist;
      move(run, d, pads);
    }
    expect(d.results).toEqual([1, 0]);
  }
});
