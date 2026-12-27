import { it, expect } from "vitest";
import { create } from "../core/rules";
import { workshop, take, type Workshop } from "../games/G13";
import { rhythm, step, press, type Song } from "../games/G15";
import { step as run, forest, type Road } from "../games/G16";
import { snakes, tick, type Field } from "../games/G18";
import { flags, move, type Islands } from "../games/G19";
import { port, step as fly, type Port } from "../games/G20";
import { rope, tug, step as pull, type Rope } from "../games/G21";
import { tanks, fire, counterShot, type Tanks } from "../games/G22";

it("carries a fourth stored bolt to its own box", () => {
  let s = create(workshop, 1);
  s.data = { stacks: [[2, 2, 3, 3, 3, 1]], held: [2, 2, 2, 2], filled: 2, order: [1, 2, 3, 2], past: [] };
  s = take(s, 0);
  expect((s.data as Workshop).held).toEqual([2]);
  for (let i = 0; i < 5; i++) s = take(s, 0);
  expect(workshop.valid(s.data, s)).toBe(true);
  expect(s.end).toBe("win");
});
it("can play all six songs including holds and chords", () => {
  for (const mode of [0, 1, 2] as const)
    for (let l = 1; l <= 6; l++) {
      const s = create(rhythm, mode, l),
        d = s.data as Song;
      let i = 0;
      for (let f = 0; !s.end && f < 5000; f++) {
        while (d.notes[i]?.at <= d.ms) press(d, s, d.notes[i++].lane, true);
        step(s, d);
      }
      expect(s.end).toBe("done");
      expect(s.score).toBe(100 * d.notes.length);
    }
});
it("keeps all letters reachable through changing gaps at top speed", () => {
  const s = create(forest, 2, 1, 1, 56),
    d = s.data as Road;
  while (!s.end && d.letters < 100) {
    if (d.rows[0].at - d.distance < 4) d.lane += Math.sign(d.rows[0].safe - d.lane);
    run(s, d);
  }
  expect(d.letters).toBe(100);
  d.lane = (d.rows[0].safe + 1) % 3;
  for (let f = 0; f < 130 && !s.end; f++) run(s, d);
  expect(s.end).toBe("done");
});
it("allows a full interval after the fifth bite", () => {
  const s = create(snakes, 1),
    d = s.data as Field;
  d.snakes[0].body = [110, 109, 108, 107, 106, 105, 104];
  d.food = 111;
  d.frame = 108;
  for (let f = 0; f < 22; f++) tick(s, d);
  expect(d.snakes[0].body[0]).toBe(111);
  tick(s, d);
  expect(d.snakes[0].body[0]).toBe(112);
});
it("lets a rival pause on its own trail", () => {
  const s = create(flags, 0),
    d = s.data as Islands;
  for (let i = 0; i < 3; i++) move(s, d);
  expect(d.p[1].trail).toHaveLength(1);
});
it("keeps shipping parcels until timeout, except in free play", () => {
  for (const mode of [0, 1] as const) {
    const s = create(port, mode),
      d = s.data as Port;
    d.items = [{ x: 30, y: 30, r: 5 }];
    fly(s, d, 0, 0);
    expect(Boolean(s.end)).toBe(mode === 0);
    if (mode) expect(d.items.length).toBeGreaterThan(5);
  }
});
it("scores only once per beat and plays two rounds", () => {
  const s = create(rope, 2, 1, 2),
    d = s.data as Rope;
  for (let f = 0; !s.end && f < 2000; f++) {
    tug(s, d, 0);
    pull(s, d);
    if (f === 11) expect(d.pull).toBe(-1);
  }
  expect(s.winner).toBe("2 – 0");
});
it("finds a bank shot against an idle tank on every map", () => {
  for (let l = 1; l <= 6; l++) {
    let s = create(tanks, 2, l, 1, 83);
    while (!s.end && s.steps < 24) s = (s.data as Tanks).turn ? counterShot(s) : fire(s, 0, 20);
    expect(s.end).toBeDefined();
    expect((s.data as Tanks).results[0]).toBeLessThan(3);
  }
});
