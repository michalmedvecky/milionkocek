import { useEffect, useState } from "react";
import { z } from "zod";
import { playerNumber, random, type Game, type Options, type Run } from "../../core/rules";
import { shades, symbols } from "../../shared/arena";
const xy = z.tuple([z.number(), z.number()]);
const schema = z.strictObject({
  pos: z.array(xy).min(2).max(4),
  results: z.array(z.int().min(0).max(3)).min(2).max(4),
  turn: z.int().min(0).max(3),
  moved: z.boolean(),
  trace: z.array(xy).max(500),
});
export type Tanks = z.infer<typeof schema>;
function walls(level: number) {
  return [
    [74 + level * 5, 54, 23, 58],
    [184 - level * 4, 186, 23, 58],
    [122, 130 + level * 2, 53, 16],
  ];
}
export function trace(d: Tanks, level: number, angle: number, power: number) {
  let [x, y] = d.pos[d.turn],
    dx = 2 * Math.cos(angle),
    dy = 2 * Math.sin(angle),
    bounces = 0;
  const path: [number, number][] = [[x, y]];
  for (let i = 0; i < Math.floor(power * 4); i++) {
    let nx = x + dx,
      ny = y + dy;
    let hitX = nx < 3 || nx > 297,
      hitY = ny < 3 || ny > 297;
    for (const [a, b, w, h] of walls(level))
      if (nx > a - 3 && nx < a + w + 3 && ny > b - 3 && ny < b + h + 3) {
        if (x <= a - 3 || x >= a + w + 3) hitX = true;
        else hitY = true;
      }
    if (hitX || hitY) {
      if (++bounces > 2) break;
      if (hitX) {
        dx *= -1;
        nx = x + dx;
      }
      if (hitY) {
        dy *= -1;
        ny = y + dy;
      }
    }
    x = nx;
    y = ny;
    path.push([x, y]);
    const victim = d.pos.findIndex(
      ([a, b], k) => d.results[k] > 0 && (i > 9 || k !== d.turn) && Math.hypot(a - x, b - y) <= 14,
    );
    if (victim >= 0) return { path, victim };
  }
  return { path, victim: -1 };
}
export function fire(s: Run, a: number, power: number) {
  const next = structuredClone(s),
    d = next.data as Tanks;
  const { path, victim } = trace(d, s.level, a, power);
  d.trace = path;
  if (victim >= 0) d.results[victim]--;
  next.score = d.results[0];
  do {
    d.turn = (d.turn + 1) % d.pos.length;
    next.steps++;
  } while (!d.results[d.turn] && next.steps < (s.event?.quick ? 6 : 12) * d.pos.length);
  d.moved = false;
  if (next.steps >= (s.event?.quick ? 6 : 12) * d.pos.length || d.results.filter(Boolean).length <= 1) {
    const best = Math.max(...d.results);
    next.end =
      d.results.filter((x) => x === best).length > 1
        ? "draw"
        : s.players === 1
          ? best === d.results[0]
            ? "win"
            : "loss"
          : "done";
    next.winner = d.results.join(" – ");
  }
  return next;
}
export function counterShot(run: Run) {
  const s = structuredClone(run),
    d = s.data as Tanks;
  const [x, y] = d.pos[d.turn],
    [a, b] = d.pos[0];
  const offset = random(s, 360);
  let angle = Math.atan2(b - y, a - x);
  // A blocked shot can open up after one legal move. Use the same collisions as the preview.
  const moves = [
    [0, 0],
    [-30, 0],
    [0, -30],
    [30, 0],
    [0, 30],
  ].filter(([dx, dy]) => allowed(d, s.level, x + dx, y + dy));
  const fallback = moves[random(s, moves.length)];
  search: for (const [dx, dy] of moves) {
    d.pos[d.turn] = [x + dx, y + dy];
    for (let i = 0; i <= 180; i++) {
      const candidate = i === 0 ? Math.atan2(b - y - dy, a - x - dx) : ((offset + i * 2) * Math.PI) / 180;
      if (trace(d, s.level, candidate, 75).victim === 0) {
        angle = candidate;
        break search;
      }
    }
    d.pos[d.turn] = [x + fallback[0], y + fallback[1]];
  }
  const drift = (random(s, 101) - 50) * [0.002, 0.0012, 0.0008][s.mode];
  return fire(s, angle + drift, 75);
}
function allowed(d: Tanks, level: number, a: number, b: number) {
  return (
    a >= 15 &&
    b >= 15 &&
    a <= 285 &&
    b <= 285 &&
    !walls(level).some(([x, y, w, h]) => a > x - 15 && a < x + w + 15 && b > y - 15 && b < y + h + 15) &&
    !d.pos.some(([x, y], i) => i !== d.turn && Math.hypot(x - a, y - b) < 30)
  );
}
function Board({ run, t, paused, change }: Options) {
  const d = run.data as Tanks,
    [x, y] = d.pos[d.turn],
    bot = d.turn >= run.players;
  const [angle, aim] = useState(0.75),
    [power, set] = useState(65);
  useEffect(() => {
    if (!bot || paused) return;
    const token = setTimeout(() => {
      change(counterShot(run));
    }, 700);
    return () => clearTimeout(token);
  }, [bot, paused, run, change]);
  function drag(e: React.PointerEvent<SVGSVGElement>) {
    if (!e.buttons || !e.isPrimary || bot) return;
    const r = e.currentTarget.getBoundingClientRect(),
      a = ((e.clientX - r.left) * 300) / r.width - x,
      b = ((e.clientY - r.top) * 300) / r.height - y;
    if (Math.hypot(a, b) < 5) return;
    aim(Math.atan2(b, a));
    set(Math.min(100, Math.max(20, Math.round(Math.hypot(a, b) / 2))));
  }
  function canMove(dx: number, dy: number) {
    return allowed(d, run.level, x + dx, y + dy);
  }
  function move(dx: number, dy: number) {
    if (!canMove(dx, dy)) return;
    const a = x + dx,
      b = y + dy;
    const next = structuredClone(run),
      v = next.data as Tanks;
    v.pos[v.turn] = [a, b];
    v.moved = true;
    change(next);
  }
  const shot = trace(d, run.level, angle, power);
  return (
    <>
      <p>
        {run.event && t("Hráč ", "Player ") + playerNumber(run, d.turn)}{" "}
        {bot
          ? t("Soupeř míří", "Bot aiming")
          : run.mode !== 2 && shot.victim === d.turn
            ? t("Pozor na vlastní tank!", "Self-hit!")
            : run.players === 1
              ? t("Miř na ▲", "Aim for ▲")
              : symbols[d.turn]}{" "}
        · {d.results.join(" – ")} · {Math.floor(run.steps / d.pos.length) + 1}/{run.event?.quick ? 6 : 12}
      </p>
      <svg
        role="img"
        aria-label={t("Aréna", "Arena")}
        className="tankmap"
        viewBox="0 0 300 300"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e);
        }}
      >
        {walls(run.level).map(([x, y, w, h], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect width={w} height={h} rx="3" fill="#b66c43" stroke="#192a29" strokeWidth={2} />
            <path d={`M5 5 L${w - 5} ${h - 5} M5 ${h - 5} L${w - 5} 5`} stroke="#efb73b" strokeWidth={2.5} />
          </g>
        ))}
        <polyline fill="none" stroke="#a4563f" strokeDasharray="2 5" points={d.trace.join(" ")} />
        {!bot && (
          <polyline
            fill="none"
            stroke="#173670"
            strokeWidth="2"
            strokeDasharray="5 3"
            points={shot.path.slice(0, run.mode === 0 ? 180 : 32).join(" ")}
          />
        )}
        {d.pos.map(
          ([x, y], i) =>
            d.results[i] > 0 && (
              <g key={i} transform={`translate(${x} ${y})`}>
                {d.turn === i && (
                  <circle r="21" fill="none" stroke="#fff1cd" strokeWidth={3} strokeDasharray="5 3" />
                )}
                <path d="M-14 -14H14V-8H-14ZM-14 8H14V14H-14Z" fill="#192a29" />
                <path d="M-14 0L-8 -11H10L14 0L10 11H-8Z" fill={shades[i]} stroke="#192a29" />
                <path d="M-10 -11H11M-10 11H11" stroke="#fff1cd" strokeWidth={3} strokeDasharray="3 3" />
                <text textAnchor="middle" fill="white" y="5">
                  {symbols[i]}
                </text>
                {i === d.turn && (
                  <path
                    d="M9 0H24"
                    stroke={shades[i]}
                    strokeWidth="6"
                    transform={`rotate(${(angle * 180) / Math.PI})`}
                  />
                )}
              </g>
            ),
        )}
      </svg>
      <label>
        {t("Směr", "Angle")}
        <input
          type="range"
          min={-3.15}
          max={3.15}
          disabled={bot}
          step=".01"
          value={angle}
          onChange={(e) => aim(+e.target.value)}
        />
      </label>
      <label>
        {t("Síla", "Power")}
        <input
          type="range"
          min={20}
          max={100}
          disabled={bot}
          value={power}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <div className="choices">
        {[
          [0, -30],
          [-30, 0],
          [30, 0],
          [0, 30],
        ].map(([x, y], i) => (
          <button key={i} disabled={bot || d.moved || !canMove(x, y)} onClick={() => move(x, y)}>
            {"↑←→↓"[i]}
          </button>
        ))}
      </div>
      <button disabled={bot} className="primary" onClick={() => change(fire(run, angle, power))}>
        {t("Vystřelit", "Fire")} · {power}%
      </button>
    </>
  );
}
export const tanks: Game = {
  id: "G22",
  title: ["Papírové tanky", "Paper Tanks"],
  max: 4,
  levels: 6,
  cats: [4, 3],
  goal: [
    "Připrav soupeře o štíty. Po 12 kolech vyhrává tank, kterému jich zbývá nejvíc.",
    "Keep the most shields after 12 rounds. Shots bounce twice and can hit you.",
  ],
  hint: [
    "Táhni od tanku směrem k cíli a klepni na Vystřelit. Pozor, odražená střela může zasáhnout i tebe.",
    "Drag from the tank to aim and set power. Move once and confirm.",
  ],
  easy: ["Před výstřelem uvidíš delší část dráhy střely.", "Longer aim preview."],
  hard: ["Soupeř míří přesněji.", "More accurate bot."],
  init: (s) => ({
    pos: [
      [32, 32],
      [268, 268],
      [268, 32],
      [32, 268],
    ].slice(0, Math.max(2, s.players)),
    turn: 0,
    results: Array(Math.max(2, s.players)).fill(3),
    moved: false,
    trace: [],
  }),
  valid: (d, s) => {
    const a = schema.safeParse(d);
    return (
      a.success &&
      a.data.pos.length === Math.max(2, s.players) &&
      a.data.turn < a.data.pos.length &&
      a.data.results.length === a.data.pos.length
    );
  },
  Board,
};
