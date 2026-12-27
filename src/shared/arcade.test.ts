import { it, expect } from "vitest";
import { create } from "../core/rules";
import { city, center, step as roll, type Skyline } from "../games/G35";
import { spiral, gap, step as fall, type Helix } from "../games/G36";
import { pond, crossing, hop, safeForward, step as frog, type Pond } from "../games/G37";
import { paint, stroke, type Paint } from "../games/G38";
import { lantern, flap, step as fly, type Night } from "../games/G39";
import { jumper, step as bounce, type Forest } from "../games/G40";
it("resets momentum after falls on all tracks", () => {
  for (let l = 1; l <= 12; l++) {
    const s = create(city, 1, l),
      d = s.data as Skyline;
    d.x = -20;
    d.vx = 2;
    d.vy = 2;
    roll(s, d, 0, 0);
    expect([d.vx, d.vy, d.penalty]).toEqual([0, 0, 180]);
  }
});
it("passes a single solid floor after three gaps", () => {
  const s = create(spiral, 1),
    d = s.data as Helix;
  d.chain = 3;
  d.angle = 1;
  d.y = -1;
  d.vy = 22;
  fall(s, d, 0);
  expect([d.floor, d.chain]).toEqual([1, 0]);
});
it("locks the frog mid hop and scores only forward progress", () => {
  const s = create(pond, 1),
    d = s.data as Pond;
  hop(d, -1, 0);
  hop(d, 0, 1);
  for (let i = 0; i < 10; i++) frog(s, d);
  expect([d.x, d.y, s.score]).toEqual([2, 0, 0]);
});
it("tests a whole stroke and removes each balloon once", () => {
  const s = create(paint, 1),
    d = s.data as Paint;
  d.balls = [50, 100, 150].map((x) => ({ x, y: 180, vx: 0, vy: 0, c: 1 }));
  expect(stroke(s, d, [10, 180], [240, 180])).toBe(3);
  expect(stroke(s, d, [10, 180], [240, 180])).toBe(0);
});
it("keeps the first impulse constant and never scores on contact", () => {
  const s = create(lantern, 1),
    d = s.data as Night;
  flap(d);
  flap(d);
  expect(d.vy).toBe(-3.6);
  d.gates[0].x = 56;
  d.y = 50;
  fly(s, d);
  expect(s.end).toBe("done");
  expect(s.score).toBe(0);
});
it("only bounces from above", () => {
  const s = create(jumper, 1),
    d = s.data as Forest;
  d.y = -2;
  d.v = 4;
  bounce(s, d, 0);
  expect(d.v).toBeCloseTo(3.76);
  d.v = -4;
  bounce(s, d, 0);
  expect(d.v).toBe(7.6);
});

it("starts all twenty towers on safe stone or a gap", () => {
  for (let level = 1; level <= 20; level++) {
    const s = create(spiral, 1, level),
      d = s.data as Helix;
    for (let f = 0; f < 25; f++) fall(s, d, 0);
    expect(s.end).toBeUndefined();
  }
});
it("predicts the frog's landing, including motion during flight", () => {
  for (let i = 0; i < 120; i++) {
    const s = create(pond, 1),
      d = s.data as Pond;
    d.frame = i;
    d.y = i % 3;
    const safe = safeForward(s, d);
    hop(d, 0, 1);
    for (let f = 0; f < 10; f++) frog(s, d);
    expect(!s.end).toBe(safe);
  }
});

const clamp = (x: number) => Math.max(-1, Math.min(1, x));
it("steers through all checkpoints on every skyline course", () => {
  for (const mode of [0, 1, 2] as const)
    for (let l = 1; l <= 12; l++) {
      const s = create(city, mode, l),
        d = s.data as Skyline;
      let x = 0;
      for (let f = 0; f < 3000 && !s.end; f++) {
        if (f % 6 === 0) x = clamp((center(l, d.y + d.vy * 12, f + 12) - d.x - d.vx * 10) / 14);
        roll(s, d, x, -0.62);
      }
      expect(s.end).toBe("win");
      expect(d.gate).toBe(5);
    }
});
it("can steer all the way down each tower without teleporting between gaps", () => {
  for (const mode of [0, 1, 2] as const)
    for (let l = 1; l <= 20; l++) {
      const s = create(spiral, mode, l),
        d = s.data as Helix;
      let x = 0;
      for (let f = 0; f < 6000 && !s.end; f++) {
        const a = d.angle + gap(s, d.floor + Number(d.chain >= 3));
        if (f % 3 === 0) x = clamp(-Math.atan2(Math.sin(a), Math.cos(a)) / 0.255);
        fall(s, d, x);
      }
      expect(s.end).toBe("win");
    }
});
it("leaves a second tap window for reaching the leaf after crossing the path", () => {
  const s = create(pond, 0),
    d = s.data as Pond;
  for (let f = 0; f < 3000 && !s.end && s.score < 60; f++) {
    if (f % 18 === 0 && crossing(s, d)) hop(d, 0, 1);
    frog(s, d);
  }
  expect(s.score).toBe(60);
});
