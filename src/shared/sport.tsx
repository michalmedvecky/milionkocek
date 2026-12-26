import { Stamp } from "./ink";
import { z } from "zod";
import type { Run, Options } from "../core/rules";
import { useLive } from "./live";
import { Pads, usePads, type Control } from "./pads";
import { shades, symbols } from "./arena";
export const disk = z.strictObject({
  x: z.number(),
  y: z.number(),
  vx: z.number(),
  vy: z.number(),
  out: z.boolean(),
  cool: z.int(),
});
export type Disk = z.infer<typeof disk>;
export const disc = (x: number, y: number): Disk => ({ x, y, vx: 0, vy: 0, out: false, cool: 0 });
const schema = z.strictObject({
  p: z.array(disk).min(2).max(4),
  ball: disk,
  frame: z.int(),
  results: z.array(z.int()).max(4),
  wait: z.int(),
  radius: z.number(),
});
export type Match = z.infer<typeof schema>;
const soccer = (s: Run) => s.id === "G23";
export function init(s: Run): Match {
  const n = soccer(s) ? (s.players > 2 ? 4 : 2) : Math.max(s.players, 2);
  const p = Array.from({ length: n }, (_, i) =>
    disc(160 + (i % 2 ? 70 : -70), n > 2 ? (i > 1 ? 160 : 80) : 120),
  );
  return {
    p,
    ball: disc(160, 120),
    results: Array(soccer(s) ? 2 : n).fill(0),
    frame: 0,
    wait: 0,
    radius: [115, 106, 98][s.mode],
  };
}
export function valid(d: unknown, s: Run) {
  const parsed = schema.safeParse(d);
  return (
    parsed.success &&
    parsed.data.p.length === init(s).p.length &&
    parsed.data.results.length === init(s).results.length
  );
}
const cap = (n: number, x: number, max: number) => Math.max(n, Math.min(x, max));
function collide(a: Disk, b: Disk, range: number, power: number) {
  const x = b.x - a.x,
    y = b.y - a.y,
    len = Math.hypot(x, y) || 0.001;
  if (len >= range) return;
  const nx = x / len,
    ny = y / len;
  const diff = Math.max(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny);
  const speed = power * (0.35 + diff);
  b.vx += nx * speed;
  b.vy += ny * speed;
  a.vx -= nx * diff * 0.65;
  a.vy -= ny * diff * 0.65;
  const delta = (range - len) * 0.5;
  a.x -= nx * delta;
  a.y -= ny * delta;
  b.x += nx * delta;
  b.y += ny * delta;
}
export function move(s: Run, d: Match, pads: Control[]) {
  if (d.wait) {
    d.wait--;
    return;
  }
  d.frame++;
  const field = soccer(s);
  for (const [i, p] of d.p.entries()) {
    if (p.out) continue;
    const input = pads[i];
    let { x, y, dash } = input;
    if (i >= s.players) {
      const target = field ? d.ball : (d.p.find((v) => !v.out && v !== p) ?? disc(160, 120));
      x = target.x - p.x;
      y = target.y - p.y;
      dash = Math.hypot(x, y) < 40;
    }
    const l = Math.max(1, Math.hypot(x, y)),
      friction = field ? 0.8 : 0.96,
      accel = (field ? 0.38 : 0.065) * (i >= s.players ? 0.79 : 1);
    p.vx = p.vx * friction + (x * accel) / l;
    p.vy = p.vy * friction + (y * accel) / l;
    if (p.cool > 0) p.cool--;
    if (!field && dash && !p.cool) {
      p.vx *= 3.7;
      p.vy *= 3.7;
      p.cool = 120;
    }
    input.dash = false;
    p.x += p.vx;
    p.y += p.vy;
    if (field) {
      p.x = cap(13, p.x, 307);
      p.y = cap(13, p.y, 227);
    }
  }
  d.p.forEach((p, i) => {
    if (p.out) return;
    for (let j = i + 1; j < d.p.length; j++) if (!d.p[j].out) collide(p, d.p[j], 28, 1);
    if (field) collide(p, d.ball, 22, s.mode === 2 ? 2.5 : 1.9);
  });
  if (field) {
    const b = d.ball;
    b.vx = cap(-6, b.vx * 0.993, 6);
    b.vy = cap(-6, b.vy * 0.993, 6);
    b.x += b.vx;
    b.y += b.vy;
    if (b.y < 8 || b.y > 232) {
      b.vy *= -1;
      b.y = cap(8, b.y, 232);
    }
    if (b.y < 85 || b.y > 155) {
      if (b.x < 8 || b.x > 312) {
        b.vx *= -1;
        b.x = cap(8, b.x, 312);
      }
    } else if (b.x < -8 || b.x > 328) {
      d.results[Number(b.x < 0)]++;
      d.wait = 45;
      d.ball = disc(160, 120);
      d.p = init(s).p;
    }
  } else {
    if (d.frame > 1200) d.radius = Math.max(15, d.radius - 0.045);
    const live = d.p.filter((p) => {
      if (Math.hypot(p.x - 160, p.y - 120) > d.radius) p.out = true;
      return !p.out;
    });
    if (live.length <= 1 || d.frame >= 3600) {
      if (live.length === 1 || d.frame >= 3600) for (const p of live) d.results[d.p.indexOf(p)]++;
      d.frame = 0;
      d.wait = 60;
      d.p = init(s).p;
      d.radius = init(s).radius;
    }
  }
  s.score = d.results[0];
  if (d.results.includes(s.event?.quick ? 2 : 3) || (field && d.frame >= (s.event?.quick ? 2700 : 5400))) {
    const best = Math.max(...d.results);
    s.end =
      d.results.filter((v) => v === best).length > 1
        ? "draw"
        : s.players === 1 && s.score !== best
          ? "loss"
          : "done";
    s.winner = d.results.join(" – ");
  }
}
export function Sport(o: Options) {
  const pads = usePads(),
    { d } = useLive<Match>(o, (s, d) => move(s, d, pads)),
    field = soccer(o.run);
  return (
    <>
      <p>
        {d.results.join(" – ")} · {Math.ceil((field ? (o.run.event?.quick ? 45 : 90) : 60) - d.frame / 60)} s
      </p>
      <svg
        role="img"
        aria-label={o.t("Hřiště", "Arena")}
        className="arena"
        data-sport={field ? "pitch" : "ice"}
        viewBox="0 0 320 240"
      >
        {field ? (
          <>
            <path d="M160 0V240M0 76V164M320 76V164" stroke="white" strokeWidth="5" />
            <circle cx="160" cy="120" r="44" stroke="white" fill="none" />
          </>
        ) : (
          <circle cx="160" cy="120" r={d.radius} fill="#c6e1d7" stroke="white" strokeWidth="4" />
        )}
        {d.p.map(
          (p, i) =>
            !p.out && (
              <g key={i} transform={`translate(${p.x} ${p.y})`}>
                <Stamp name={field ? `shirt${i % 2}` : `seal${i}`} size={field ? 34 : 39} />
                {!field && (
                  <circle
                    r="16"
                    stroke={p.cool ? "#887fa4" : shades[i]}
                    fill="none"
                    strokeWidth={2.5}
                    strokeDasharray={p.cool ? `${(120 - p.cool) * 0.837} 101` : undefined}
                  />
                )}
                <text y={field ? 6 : 9} fontSize={field ? 14 : 10} textAnchor="middle" fill="white">
                  {symbols[i]}
                </text>
              </g>
            ),
        )}
        {field && (
          <g transform={`translate(${d.ball.x} ${d.ball.y})`}>
            <Stamp name="football" size={20} />
          </g>
        )}
      </svg>
      <Pads players={o.run.players} event={o.run.event} pads={pads} paused={o.paused} />
      <small>
        {field
          ? o.t("Táhni ve své zóně · Šipky a WASD", "Drag in your zone · Arrows and WASD")
          : o.t(
              "Pusť prst pro výpad, kroužek se znovu naplní.",
              "Release to dash. Wait for the ring to refill.",
            )}
      </small>
    </>
  );
}
