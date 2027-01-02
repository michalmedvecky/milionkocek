import { it, expect } from "vitest";
import { create } from "../core/rules";
import { race, track, step as drive, type Race } from "../games/G25";
import { golf, step as roll, strike, course, type Golf } from "../games/G29";
import { cue, circus, move as dodge, type Ring } from "../games/G30";
import { attic, setup, collect } from "../games/G33";

it("drives all six tracks using steering and braking alone", () => {
  for (const mode of [0, 1, 2] as const)
    for (let l = 1; l <= 6; l++) {
      const s = create(race, mode, l),
        d = s.data as Race,
        r = track(l),
        input = Array(4).fill({ l: false, r: false });
      for (let f = 0; f < 5000 && !s.end; f++) {
        const p = d.cars[0],
          [x, y] = r[(p.gate + 1) % 36],
          a = Math.atan2(y - p.y, x - p.x) - p.angle;
        const turn = Math.atan2(Math.sin(a), Math.cos(a));
        if (f % 5 === 0) input[0] = { l: turn < -0.09, r: turn > 0.09, brake: Math.abs(turn) > 1 };
        drive(s, d, r, input);
      }
      expect(s.end).toBe("done");
      expect(d.cars[0].gate).toBe(108);
    }
});
it("can putt out on each of the 18 fairways without forfeiting a hole", () => {
  for (const level of [1, 2]) {
    const s = create(golf, 2, level),
      d = s.data as Golf;
    while (!s.end && s.steps < 90) {
      const b = d.balls[0],
        h = course(d.hole);
      const lane = [22, 258, 58, 222, 96, 184].find(
        (x) => (x < h.wall - 10 || x > h.wall + h.width + 10) && Math.abs(h.water - x) > 30,
      );
      if (!lane) throw Error(`No route on hole ${d.hole}`);
      const [x, y] = !b.shots ? [lane - b.x, 0] : b.y > 145 ? [0, 68 - b.y] : [h.x - b.x, h.y - b.y];
      const distance = Math.hypot(x, y),
        ratio = Math.max(6.72, (distance + 6) * 0.266) / distance;
      strike(d, x * ratio, y * ratio);
      while (d.rolling) roll(s, d);
      expect(b.shots).toBeLessThan(9);
    }
    expect(s.end).toBe("done");
  }
});
it("can stay on stage through twelve disappearing sectors", () => {
  for (const delay of [1, 10, 16, 20, 24])
    for (const mode of [0, 1, 2] as const) {
      const s = create(circus, mode),
        d = s.data as Ring;
      let reaction = 0,
        jumps = 0,
        sidesteps = 0;
      for (let f = 0; f < 4000 && !s.end; f++) {
        const action = cue(s, d);
        const ready = action === "bar" || action === "floor";
        reaction = ready ? reaction + 1 : 0;
        const dash = reaction === delay;
        if (dash) jumps++;
        dodge(s, d, [{ x: 0, y: 0, dash }]);
        if (dash && d.turn) sidesteps++;
      }
      expect(jumps, `mode ${mode}, ${delay} frames, time ${d.frame}`).toBeGreaterThan(15);
      expect(sidesteps, `mode ${mode}, ${delay} frames, time ${d.frame}`).toBe(12);
      expect(s.score).toBe(60);
      expect(s.end).toBe("win");
    }
});
it("keeps all layered toy arrangements solvable within the tray", () => {
  for (const mode of [0, 1, 2] as const)
    for (let i = 1; i <= 24; i++) {
      let s = create(attic, mode, i);
      const { path } = setup(s);
      for (const k of path) s = collect(s, k);
      expect(s.end).toBe("win");
    }
});
