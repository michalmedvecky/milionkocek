import { Stamp } from "../../shared/ink";
import { useEffect, useRef } from "react";
import { z } from "zod";
import type { Options, Run, Game } from "../../core/rules";
import { useLive } from "../../shared/live";
const xy = z.strictObject({ x: z.number(), y: z.number(), tx: z.number(), ty: z.number() });
const schema = z.strictObject({
  p: z.array(xy).length(2),
  x: z.number(),
  y: z.number(),
  vx: z.number(),
  vy: z.number(),
  wait: z.int().nonnegative(),
  score: z.array(z.int().min(0).max(5)).length(2),
  timer: z.int().nonnegative(),
  pinned: z.int().nonnegative().optional(),
  restarts: z.int().nonnegative().optional(),
});
export type Ice = z.infer<typeof schema>;
const limit = (v: number, a: number, b: number) => Math.max(a, Math.min(v, b));
export function step(s: Run, d: Ice) {
  d.timer++;
  if (s.players === 1 && d.timer % [23, 11, 6][s.mode] === 0) {
    const defending = d.y > 160 && d.vy < 0;
    const lead = s.mode === 2 && d.vy < 0 ? limit((d.y - 76) / -d.vy, 0, 4) : 0;
    const line = d.x + d.vx * lead;
    d.p[1].tx = s.mode === 2 && defending ? limit(line, 62, 238) : d.x;
    d.p[1].ty = d.y < 245 && (!defending || s.mode !== 2) ? d.y - 12 : 48;
  }
  const speeds = d.p.map((p, i) => {
    const x = limit(p.tx, 23, 277) - p.x,
      y = limit(p.ty, i ? 23 : 265, i ? 215 : 457) - p.y;
    const k = Math.min(1, (s.players === 1 && i ? [2.6, 5, 6][s.mode] : 9) / Math.max(0.1, Math.hypot(x, y)));
    p.x += x * k;
    p.y += y * k;
    return [x * k, y * k];
  });
  if (d.wait) {
    d.wait--;
    return;
  }
  const startX = d.x,
    startY = d.y;
  for (let k = 0; k < 4; k++) {
    d.x += d.vx / 4;
    d.y += d.vy / 4;
    for (const [i, p] of d.p.entries()) {
      const dx = d.x - p.x,
        dy = d.y - p.y,
        len = Math.hypot(dx, dy);
      if (len >= 34 || !len) continue;
      const nx = dx / len,
        ny = dy / len;
      const impulse = Math.max(0, 1.9 * ((speeds[i][0] - d.vx) * nx + (speeds[i][1] - d.vy) * ny));
      d.vx += impulse * nx;
      d.vy += impulse * ny;
      d.x = p.x + 34 * nx;
      d.y = p.y + 34 * ny;
    }
    const speed = Math.hypot(d.vx, d.vy);
    if (speed > 12) {
      d.vx *= 12 / speed;
      d.vy *= 12 / speed;
    }
    if (d.x < 11 || d.x > 289) {
      d.x = limit(d.x, 11, 289);
      // High-speed rebounds lose a little energy at the rail. A perfectly elastic
      // bounce at the speed cap can repeat the very same diagonal indefinitely.
      d.vx *= Math.abs(d.vx) > 4 ? -0.97 : -1;
    }
    if (d.x < 102 || d.x > 198) {
      if (d.y < 11 || d.y > 469) {
        d.y = limit(d.y, 11, 469);
        d.vy *= Math.abs(d.vy) > 4 ? -0.97 : -1;
      }
    }
    if (d.y < -11 || d.y > 491) {
      const scorer = d.y < 0 ? 0 : 1;
      d.score[scorer]++;
      s.score = d.score[0];
      s.steps++;
      if (d.score[scorer] === (s.event?.quick ? 2 : 5)) {
        s.end = scorer === 0 ? "win" : s.players === 1 ? "loss" : "done";
        s.winner = d.score.join(" – ");
      }
      d.wait = 60;
      d.pinned = 0;
      d.x = 150;
      d.y = scorer ? 375 : 105;
      d.vx = 1.5;
      d.vy = scorer ? 4 : -4;
      return;
    }
  }
  // A paddle can wedge the puck between two rails. Judge actual travel
  // because the collision solver keeps reversing its velocity in place.
  d.pinned = Math.hypot(d.x - startX, d.y - startY) < 0.18 ? (d.pinned ?? 0) + 1 : 0;
  if (d.pinned >= 30) {
    const side = d.y < 240 ? -1 : 1;
    // A fixed angle can recreate the same corner trap on every faceoff.
    d.restarts = (d.restarts ?? 0) + 1;
    const angle = 0.24 + ((d.restarts * 37) % 71) / 100;
    d.vx = (d.x < 150 ? 1 : -1) * Math.sin(angle) * 4.7;
    d.vy = side * Math.cos(angle) * 4.7;
    d.x = 150;
    d.y = 240;
    d.pinned = 0;
    d.wait = 24;
  }
}
function Board(o: Options) {
  const keys = useRef(new Set<string>()),
    active = useRef(new Map<number, number>());
  const { act, d } = useLive<Ice>(o, (s, d) => {
    for (const [i, p] of d.p.entries()) {
      const buttons = i
        ? ["KeyA", "KeyD", "KeyW", "KeyS"]
        : ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
      const [l, r, u, b] = buttons.map((k) => +keys.current.has(k));
      if (l || r || u || b) {
        p.tx = p.x + (r - l) * 6;
        p.ty = p.y + (b - u) * 6;
      }
    }
    if (
      !d.timer &&
      s.players === 1 &&
      !s.event &&
      !active.current.size &&
      d.p[0].tx === d.p[0].x &&
      d.p[0].ty === d.p[0].y
    )
      return;
    step(s, d);
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.startsWith("Arrow")) e.preventDefault();
      keys.current.add(e.code);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    if (o.paused) {
      keys.current.clear();
      active.current.clear();
      return;
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [o.paused]);
  function drag(e: React.PointerEvent<SVGSVGElement>, start = false) {
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return;
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    if (start) {
      const i = y < 240 ? 1 : 0;
      if (i >= o.run.players || [...active.current.values()].includes(i)) return;
      active.current.set(e.pointerId, i);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const i = active.current.get(e.pointerId);
    if (i !== undefined)
      act((d) => {
        d.p[i].tx = limit(x, 23, 277);
        d.p[i].ty = limit(y + (e.pointerType === "touch" ? (i ? 30 : -30) : 0), i ? 23 : 265, i ? 215 : 457);
      });
  }
  return (
    <>
      <p>
        {o.run.event?.quick ? o.t("První do dvou", "First to two") : o.t("První do pěti", "First to five")} ·{" "}
        {d.score.join(" – ")}
      </p>
      <svg
        role="img"
        aria-label={o.t("Hřiště", "Rink")}
        className="ice"
        viewBox="0 0 300 480"
        onPointerDown={(e) => drag(e, true)}
        onPointerMove={(e) => drag(e)}
        onPointerCancel={(e) => {
          const i = active.current.get(e.pointerId);
          active.current.delete(e.pointerId);
          if (i !== undefined)
            act((d) => {
              const p = d.p[i];
              p.tx = p.x;
              p.ty = p.y;
            });
        }}
        onLostPointerCapture={(e) => active.current.delete(e.pointerId)}
      >
        <path d="M0 240H300M90 0H210M90 480H210" stroke="#d94329" strokeWidth="6" />
        <circle cx="150" cy="240" r="52" stroke="#427e9d" fill="none" strokeWidth="4" />
        {d.p.map((p, i) => (
          <g key={i}>
            <text
              x="150"
              y="350"
              transform={i ? "rotate(180 150 240)" : ""}
              textAnchor="middle"
              fill="#278bbc66"
              fontSize="66"
            >
              {d.score[i]}
            </text>
            <circle
              cx={p.x}
              cy={p.y}
              r="23"
              fill={i ? "#b63422" : "#255e82"}
              stroke="white"
              strokeWidth="3"
            />
            <Stamp name={`paddle${i}`} x={p.x} y={p.y} size={53} />
            <text x={p.x} y={p.y - 2} fontSize="16" textAnchor="middle" fill="white">
              {i ? "▲" : "●"}
            </text>
          </g>
        ))}
        {!o.reduced && (
          <path
            d={`M${d.x} ${d.y}l${-3 * d.vx} ${-3 * d.vy}`}
            stroke="#243c5050"
            strokeWidth="9"
            strokeLinecap="round"
          />
        )}
        <circle cx={d.x} cy={d.y} r="11" fill="#1d264e" stroke="#8794ad" strokeWidth="2" />
      </svg>
      <small>
        {!d.timer && o.run.players === 1
          ? o.t("Hraješ dole. Posuň modrou pálku prstem.", "Slide the blue paddle on the bottom half.")
          : d.wait && d.y === 240
            ? o.t("Vhazování", "Face-off")
            : o.t("Pálkou odraz puk do soupeřovy branky.", "Drag on your side · Arrows / WASD")}
      </small>
    </>
  );
}
export const hockey: Game = {
  id: "G07",
  title: ["Polární hokej", "Polar Hockey"],
  cats: [3, 4],
  action: true,
  max: 2,
  goal: ["Kdo dá první pět gólů, vyhrává.", "Send the puck fully into the other goal five times."],
  hint: [
    "Posouvej pálku prstem po své polovině. Odraz puk do soupeřovy branky a hlídej si vlastní.",
    "Drag on your half. Bottom player uses arrows, top uses WASD.",
  ],
  easy: ["Soupeř se pohybuje pomaleji.", "Slower opponent."],
  hard: ["Soupeř se pohybuje rychleji.", "Faster opponent."],
  init: () => ({
    p: [415, 65].map((y) => ({ x: 150, y, tx: 150, ty: y })),
    x: 150,
    y: 240,
    vx: 2,
    vy: 4,
    wait: 10,
    timer: 0,
    score: [0, 0],
  }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
