import { useRef, useState } from "react";
import { z } from "zod";
import { useLive } from "../../shared/live";
import { shades } from "../../shared/arena";
import { playerNumber, type Run, type Game, type Options } from "../../core/rules";
const ball = z.strictObject({
  x: z.number(),
  y: z.number(),
  vx: z.number(),
  vy: z.number(),
  ox: z.number(),
  oy: z.number(),
  shots: z.int(),
  done: z.boolean(),
});
const schema = z.strictObject({
  balls: z.array(ball).max(4),
  turn: z.int(),
  hole: z.int(),
  results: z.array(z.int()).max(4),
  rolling: z.boolean(),
});
export type Golf = z.infer<typeof schema>;
function spawn() {
  return { x: 140, y: 318, ox: 140, oy: 318, vx: 0, vy: 0, shots: 0, done: false };
}
export function course(n: number) {
  return {
    x: 60 + ((n * 73) % 165),
    y: 36 + ((n * 13) % 47),
    water: 30 + ((n * 43) % 168),
    wall: 45 + ((n * 49) % 135),
  };
}
export function strike(d: Golf, x: number, y: number) {
  const v = d.balls[d.turn],
    l = Math.hypot(x, y);
  if (d.rolling || l < 6) return;
  v.ox = v.x;
  v.oy = v.y;
  v.shots++;
  d.rolling = true;
  v.vx = x / Math.max(14, l / 8);
  v.vy = y / Math.max(14, l / 8);
}
export function step(s: Run, d: Golf) {
  if (!d.rolling) return;
  const b = d.balls[d.turn],
    h = course(d.hole);
  b.x += b.vx;
  b.y += b.vy;
  b.vx *= 0.981;
  b.vy *= 0.981;
  if (b.x < 7 || b.x > 273) {
    b.x = Math.max(7, Math.min(273, b.x));
    b.vx *= -0.85;
  }
  if (b.y < 7 || b.y > 353) {
    b.y = Math.max(7, Math.min(353, b.y));
    b.vy *= -0.85;
  }
  if (b.x > h.wall - 7 && b.x < h.wall + 64 && b.y > 122 && b.y < 146) {
    b.y = b.vy > 0 ? 122 : 146;
    b.vy *= -0.8;
  }
  const speed = Math.hypot(b.vx, b.vy);
  if (Math.hypot(h.x - b.x, h.y - b.y) < 13 && speed < 2.1) b.done = true;
  else if (Math.hypot(h.water - b.x, 213 - b.y) < 26) {
    b.x = b.ox;
    b.y = b.oy;
    b.shots++;
  } else if (speed > 0.14) return;
  d.rolling = false;
  b.vx = b.vy = 0;
  s.steps++;
  if (!b.done && b.shots >= 8) {
    b.done = true;
    b.shots = 9;
  }
  if (b.done) d.results[d.turn] -= b.shots;
  if (d.balls.every((v) => v.done)) {
    d.hole++;
    d.turn = 0;
    if (s.event?.quick || d.hole >= [3, 6, 9][s.mode] * s.level) {
      s.end = d.results.filter((v) => v === Math.max(...d.results)).length > 1 ? "draw" : "done";
      s.winner = d.results.map((v) => -v).join(" – ");
      s.score = 100 + d.results[0];
      return;
    }
    d.balls = d.balls.map(spawn);
  } else
    do {
      d.turn = (d.turn + 1) % s.players;
    } while (d.balls[d.turn].done);
}
function Board(o: Options) {
  const { d, act } = useLive<Golf>(o, step),
    h = course(d.hole),
    b = d.balls[d.turn];
  const [aim, draw] = useState<number[]>(),
    drag = useRef<number[] | undefined>(undefined);
  function point(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const [ox, oy] = drag.current ?? [0, 0];
    return [ox + ((e.clientX - r.left) * 280) / r.width, oy + ((e.clientY - r.top) * 360) / r.height];
  }
  return (
    <>
      <p>
        {o.t("Jamka ", "Hole ")}
        {(d.hole % [3, 6, 9][o.run.mode]) + 1} · {o.t("Hráč ", "Player ")}
        {playerNumber(o.run, d.turn)} · {b.shots}/8 · {o.t("Táhni zpět", "Pull back")}
      </p>
      <svg
        role="img"
        aria-label={o.t("Jamka", "Hole")}
        viewBox="0 0 280 360"
        className="golf"
        onPointerDown={(e) => {
          if (!e.isPrimary || d.rolling) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = undefined;
          const [px, py] = point(e);
          drag.current = [b.x - px, b.y - py];
          draw(point(e));
        }}
        onPointerMove={(e) => {
          if (e.isPrimary && drag.current) draw(point(e));
        }}
        onLostPointerCapture={() => {
          drag.current = undefined;
          draw(undefined);
        }}
        onPointerUp={(e) => {
          if (!e.isPrimary || !drag.current) return;
          const [x, y] = point(e);
          if (Math.hypot(b.x - x, b.y - y) > 10) act((d) => strike(d, b.x - x, b.y - y));
          draw(undefined);
          drag.current = undefined;
        }}
      >
        <circle cx={h.x} cy={h.y} r="12" fill="#144c3d" />
        <path d={`M${h.x} ${h.y}v-33l21 8 -21 7`} fill="#f35c46" stroke="white" strokeWidth="2" />
        <circle cx={h.water} cy="213" r="26" fill="#7cd5ff" stroke="#cff5ff" strokeWidth="3" />
        <path
          d="M-17 1q5 -7 11 0t11 0t11 0M-8 9q5 -7 11 0t11 0"
          transform={`translate(${h.water} 213)`}
          stroke="#fff1cd"
          strokeWidth="3"
          fill="none"
        />
        <rect x={h.wall} y="129" width="57" height="10" rx="4" fill="#a16b41" />
        {d.balls.map(
          (v, i) =>
            !v.done && (
              <circle
                key={i}
                cx={v.x}
                cy={v.y}
                r="7"
                stroke="white"
                strokeWidth="2"
                fill={shades[i]}
                opacity={i === d.turn ? 1 : 0.4}
              />
            ),
        )}
        {aim && (
          <circle
            cx={b.x}
            cy={b.y}
            r="13"
            stroke="#efb73b"
            fill="none"
            strokeWidth="4"
            strokeDasharray={`${Math.min(1, Math.hypot(b.x - aim[0], b.y - aim[1]) / 112) * 82} 82`}
          />
        )}
        {aim && (
          <path
            d={`M${aim.join(" ")}L${b.x} ${b.y}L${2 * b.x - aim[0]} ${2 * b.y - aim[1]}`}
            strokeDasharray="5 3"
            stroke="white"
            strokeWidth="3"
          />
        )}
      </svg>
      <div className="choices">
        {[
          [-1, -1],
          [0, -1],
          [1, -1],
        ].map(([x, y], i) => (
          <button key={i} disabled={d.rolling} onClick={() => act((d) => strike(d, x * 40, y * 60))}>
            {["↖", "↑", "↗"][i]}
          </button>
        ))}
      </div>
    </>
  );
}
export const golf: Game = {
  id: "G29",
  title: ["Zahradní minigolf", "Garden Golf"],
  cats: [4, 5],
  max: 4,
  levels: 2,
  goal: [
    "Dostaň míček do jamky co nejméně údery. Voda přidá trestnou ránu.",
    "Sink the ball in the fewest strokes. Water adds a penalty.",
  ],
  hint: [
    "Táhni odkudkoli dozadu a pusť. Pro zrušení vrať prst na začátek tahu.",
    "Pull back anywhere and release. Return to your starting point to cancel.",
  ],
  easy: ["Tři jamky.", "Three holes."],
  hard: ["Devět jamek.", "Nine holes."],
  init: (s) => ({
    balls: Array.from({ length: s.players }, spawn),
    hole: (s.level - 1) * [3, 6, 9][s.mode],
    turn: 0,
    results: Array(s.players).fill(0),
    rolling: false,
  }),
  valid: (d, s) => {
    const a = schema.safeParse(d);
    return (
      a.success &&
      a.data.turn >= 0 &&
      a.data.turn < s.players &&
      a.data.balls.length === s.players &&
      a.data.results.length === s.players
    );
  },
  Board,
};
