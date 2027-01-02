import { useEffect, useRef, useState } from "react";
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
  waterPenalty: z.boolean().optional(),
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
    wall: n < 9 ? 45 + ((n * 49) % 135) : n % 3 === 0 ? 0 : n % 3 === 1 ? 184 : 92,
    width: n < 9 ? 57 : 96,
    wallY: n < 9 ? 129 : 119 + ((n * 19) % 39),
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
  d.waterPenalty = false;
  launch(v, x, y);
}
type Ball = Golf["balls"][number];
function launch(v: Ball, x: number, y: number) {
  const scale = Math.max(14, Math.hypot(x, y) / 8);
  v.vx = x / scale;
  v.vy = y / scale;
}
function advance(b: Ball, h: ReturnType<typeof course>) {
  const oldX = b.x;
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
  if (b.x > h.wall - 7 && b.x < h.wall + h.width + 7 && b.y > h.wallY - 7 && b.y < h.wallY + 17) {
    if (oldX <= h.wall - 7 || oldX >= h.wall + h.width + 7) {
      b.x = oldX <= h.wall - 7 ? h.wall - 7 : h.wall + h.width + 7;
      b.vx *= -0.8;
    } else {
      b.y = b.vy > 0 ? h.wallY - 7 : h.wallY + 17;
      b.vy *= -0.8;
    }
  }
  const speed = Math.hypot(b.vx, b.vy);
  if (Math.hypot(h.x - b.x, h.y - b.y) < 13 && speed < 2.1) return "cup";
  if (Math.hypot(h.water - b.x, 213 - b.y) < 26) return "water";
  return speed > 0.14 ? "rolling" : "rest";
}
export function preview(ball: Ball, hole: number, x: number, y: number) {
  const b = { ...ball },
    h = course(hole);
  launch(b, x, y);
  const path = [[b.x, b.y]];
  for (let i = 0; i < 32; i++) {
    const state = advance(b, h);
    path.push([b.x, b.y]);
    if (state !== "rolling") break;
  }
  return path;
}
export function step(s: Run, d: Golf) {
  if (!d.rolling) return;
  const b = d.balls[d.turn];
  const state = advance(b, course(d.hole));
  if (state === "rolling") return;
  if (state === "cup") b.done = true;
  if (state === "water") {
    b.x = b.ox;
    b.y = b.oy;
    b.shots++;
    d.waterPenalty = true;
  }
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
  const [aim, draw] = useState<{ angle: number; power: number }>();
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | undefined>(undefined);
  useEffect(() => {
    function cancel() {
      drag.current = undefined;
      draw(undefined);
    }
    cancel();
    window.addEventListener("orientationchange", cancel);
    return () => window.removeEventListener("orientationchange", cancel);
  }, [o.paused, d.hole, d.turn]);
  function point(e: React.PointerEvent<SVGSVGElement>) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()?.inverse());
    return { x: p.x, y: p.y };
  }
  function pull(e: React.PointerEvent<SVGSVGElement>) {
    const origin = drag.current;
    if (!origin || origin.id !== e.pointerId) return;
    const p = point(e),
      x = origin.x - p.x,
      y = origin.y - p.y;
    const distance = Math.hypot(x, y);
    if (distance <= 10) return;
    origin.moved = true;
    return { angle: Math.atan2(y, x), power: Math.min(100, distance / 1.12) };
  }
  function shoot(a: NonNullable<typeof aim>) {
    if (drag.current || d.rolling) return;
    act((d) => strike(d, Math.cos(a.angle) * a.power * 1.12, Math.sin(a.angle) * a.power * 1.12));
    draw(undefined);
  }
  const base = aim ?? { angle: -Math.PI / 2, power: 55 };
  function tune(degrees: number, delta: number) {
    if (drag.current) return;
    draw({
      angle: base.angle + (degrees * Math.PI) / 180,
      power: Math.max(6, Math.min(100, base.power + delta)),
    });
  }
  const line =
    aim && preview(b, d.hole, Math.cos(aim.angle) * aim.power * 1.12, Math.sin(aim.angle) * aim.power * 1.12);
  const risk = line?.some(([x, y]) => Math.hypot(x - h.water, y - 213) < 26);
  return (
    <>
      <p>
        {o.t("Jamka ", "Hole ")}
        {(d.hole % [3, 6, 9][o.run.mode]) + 1} · {o.t("Hráč ", "Player ")}
        {playerNumber(o.run, d.turn)} · {b.shots}/8
        {d.waterPenalty && !aim && o.t(" · Voda +1", " · Water +1")}
      </p>
      <svg
        role="img"
        aria-label={o.t("Jamka", "Hole")}
        viewBox="0 0 280 360"
        className="golf"
        onPointerDown={(e) => {
          if (!e.isPrimary || d.rolling || o.paused || drag.current) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, ...point(e), moved: false };
        }}
        onPointerMove={(e) => {
          if (drag.current?.id !== e.pointerId) return;
          const a = pull(e);
          if (drag.current.moved) draw(a);
        }}
        onPointerCancel={(e) => {
          if (drag.current?.id === e.pointerId) {
            drag.current = undefined;
            draw(undefined);
          }
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) {
            drag.current = undefined;
            draw(undefined);
          }
        }}
        onPointerUp={(e) => {
          const start = drag.current;
          if (!start || start.id !== e.pointerId) return;
          const a = pull(e);
          drag.current = undefined;
          if (a) shoot(a);
          else if (start.moved || Math.hypot(start.x - b.x, start.y - b.y) < 10) draw(undefined);
          else {
            const distance = Math.hypot(start.x - b.x, start.y - b.y);
            // Estimate the roll-out for short putts. Respect manual power adjustments.
            const power =
              aim?.power ?? (b.shots && distance < 100 ? Math.max(6, Math.round((distance + 6) * 0.24)) : 55);
            draw({ angle: Math.atan2(start.y - b.y, start.x - b.x), power });
          }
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
        <rect x={h.wall} y={h.wallY} width={h.width} height="10" rx="4" fill="#a16b41" />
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
        {line && aim && (
          <g pointerEvents="none">
            <polyline
              points={line.join(" ")}
              fill="none"
              stroke="#1b4537"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <polyline
              points={line.join(" ")}
              fill="none"
              stroke={risk ? "#ff6344" : "#fff4bb"}
              strokeWidth="3"
              strokeDasharray="3 6"
              strokeLinecap="round"
            />
            <circle cx={b.x} cy={b.y} r="12" stroke="#fff4bb" strokeWidth="2" fill="none" />
            <circle
              cx={b.x}
              cy={b.y}
              r="15"
              stroke="#f5ac35"
              strokeWidth="4"
              fill="none"
              strokeDasharray={`${aim.power * 0.942} 95`}
              transform={`rotate(-90 ${b.x} ${b.y})`}
            />
          </g>
        )}
      </svg>
      <div className="putt">
        <small>
          {aim
            ? (risk ? o.t("Voda! ", "Water! ") : "") +
              o.t(`Síla ${Math.round(aim.power)} %`, `Power ${Math.round(aim.power)}%`)
            : d.rolling
              ? o.t("Míček jede…", "Rolling…")
              : o.t("Klepni na cíl nebo táhni zpět.", "Tap a target or pull back.")}
        </small>
        <button disabled={d.rolling} aria-label={o.t("Mířit doleva", "Aim left")} onClick={() => tune(-2, 0)}>
          ↶
        </button>
        <button
          disabled={d.rolling}
          aria-label={o.t("Mířit doprava", "Aim right")}
          onClick={() => tune(2, 0)}
        >
          ↷
        </button>
        <button className="primary" disabled={!aim || d.rolling} onClick={() => aim && shoot(aim)}>
          {o.t("Odpal", "Hit")}
        </button>
        <button
          disabled={d.rolling || base.power <= 6}
          aria-label={o.t("Ubrat sílu", "Less power")}
          onClick={() => tune(0, -5)}
        >
          −
        </button>
        <button
          disabled={d.rolling || base.power >= 100}
          aria-label={o.t("Přidat sílu", "More power")}
          onClick={() => tune(0, 5)}
        >
          +
        </button>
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
    "Dostaň míček do jamky na co nejméně ran. Za vodu se počítá rána navíc.",
    "Sink the ball in the fewest strokes. Water adds a penalty.",
  ],
  hint: [
    "Klepni tam, kam chceš míček poslat. Uprav sílu a klepni na Odpal. Můžeš také táhnout proti směru rány a pustit.",
    "Tap a target, adjust aim and power and hit. Or pull back and release. Return to the start to cancel.",
  ],
  easy: ["Čekají tě tři jamky.", "Three holes."],
  hard: ["Čeká tě devět jamek.", "Nine holes."],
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
