import { it, expect } from "vitest";
import { Chess } from "chess.js";
import { create } from "../core/rules";
import { games } from "../games";
import { scenes } from "../app/scenes";
import { crosses } from "../games/G26";
import { aim, ships } from "../games/G28";
import { four } from "../games/G27";
import { circus, move, type Ring } from "../games/G30";
import { chess, chessReply } from "../games/G49";
import { quiz, question, arithmetic } from "../games/G50";
import { lastLight } from "../games/G53";
import { step, type Island } from "./island";
import { bot, place, line, type Lines } from "./line";

it("has a three-stage illustrated lesson for every game", () => {
  expect(Object.keys(scenes)).toEqual(games.map((g) => g.id));
  for (const game of games) for (const t of [0, 0.18, 0.55, 0.94, 1]) expect(scenes[game.id](t)).toBeTruthy();
});
it("blocks an open three before it becomes an unstoppable four", () => {
  for (const mode of [1, 2] as const) {
    const s = create(crosses, mode, 1, 1, 808);
    const d = s.data as Lines;
    d.turn = 2;
    const center = mode === 1 ? 44 : 112;
    for (const i of [center - 1, center, center + 1]) d.cells[i] = 1;
    const reply = bot(s).data as Lines;
    expect([center - 2, center + 2]).toContain(reply.moves?.[0]);
    expect(d.cells.filter(Boolean)).toHaveLength(3);
  }
});
it("wins across a gap, blocks diagonals and never wraps across an edge", () => {
  const s = create(crosses, 1);
  const d = s.data as Lines;
  for (const i of [9, 18, 36, 45]) d.cells[i] = 1;
  d.turn = 2;
  expect((bot(s).data as Lines).moves).toEqual([27]);
  for (const i of [0, 11, 33, 44]) d.cells[i] = 2;
  const won = bot(s);
  expect(won.end).toBe("loss");
  expect((won.data as Lines).moves).toEqual([22]);
  expect(line([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 10, 10, 1).length).toBeLessThan(3);
  expect(place(s, -1)).toBe(s);
  expect(place(s, 100)).toBe(s);
});
it("stops a vertical four and avoids handing over the winning cell", () => {
  for (const mode of [1, 2] as const) {
    const s = create(four, mode, 1, 1, 165);
    const d = s.data as Lines;
    d.turn = 2;
    for (const i of [35, 28, 21]) d.cells[i] = 1;
    expect((bot(s).data as Lines).moves).toEqual([14]);
    d.cells.fill(0);
    for (const i of [28, 29, 30]) d.cells[i] = 1;
    for (const i of [35, 36, 37]) d.cells[i] = (i % 2) + 1;
    expect((bot(s).data as Lines).moves).not.toEqual([38]);
  }
});
it("can continue legacy games without move history", () => {
  const s = create(crosses, 1);
  delete (s.data as Lines).moves;
  expect(crosses.valid(s.data, s)).toBe(true);
  expect((place(s, 54).data as Lines).moves).toEqual([54]);
});
it("takes mate and defends against a one-move mate in challenge chess", () => {
  const s = create(chess, 2);
  const g = new Chess();
  for (const m of ["f3", "e5", "g4"]) g.move(m);
  expect(chessReply(g, s)).toBe("Qh4#");
  const attack = new Chess();
  for (const m of ["e4", "e5", "Bc4", "Nc6", "Qh5"]) attack.move(m);
  attack.move(chessReply(attack, s));
  expect(attack.moves()).not.toContain("Qxf7#");
});
it("gives everyone time to react to the first sweep and the island opening", () => {
  const pads = Array.from({ length: 4 }, () => ({ x: 0, y: 0, dash: false }));
  for (const mode of [0, 1, 2] as const) {
    const s = create(circus, mode, 1, 4),
      d = s.data as Ring;
    for (let i = 0; i < 80; i++) move(s, d, pads);
    expect(d.p.every((p) => !p.out)).toBe(true);
    for (let i = 0; i < 95; i++) move(s, d, pads);
    expect(d.p.some((p) => p.out)).toBe(true);
    const battle = create(lastLight, mode, 1, 1, 72),
      island = battle.data as Island;
    for (let i = 0; i < 120; i++) step(battle, island, pads, false, false);
    expect(island.p.every((p) => p.life === 5)).toBe(true);
    for (let i = 0; i < 90; i++) step(battle, island, pads, false, false);
    expect(island.p[0].life).toBeGreaterThanOrEqual(2);
  }
});
it("provides 30 different maths problems and four distinct answers at each difficulty", () => {
  const cs = (v: string) => v;
  for (const mode of [0, 1, 2] as const) {
    const prompts = new Set();
    const s = create(quiz, mode);
    for (let k = 0; k < 30; k++) {
      const problem = question(s, k, cs);
      prompts.add(problem.prompt);
      expect(new Set(problem.options.map(problem.label)).size).toBe(4);
      expect(Number(problem.label(problem.index))).toBe(arithmetic(k, mode, cs).answer);
    }
    expect(prompts.size).toBe(30);
  }
  expect([0, 1, 2, 3, 4].map((k) => arithmetic(k, 2, cs).answer)).toEqual([2, 9, 48, 25, 18]);
});
it("hunts along a pair of hits and ignores sunk ships without knowing hidden positions", () => {
  const s = create(ships, 2, 1, 1, 510);
  expect([17, 20]).toContain(aim(s, [18, 19], [18, 19], []));
  expect(aim(s, [17, 18, 19], [18, 19], [])).toBe(20);
  const fired = Array.from({ length: 64 }, (_, i) => i).filter((i) => i !== 39);
  expect(aim(s, fired, [18, 19], [[18, 19]])).toBe(39);
});
