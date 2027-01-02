import { expect, it } from "vitest";
import { create } from "../core/rules";
import { backup, profile, restore, slot } from "../storage";
import { springs } from "../games/G51";
import { lastLight } from "../games/G53";
import { step as play, clear, type Island } from "./island";
import { castles, step as war, deploy, type War } from "../games/G52";
import { collection, museum, proceed, type Secret } from "../games/G54";
import { relay, course, step as race, type Race } from "../games/G55";
import { orchard, targets, plan, plantAt, waves, step as grow, type Orchard } from "../games/G56";
import { design, edit, walk, verified } from "../games/G57";
import { crateHint, beacon, earn, interact, type Journey } from "../games/G58";
const pads = () => Array.from({ length: 4 }, () => ({ x: 0, y: 0, dash: false }));
it("rocks block a shot and a drop only counts once", () => {
  expect(clear({ x: 0, y: 0 }, { x: 70, y: 0 }, [{ x: 35, y: 1 }])).toBe(false);
  const s = create(springs, 1, 1, 1, 123),
    d = s.data as Island;
  Object.assign(d.p[0], { x: 25, y: 160, load: 1 });
  for (let i = 0; i < 2; i++) play(s, d, pads(), false, false);
  expect(d.points[0]).toBe(1);
  d.p[0].life = 0;
  d.p[0].rest = 180;
  for (let i = 0; i < 180; i++) play(s, d, pads(), false, false);
  expect(d.p[0].life).toBe(3);
  d.points[0] = 10;
  play(s, d, pads(), false, false);
  expect(s.end).toBe("win");
});
it("prevents overspend and scores simultaneous fort collapse as draw", () => {
  const s = create(castles, 1, 1, 2),
    d = s.data as War;
  d.selected = [5, 5];
  deploy(d, 0, 0);
  deploy(d, 0, 0);
  deploy(d, 1, 0);
  expect(d.energy).toEqual([0, 0]);
  expect(d.army.length).toBe(2);
  d.hp = [0, 0, 1, 0, 0, 1];
  d.army[0].y = 15;
  d.army[1].y = 285;
  war(s, d);
  expect(s.end).toBe("draw");
});
it("charges a barrier once, expires it and ends by shields", () => {
  const s = create(lastLight, 1, 1, 1, 123),
    d = s.data as Island;
  d.items = [];
  Object.assign(d.p[0], { load: 2, x: 160, y: 160 });
  play(s, d, pads(), false, true);
  expect(d.p[0].load).toBe(0);
  expect(d.walls.length).toBe(5);
  d.walls[4].left = 1;
  d.frame = 8999;
  d.p.slice(1).forEach((p) => {
    p.life = 2;
  });
  play(s, d, pads(), false, true);
  expect(d.walls.length).toBe(4);
  expect(s.end).toBe("win");
});
const cs = (x: string) => x;
it("keeps roles out of backups and erases votes after a second tie", () => {
  for (const a of collection) {
    expect(a[4]).toHaveLength(8);
    expect(a[2].split(" ")).toHaveLength(8);
    expect(a[3].split(" ")).toHaveLength(8);
  }
  let s = create(museum, 1, 1, 3);
  const p = profile("Test");
  p.saves[slot(s)] = s;
  expect(() => restore(backup(p))).toThrow();
  for (let i = 0; i < 9; i++) s = proceed(s, cs);
  expect(proceed(s, cs, 0)).toBe(s);
  for (const i of [1, 2, 0]) s = proceed(s, cs, i);
  expect((s.data as Secret).again).toBe(true);
  for (const i of [1, 2, 0]) s = proceed(s, cs, i);
  expect(s.winner).toContain("pátrač");
  expect(s.data).toBeNull();
});
it("gives a caught detective four distinct choices", () => {
  let s = create(museum, 1, 1, 3);
  for (let i = 0; i < 9; i++) s = proceed(s, cs);
  const { spy, secret } = s.data as Secret;
  for (let i = 0; i < 3; i++) s = proceed(s, cs, i === spy ? (spy + 1) % 3 : spy);
  expect(new Set((s.data as Secret).answers).size).toBe(4);
  expect(proceed(s, cs, secret).winner).toContain("pátrač");
});
it("keeps checkpoints away from gates, resolves three heats and four time trials", () => {
  const ids = new Set<string>();
  for (let i = 1; i <= 6; i++) {
    const track = course(i, 0);
    ids.add(JSON.stringify(track));
    expect(track.every((b) => [0, 115, 265].every((k) => Math.abs(k - b.y) >= 15))).toBe(true);
  }
  expect(ids.size).toBe(6);
  const s = create(relay, 0, 1, 4),
    d = s.data as Race;
  for (let i = 0; i < 12; i++) {
    d.frame = 5399;
    d.ready = true;
    race(s, d, pads());
  }
  expect(s.end).toBeDefined();
  expect(d.heat).toBe(3);
});
it("waits for the last cloud on every orchard map and respects water and occupied cells", () => {
  for (let l = 1; l <= 15; l++) {
    const s = create(orchard, 1, l),
      d = s.data as Orchard;
    plantAt(d, 0);
    plantAt(d, 0);
    expect(d.water).toBe(50);
    d.tool = 3;
    plantAt(d, 5);
    expect(d.plants[5]).toBeNull();
    d.planning = false;
    d.wave = waves(s);
    d.sent = plan(s, d.wave).length;
    d.clouds = [{ x: 6, lane: 1, kind: 0, slow: 0, life: 1 }];
    grow(s, d);
    expect(s.end).toBeUndefined();
    d.clouds[0].life = 0;
    grow(s, d);
    expect(s.end).toBe("win");
  }
});
it("requires keys, replays proof and invalidates only new edits", () => {
  for (let n = 8; n <= 24; n++) {
    const d = design(n);
    d.tool = 4;
    edit(d, n);
    d.tool = 5;
    edit(d, 1);
    d.testing = true;
    walk(d, 1);
    expect(d.at).toBe(0);
    walk(d, n);
    walk(d, 0);
    for (let i = 1; i < n; i++) walk(d, i);
    for (let i = 1; i < n; i++) walk(d, i * n + n - 1);
    expect(verified(d)).toBe(true);
    const old = structuredClone(d);
    d.tool = 3;
    edit(d, 2);
    expect(verified(d)).toBe(false);
    expect(verified(old)).toBe(true);
  }
});
it("lights the beacon once for each of the six island orders", () => {
  for (const order of ["012", "021", "102", "120", "201", "210"]) {
    const d = create(beacon, 1).data as Journey;
    for (const l of order) {
      d.island = Number(l);
      for (const i of [40, 36]) interact(d, i);
      d.quest[2 * d.island] = d.quest[2 * d.island + 1] = 2;
      for (const i of [
        [22, 23, 24],
        [17, 31],
        [23, 24, 25],
      ][d.island])
        interact(d, i);
      expect(earn(d)).toBe(true);
      expect(earn(d)).toBe(false);
    }
    expect(d.lens.every(Boolean)).toBe(true);
  }
});

it("leads the player back to the target after a misplaced crate push", () => {
  const d = create(beacon, 1).data as Journey;
  interact(d, 30);
  interact(d, 23);
  expect(d.box).toBe(16);
  for (let n = 0; n < 12 && d.box !== 25; n++) interact(d, crateHint(d.box, d.at));
  expect(d.box).toBe(25);
});

it("starts all eight island players clear of cover and shares an exact tie", () => {
  for (let l = 1; l <= 3; l++) {
    const s = create(lastLight, 1, l, 1, 42),
      d = s.data as Island;
    for (const p of d.p) expect(clear(p, p, d.walls, 25)).toBe(true);
    d.frame = 8999;
    d.items = [];
    for (const p of d.p) Object.assign(p, { x: 160, y: 160, shield: 100, life: 5 });
    play(s, d, pads(), false, false);
    expect(s.end).toBe("draw");
  }
});
it("can defend and counter on both bridges on every map", () => {
  for (const mode of [0, 1, 2] as const)
    for (let l = 1; l <= 3; l++) {
      const s = create(castles, mode, l, 1, 42),
        d = s.data as War;
      while (!s.end && d.frame < 10800) {
        if (d.frame % 30 === 0) {
          const threat = d.army.filter((a) => a.side === 1).sort((a, b) => b.y - a.y)[0];
          d.selected[0] = threat && threat.y > 178 ? 1 : 4;
          deploy(d, 0, threat?.lane ?? 0);
        }
        war(s, d);
      }
      expect(s.end).toBe("win");
    }
});
it("can clear the red gates by steering through them in challenge heats", () => {
  for (let l = 1; l <= 6; l++) {
    const s = create(relay, 2, l),
      d = s.data as Race;
    const controls = pads();
    for (let f = 0; !s.end && f < 17000; f++) {
      d.ready = true;
      const p = d.p[0],
        obstacles = course(l, d.heat);
      const gate = obstacles.find((b) => b.y > p.distance && b.type === 1);
      controls[0].x = gate ? Math.sign(gate.x - p.x) : 0;
      controls[0].dash = obstacles.some((b) => b.y > p.distance && b.y - p.distance < 6);
      race(s, d, controls);
    }
    expect(s.score).toBe(24);
    expect(s.end).toBe("win");
  }
});
it("survives all 45 orchard campaigns with a mixed defence", () => {
  for (const mode of [0, 1, 2] as const)
    for (let level = 1; level <= 15; level++) {
      const s = create(orchard, mode, level),
        d = s.data as Orchard;
      for (let f = 0; !s.end && f < 70000; f++) {
        if (d.planning || f % 90 === 0) {
          const lanes = plan(s, d.wave).map((e) => e.lane);
          for (const [x, kind] of [
            [0, 0],
            [1, 1],
            [2, 2],
            [3, 1],
            [5, 3],
            [4, 1],
          ]) {
            d.tool = kind;
            for (const lane of kind === 0 ? lanes.slice(-2).reverse() : lanes) plantAt(d, lane * 7 + x);
          }
          d.planning = false;
        }
        grow(s, d);
      }
      expect(s.end, `mode ${mode}, orchard ${level}`).toBe("win");
      expect(d.wave).toBe(waves(s));
    }
}, 15000);
it("guides the longer crate path around a corner", () => {
  const d = create(beacon, 2).data as Journey;
  expect(d.box).toBe(16);
  for (let i = 0; i < 16 && d.box !== 25; i++) interact(d, crateHint(d.box, d.at));
  expect(d.box).toBe(25);
});
it("finishes the first orchard by following the marked spots and only refunds unplayed plants", () => {
  for (const mode of [0, 1, 2] as const) {
    const s = create(orchard, mode),
      d = s.data as Orchard;
    expect(targets(s, d)).toEqual([7, 28]);
    plantAt(d, 0);
    d.tool = 4;
    plantAt(d, 0);
    expect(d.water).toBe(100);
    d.tool = 1;
    for (let f = 0; f < 5000 && !s.end; f++) {
      if (d.planning) {
        for (const i of targets(s, d)) plantAt(d, i);
        expect(targets(s, d)).toEqual([]);
        d.planning = false;
      }
      grow(s, d);
    }
    expect(s.end).toBe("win");
    expect(d.breaches).toBe(0);
    const water = d.water;
    d.planning = true;
    d.tool = 4;
    plantAt(d, 7);
    expect(d.water).toBe(water);
  }
});
