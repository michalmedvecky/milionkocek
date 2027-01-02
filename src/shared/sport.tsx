import { useRef } from "react";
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
    disc(160 + (i % 2 ? 70 : -70), n > 2 ? (i > 1 ? 160 : 80) : soccer(s) ? (i ? 140 : 100) : 120),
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
function collide(a: Disk, b: Disk, range: number, kick?: number) {
  const x = b.x - a.x,
    y = b.y - a.y,
    len = Math.hypot(x, y) || 0.001;
  if (len >= range) return;
  const nx = x / len,
    ny = y / len;
  const diff = Math.max(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny);
  const swing = Math.max(0, a.vx * nx + a.vy * ny);
  const speed = kick ? 0.25 + 1.48 * diff + (kick - 1.48) * Math.min(diff, swing) : diff * 0.9;
  const recoil = kick ? diff * 0.2 : speed;
  b.vx += nx * speed;
  b.vy += ny * speed;
  a.vx -= nx * recoil;
  a.vy -= ny * recoil;
  const delta = (range - len) * 0.5;
  a.x -= nx * delta;
  a.y -= ny * delta;
  b.x += nx * delta;
  b.y += ny * delta;
}
// The opposing striker shoots left. Approach from behind the ball, avoiding
// a straight line through it when chasing back towards the right goal.
function attack(d: Match, p: Disk) {
  const b = d.ball,
    aimY = d.p[0].y <= 120 ? 146 : 94;
  const dx = b.x,
    dy = b.y - aimY;
  const distance = Math.max(1, Math.hypot(dx, dy));
  const behind = dx * (p.x - b.x) + dy * (p.y - b.y);
  if (behind < 0 && b.x < 278 && Math.abs(p.y - b.y) < 33)
    return { x: b.x + 16, y: b.y + (b.y > 120 ? -40 : 40) };
  const reach = behind > distance * 23 ? 18 : 10;
  return { x: cap(13, b.x + (reach * dx) / distance, 307), y: cap(13, b.y + (reach * dy) / distance, 227) };
}
function reboundPost(ball: Disk, x: number, y: number) {
  const dx = ball.x - x,
    dy = ball.y - y;
  const length = Math.hypot(dx, dy);
  if (length >= 10) return;
  const nx = length ? dx / length : x === 0 ? 1 : -1,
    ny = length ? dy / length : 0;
  ball.x = x + nx * 10;
  ball.y = y + ny * 10;
  const toward = Math.min(0, nx * ball.vx + ny * ball.vy);
  ball.vx -= 2 * nx * toward;
  ball.vy -= 2 * ny * toward;
}
export function move(s: Run, d: Match, pads: Control[]) {
  if (d.wait) {
    for (const input of pads) {
      input.dash = false;
      input.impulse = undefined;
    }
    d.wait--;
    return;
  }
  d.frame++;
  const field = soccer(s);
  for (const [i, p] of d.p.entries()) {
    const input = pads[i];
    const push = input.impulse;
    input.impulse = undefined;
    if (p.out) {
      input.dash = false;
      continue;
    }
    let { x, y, dash } = input;
    if (i >= s.players) {
      const target = field ? attack(d, p) : (d.p.find((v) => !v.out && v !== p) ?? disc(160, 120));
      x = target.x - p.x;
      y = target.y - p.y;
      const distance = Math.hypot(x, y);
      dash = distance < [36, 44, 48][s.mode];
      if (!field && s.mode === 2 && distance > 48 && Math.hypot(d.p[0].vx, d.p[0].vy) > 0.5) {
        // Approach from a flank and line up the shove, instead of always charging head-on.
        y += (d.results[0] % 2 ? 1 : -1) * Math.min(22, (distance - 48) * 0.8);
      }
    }
    const l = Math.max(1, Math.hypot(x, y)),
      friction = field ? 0.8 : 0.96,
      accel = (field ? 0.38 : 0.065) * (i >= s.players ? [0.64, 0.79, 0.95][s.mode] : 1);
    p.vx = p.vx * friction + (x * accel) / l;
    p.vy = p.vy * friction + (y * accel) / l;
    if (p.cool > 0) p.cool--;
    if (!field && dash && !p.cool) {
      const dx = push?.x ?? p.vx,
        dy = push?.y ?? p.vy;
      const length = Math.hypot(dx, dy);
      if (length > 0.01) {
        const power = push ? 2 + Math.min(1, length) * 2.5 : Math.min(4.5, length * 3.7);
        p.vx = (dx * power) / length;
        p.vy = (dy * power) / length;
        p.cool = 120;
      }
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
    for (let j = i + 1; j < d.p.length; j++) if (!d.p[j].out) collide(p, d.p[j], 28);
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
    const side = b.x < 160 ? 0 : 320;
    reboundPost(b, side, 76);
    reboundPost(b, side, 164);
    if (b.y < 76 || b.y > 164) {
      if (b.x < 8 || b.x > 312) {
        b.vx *= -1;
        b.x = cap(8, b.x, 312);
      }
    } else if (b.x < -8 || b.x > 328) {
      d.results[Number(b.x < 0)]++;
      d.wait = 45;
      d.ball = disc(160, 120);
      d.p = init(s).p;
      // The conceding side takes the next kickoff from closer to midfield.
      if (d.p.length === 2 && s.mode !== 0) {
        const receiving = Number(b.x > 0);
        d.p[receiving].x += (receiving ? -1 : 1) * (s.mode === 1 ? 10 : 12);
      }
      if (d.p.length === 2 && (d.results[0] + d.results[1]) % 2)
        for (const player of d.p) player.y = 240 - player.y;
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
        : s.players === 1
          ? s.score === best
            ? "win"
            : "loss"
          : "done";
    s.winner = d.results.join(" – ");
  }
}
export function Sport(o: Options) {
  const surface = useRef<SVGSVGElement>(null),
    pads = usePads(),
    { d } = useLive<Match>(o, (s, d) => {
      if (s.players === 1 && !s.event && !d.frame && !pads[0].x && !pads[0].y && !pads[0].dash && !d.wait)
        return;
      move(s, d, pads);
    }),
    field = soccer(o.run);
  return (
    <>
      <p>
        {d.results.join(" – ")} · {Math.ceil((field ? (o.run.event?.quick ? 45 : 90) : 60) - d.frame / 60)} s
      </p>
      <svg
        ref={surface}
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
            {[0, 1].map((side) => (
              <g key={side} transform={side ? "translate(320 0) scale(-1 1)" : ""}>
                <path d="M2 76V164" stroke={shades[side]} strokeWidth="7" strokeDasharray="5 3" />
                <path d="M24 113L17 120L24 127" stroke="#fff4cc" strokeWidth="3" fill="none" />
                {[76, 164].map((y) => (
                  <circle key={y} cx={1} cy={y} r={4} fill="#fffdf3" stroke="#26231d" />
                ))}
              </g>
            ))}
          </>
        ) : (
          <circle cx="160" cy="120" r={d.radius} fill="#c6e1d7" stroke="white" strokeWidth="4" />
        )}
        {d.p.map(
          (p, i) =>
            !p.out && (
              <g key={i} transform={`translate(${p.x} ${p.y})`}>
                {!i && o.run.players === 1 && (
                  <text
                    textAnchor="middle"
                    y={p.y < 36 ? 32 : -21}
                    fill="#182e29"
                    stroke="#fff4d2"
                    strokeWidth="3"
                    paintOrder="stroke"
                    fontWeight="bold"
                    fontSize="14"
                  >
                    {o.t("Ty", "You")}
                  </text>
                )}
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
        {field && d.wait > 0 && (
          <g transform="translate(160 62)">
            <rect x="-38" y="-16" width="76" height="32" fill="#fff2cf" rx="6" />
            <text y="6" textAnchor="middle" fill="#18332d" fontSize="18" fontWeight="900">
              {o.t("Gól!", "Goal!")}
            </text>
          </g>
        )}
        {field && (
          <g transform={`translate(${d.ball.x} ${d.ball.y})`}>
            <Stamp name="football" size={20} />
          </g>
        )}
      </svg>
      <Pads
        surface={surface}
        gesture={field ? "move" : "flick"}
        players={o.run.players}
        event={o.run.event}
        pads={pads}
        paused={o.paused}
      />
      <small>
        {field
          ? o.run.players === 1
            ? o.t("Táhni po hřišti. Dej gól doprava →", "Drag to move. Shoot right →")
            : o.t("Modří hrají doprava, červení doleva.", "Blue shoots right, red shoots left.")
          : o.run.players === 1
            ? d.p[0].cool
              ? `${o.t("Další výpad za ", "Dash in ") + Math.ceil(d.p[0].cool / 60)} s`
              : o.t(
                  "Táhni k soupeři. Pusť a vystrč ho z kruhu.",
                  "Drag toward your rival. Release to shove them out.",
                )
            : o.t(
                "Zvedni prst a vyrazíš. Návratem na střed výpad zrušíš.",
                "Release to dash. Recenter to cancel.",
              )}
      </small>
    </>
  );
}
