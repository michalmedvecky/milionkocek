import { it, expect } from "vitest";
import { create, type Mode } from "../../core/rules";
import { type Race, track, step, race, raceBest } from "./index";
function lap(level: number, mode: Mode, steering: boolean) {
  const run = create(race, mode, level),
    road = track(level);
  const d = run.data as Race,
    car = d.cars[0];
  const input = Array.from({ length: 4 }, () => ({ l: false, r: false }));
  let recoveries = 0;
  while (!run.end && d.frame < 6500) {
    if (steering && d.frame % 6 === 0) {
      const [x, y] = road[(car.gate + 1) % 36];
      const aim = Math.atan2(y - car.y, x - car.x) - car.angle;
      const turn = Math.atan2(Math.sin(aim), Math.cos(aim));
      input[0] = { l: turn < -0.18, r: turn > 0.18 };
    }
    const before = [car.x, car.y];
    step(run, d, road, input);
    if (Math.hypot(car.x - before[0], car.y - before[1]) > 3) recoveries++;
  }
  return { run, d, car, recoveries };
}
it("can steer all six circuits on a tenth-second rhythm and beat an unattended car", () => {
  for (const level of [1, 2, 3, 4, 5, 6]) {
    for (const mode of [0, 1, 2] as const) {
      const { run, d, car, recoveries } = lap(level, mode, true);
      const idle = lap(level, mode, false);
      expect(recoveries).toBe(0);
      expect(idle.run.end).toBeUndefined();
      expect(idle.car.idle).toBe(150);
      expect(d.cars.slice(1).every((bot) => bot.gate > 70)).toBe(true);
      expect(run.end).toBe("done");
      expect(car.gate).toBe(108);
      expect(run.winner).toContain(raceBest(run.score));
      expect(car.time).toBeLessThan(idle.d.frame);
    }
  }
});
it("brakes while steering and releases without losing the held direction", () => {
  const run = create(race, 0),
    d = run.data as Race,
    road = track(1);
  const c = d.cars[0],
    initial = { ...c };
  step(run, d, road, [{ l: false, r: true, brake: true }]);
  expect(Math.hypot(c.x - initial.x, c.y - initial.y)).toBeLessThan(0.2);
  expect(c.angle).toBeGreaterThan(initial.angle);
  const braking = { ...c };
  step(run, d, road, [{ l: false, r: true, brake: false }]);
  expect(Math.hypot(c.x - braking.x, c.y - braking.y)).toBeGreaterThan(0.8);
  expect(c.angle).toBeGreaterThan(braking.angle);
});
