import { it, expect } from "vitest";
import { create } from "../core/rules";
import { snakes, advance, turn, type Field } from "../games/G18";
import { signal, step as react, type Reaction } from "../games/G08";
import { flags, steer, enclose, move, type Islands } from "../games/G19";
import { port, step, absorb, type Port } from "../games/G20";
it("forbids reversals and resolves simultaneous head collisions", () => {
  const s = create(snakes, 1, 1, 2),
    d = s.data as Field;
  d.snakes[0].body = [32, 33, 34];
  d.snakes[1].body = [34, 35, 36];
  turn(d, 0, 2, true);
  expect(d.snakes[0].next).toBe(0);
  advance(s, d);
  expect(s.end).toBe("draw");
});
it("floods from outside and preserves bases", () => {
  const map = Array(768).fill(-1);
  expect(enclose(map, 0, [0, 1, 2, 34, 66, 65, 64, 32])).toContain(33);
  const s = create(flags, 1),
    d = s.data as Islands;
  for (let i = 0; i < 450; i++) {
    d.frame += 12;
    move(s, d);
  }
  expect(s.end).toBeDefined();
  expect(d.map[132]).toBe(0);
});
it("shares tied parcels, rejects partial coverage and ends", () => {
  const s = create(port, 1),
    d = s.data as Port;
  d.p[1].x = d.p[1].y = 30;
  d.items = [
    { x: 30, y: 30, r: 5 },
    { x: 44, y: 30, r: 5 },
  ];
  absorb(d);
  expect(d.p[0].points).toBeCloseTo((25 * Math.PI) / 2);
  expect(d.items).toHaveLength(1);
  d.frame = 7199;
  step(s, d, 0, 0);
  expect(s.end).toBeDefined();
});

it("keeps both corners of a fast U turn on separate snake ticks", () => {
  const s = create(snakes, 1, 1, 2),
    d = s.data as Field;
  turn(d, 0, 1, true);
  turn(d, 0, 2, true);
  turn(d, 0, 3, true);
  advance(s, d);
  expect(d.snakes[0].dir).toBe(1);
  advance(s, d);
  expect(d.snakes[0].dir).toBe(2);
});

it("doesn't double back into an island trail on two quick left turns", () => {
  const s = create(flags, 1, 1, 2),
    d = s.data as Islands,
    p = d.p[0];
  p.pos = 330;
  p.trail = [329, 330];
  steer(p, -1);
  steer(p, -1);
  move(s, d);
  expect(p.pos).toBe(298);
  move(s, d);
  expect(p.pos).toBe(297);
});
it("counts a reaction on the opening frame", () => {
  const s = create(signal, 1),
    d = s.data as Reaction;
  d.round = 5;
  d.rest = 1;
  d.history = [0];
  react(s, d);
  expect([s.end, s.winner]).toEqual(["done", "0 ms"]);
});
