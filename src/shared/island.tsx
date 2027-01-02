import { Stamp } from "./ink";
import { useEffect, useRef } from "react";
import { z } from "zod";
import { random, type Options, type Run } from "../core/rules";
import { useLive } from "./live";
import { Pads, usePads, type Control } from "./pads";
import { shades, symbols } from "./arena";
const pos = z.strictObject({ x: z.number(), y: z.number() });
const spirit = pos.extend({
  team: z.int(),
  life: z.int(),
  load: z.int(),
  rest: z.int(),
  cool: z.int(),
  shield: z.int(),
  slow: z.int(),
  shot: z.int(),
  dx: z.number(),
  dy: z.number(),
});
const bullet = pos.extend({ dx: z.number(), dy: z.number(), team: z.int(), age: z.int() });
const schema = z.strictObject({
  frame: z.int(),
  p: z.array(spirit).min(4).max(8),
  items: z.array(pos).max(60),
  walls: z.array(pos.extend({ left: z.int() })).max(32),
  shots: z.array(bullet).max(80),
  points: z.array(z.int()).length(2),
});
type Point = z.infer<typeof pos>;
export type Island = z.infer<typeof schema>;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const cap = (x: number) => Math.max(10, Math.min(310, x));
const base = (i: number) => ({ x: i ? 295 : 25, y: 160 });
function rocks(level: number) {
  return [
    { x: 110, y: 56 + level * 15 },
    { x: 210, y: 264 - level * 15 },
    { x: 83 + level * 6, y: 235 },
    { x: 237 - level * 6, y: 85 },
  ];
}
export function clear(a: Point, b: Point, walls: Point[], radius = 17) {
  const x = b.x - a.x,
    y = b.y - a.y;
  return !walls.some((w) => {
    const f = Math.min(1, Math.max(0, ((w.x - a.x) * x + (w.y - a.y) * y) / (x * x + y * y || 1)));
    return Math.hypot(w.x - a.x - f * x, w.y - a.y - f * y) < radius;
  });
}
const battle = (s: Run) => s.id === "G53";
function scatter(s: Run, d: Island) {
  for (let trial = 0; trial < 30; trial++) {
    const p = battle(s)
      ? { x: 26 + random(s, 268), y: 26 + random(s, 268) }
      : { x: 140 + random(s, 40), y: 49 + random(s, 222) };
    if (d.walls.every((w) => dist(p, w) > 30)) {
      d.items.push(p);
      return;
    }
  }
}
export function init(s: Run): Island {
  const n = battle(s) ? 8 : 4;
  const d: Island = {
    frame: 0,
    p: [],
    items: [],
    shots: [],
    points: [0, 0],
    walls: rocks(s.level).map((p) => ({ ...p, left: -1 })),
  };
  for (let i = 0; i < n; i++) {
    const team = battle(s) ? i : s.mode === 0 ? Math.floor(i / 2) : i % 2;
    const a = (i * Math.PI) / 4 + Math.PI / 8,
      b = battle(s)
        ? { x: 160 + 125 * Math.cos(a), y: 160 + 125 * Math.sin(a) }
        : { x: base(team).x, y: 130 + (s.mode === 0 ? i % 2 : Math.floor(i / 2)) * 60 };
    d.p.push({
      ...b,
      team,
      life: battle(s) ? 5 : 3,
      load: 0,
      rest: 0,
      shield: battle(s) ? 180 : 0,
      slow: 0,
      cool: 0,
      shot: 0,
      dx: 1,
      dy: 0,
    });
  }
  for (let i = 0; i < (battle(s) ? 28 : 6); i++) scatter(s, d);
  return d;
}
export function valid(d: unknown, s: Run) {
  const v = schema.safeParse(d);
  return v.success && v.data.p.length === (battle(s) ? 8 : 4);
}
function wallTarget(d: Island) {
  const v = d.p[0],
    w = { x: cap(v.x + v.dx * 31), y: cap(v.y + v.dy * 31), left: 360 };
  return d.p.every((p) => !p.life || dist(p, w) > 25) &&
    d.walls.length < 32 &&
    d.walls.every((p) => dist(p, w) > 28)
    ? w
    : null;
}
export function step(s: Run, d: Island, pads: Control[], pulse: boolean, wall: boolean) {
  d.frame++;
  const free = battle(s),
    radius = 215 - Math.floor(d.frame / 1500) * 33,
    mid = { x: 160, y: 160 };
  d.walls = d.walls.filter((w) => w.left < 0 || --w.left > 0);
  d.p.forEach((v, i) => {
    if (!v.life) {
      if (!free && --v.rest <= 0) Object.assign(v, base(v.team), { life: 3, shield: 90 });
      return;
    }
    const visible = d.p
      .filter((p) => p.life && v.team !== p.team && clear(v, p, d.walls))
      .sort((a, b) => dist(v, a) - dist(v, b));
    const enemy = visible[0],
      bot = i >= s.players;
    const closest = d.items
      .filter((p) => clear(v, p, d.walls, 25))
      .sort((a, b) => dist(v, a) - dist(v, b))[0];
    const target = free
      ? dist(v, mid) > radius - 20
        ? mid
        : (closest ?? enemy ?? mid)
      : v.load
        ? base(v.team)
        : (closest ?? mid);
    const x = bot ? target.x - v.x : pads[i].x,
      y = bot ? target.y - v.y : pads[i].y,
      len = Math.max(1, Math.hypot(x, y));
    if (x || y) {
      const norm = Math.hypot(x, y);
      v.dx = x / norm;
      v.dy = y / norm;
    }
    const speed = (bot ? [0.62, 0.82, 1][s.mode] : 1.39) * (v.slow > 0 ? 0.5 : 1);
    if (v.shield > 0) v.shield--;
    if (v.slow > 0) v.slow--;
    if (v.cool > 0) v.cool--;
    if (v.shot > 0) v.shot--;
    const next = { x: cap(v.x + (speed * x) / len), y: cap(v.y + (speed * y) / len) };
    // Slide along cover rather than losing all movement on a glancing contact.
    const obstacle = d.walls.find((w) => dist(next, w) < 25);
    if (!obstacle) Object.assign(v, next);
    else if (x || y) {
      const angle = Math.atan2(next.y - obstacle.y, next.x - obstacle.x);
      const slide = { x: obstacle.x + 25.01 * Math.cos(angle), y: obstacle.y + 25.01 * Math.sin(angle) };
      if (
        slide.x >= 10 &&
        slide.x <= 310 &&
        slide.y >= 10 &&
        slide.y <= 310 &&
        d.walls.every((w) => dist(slide, w) >= 25)
      )
        Object.assign(v, slide);
    }
    const item = d.items.findIndex((p) => dist(p, v) < 14);
    if (item >= 0 && (free || !v.load)) {
      v.load++;
      d.items.splice(item, 1);
      if (!free) scatter(s, d);
    }
    if (!free && v.load && dist(v, base(v.team)) < 24) {
      d.points[v.team] += v.load;
      v.load = 0;
    }
    if (
      (!free || d.frame > 120) &&
      enemy &&
      !enemy.shield &&
      dist(enemy, v) < (free ? 115 : 155) &&
      !v.shot &&
      (!free || bot || pulse)
    ) {
      const n = dist(v, enemy) || 1;
      d.shots.push({
        x: v.x,
        y: v.y,
        dx: ((enemy.x - v.x) * 3.25) / n,
        dy: ((enemy.y - v.y) * 3.25) / n,
        age: 0,
        team: v.team,
      });
      v.shot = bot ? [90, 66, 45][s.mode] : 39;
    }
    if (free && i === 0 && wall && v.load >= 2) {
      const w = wallTarget(d);
      if (w) {
        d.walls.push(w);
        v.load -= 2;
      }
    }
    if (!free && !v.cool && (bot ? !!enemy && dist(v, enemy) < 80 : pads[i].dash)) {
      if (i === 0) v.shield = 135;
      if (i === 1) {
        const p = { x: cap(v.x + v.dx * 47), y: cap(v.y + v.dy * 47) };
        if (!d.walls.some((w) => dist(w, p) < 25)) Object.assign(v, p);
      }
      if (i === 2) v.life = Math.min(3, v.life + 1);
      if (i === 3 && enemy) enemy.slow = 180;
      v.cool = 480;
    }
    if (!bot) pads[i].dash = false;
    if (free && dist(v, mid) > radius && d.frame % 180 === 0) v.life--;
  });
  d.shots = d.shots.filter((b) => {
    b.x += b.dx;
    b.y += b.dy;
    if (++b.age > 60 || d.walls.some((w) => dist(b, w) < 18)) return false;
    const p = d.p.find((v) => v.team !== b.team && v.life > 0 && dist(v, b) < 12);
    if (!p) return true;
    if (!p.shield) {
      p.life--;
      if (free) p.shield = [108, 90, 72][s.mode];
      if (!p.life) {
        if (p.load && !free && d.items.length < 25) d.items.push({ x: p.x, y: p.y });
        if (!free) p.load = 0;
        p.rest = 180;
      }
    }
    return false;
  });
  // A barrier spends inventory, not points already earned for surviving rivals.
  s.score = free ? d.p.slice(1).filter((p) => !p.life).length * 100 + d.p[0].load : d.points[0];
  if (free) {
    const live = d.p.filter((p) => p.life > 0);
    if (live.length <= 1 || !d.p[0].life || d.frame >= 9000) {
      const best = live.sort((a, b) => b.life - a.life || b.load - a.load)[0];
      const tied = live.filter((v) => v.life === best.life && v.load === best.load);
      s.end = !live.length ? "draw" : !tied.includes(d.p[0]) ? "loss" : tied.length > 1 ? "draw" : "win";
      if (s.end === "win") s.score = 700 + d.p[0].load;
      s.winner = `${d.p[0].life} ♥ · ${d.p[0].load} ◆ · ${(d.frame / 60).toFixed(1)} s`;
    }
  } else if (Math.max(...d.points) >= 10 || d.frame >= 7200) {
    s.end =
      d.points[0] === d.points[1]
        ? "draw"
        : d.points[0] > d.points[1]
          ? "win"
          : s.players === 1 || s.mode === 0
            ? "loss"
            : "done";
    s.winner = d.points.join(" – ");
  }
}
export function Arena(o: Options) {
  const free = battle(o.run),
    pads = usePads();
  const surface = useRef<SVGSVGElement>(null);
  const keys = useRef([false, false]);
  const pulse = useRef<number | null>(null);
  useEffect(() => {
    if (o.paused) {
      pulse.current = null;
      keys.current.fill(false);
    }
  }, [o.paused]);
  const { d } = useLive<Island>(o, (s, d) => {
    if (
      s.players === 1 &&
      !s.event &&
      !d.frame &&
      !pads[0].x &&
      !pads[0].y &&
      !pads[0].dash &&
      !keys.current.some(Boolean) &&
      pulse.current === null
    )
      return;
    step(s, d, pads, keys.current[0] || pulse.current !== null, keys.current[1]);
    keys.current.fill(false);
  });
  function skill(wall: boolean) {
    keys.current[Number(wall)] = true;
  }
  const radius = 215 - Math.floor(d.frame / 1500) * 33;
  return (
    <>
      <p>
        {!d.frame && o.run.players === 1
          ? o.t("Táhni prstem po mapě", "Drag on the map")
          : free
            ? `◆ ${d.p[0].load} · ${d.p[0].life} ♥ · ${d.p.filter((p) => p.life).length}/8`
            : d.points.join(" – ")}{" "}
        · {Math.ceil((free ? 150 : 120) - d.frame / 60)} s
      </p>
      <svg
        ref={surface}
        role="img"
        aria-label={o.t("Aréna", "Arena")}
        className="tankmap"
        viewBox="0 0 320 320"
        data-ground={free ? "last" : "spring"}
      >
        {free ? (
          <>
            <circle cx="160" cy="160" r={radius} fill="#344f64" fillOpacity=".76" stroke="white" />
            <circle
              cx="160"
              cy="160"
              r={Math.max(0, radius - 33)}
              fill="none"
              stroke="#ffe096"
              strokeDasharray="4 4"
            />
          </>
        ) : (
          [0, 1].map((i) => (
            <circle
              key={i}
              cx={base(i).x}
              cy={160}
              r="23"
              stroke={shades[i]}
              strokeWidth="4"
              fill="#99c9c1"
            />
          ))
        )}
        {!free &&
          d.p.map((p, i) =>
            i < o.run.players && p.life > 0 && p.load > 0 ? (
              <path
                key={i}
                d={`M${p.x} ${p.y}L${base(p.team).x} 160`}
                stroke={shades[p.team]}
                strokeWidth="2"
                strokeDasharray="4 5"
              />
            ) : null,
          )}
        {free && d.p[0].load >= 2 && (
          <rect
            x={cap(d.p[0].x + 31 * d.p[0].dx) - 14}
            y={cap(d.p[0].y + 31 * d.p[0].dy) - 14}
            width={28}
            height={28}
            stroke={wallTarget(d) ? "#fff1cd" : "#ee4f39"}
            strokeWidth="2"
            strokeDasharray="4 3"
            fill="none"
          />
        )}
        {d.items.map((p, i) => (
          <Stamp key={i} name={free ? "shine" : "drop"} x={p.x} y={p.y} size={free ? 18 : 22} />
        ))}
        {d.walls.map((p, i) => (
          <g key={i} transform={`translate(${p.x} ${p.y})`}>
            <path
              d="M-17 1L-9 -14L7 -15L16 -6L14 10L0 16L-13 12Z"
              stroke="#192a29"
              strokeWidth="2"
              fill="#849997"
            />
            <path d="M-9 -13L2 -2L16 -6L7 -15Z" fill="#c6d5bd" />
          </g>
        ))}
        {d.p.map(
          (p, i) =>
            p.life > 0 && (
              <g key={i} transform={`translate(${p.x} ${p.y})`}>
                <ellipse cy="9" rx="11" ry="5" fill="#12152e45" />
                <path
                  d={
                    [
                      "M-10 0L-10 -13L-4 -9H4L10 -13V1A10 10 0 0 1 -10 1Z",
                      "M-10 2Q-10 -12 -3 -9Q0 -17 3 -9Q10 -12 10 2A10 10 0 0 1 -10 2Z",
                      "M-11 0L-7 -10L0 -7L7 -10L11 0L7 9H-7Z",
                      "M0 -12Q-21 7 0 11Q21 7 0 -12Z",
                    ][i % 4]
                  }
                  fill={free ? (i ? "#dd556a" : "#299b96") : shades[p.team]}
                  stroke={p.shield ? "#ffca4c" : "white"}
                  strokeWidth={p.shield ? 4 : 2}
                />
                {i < o.run.players && (
                  <circle
                    r="15"
                    stroke="#fff1cd"
                    fill="none"
                    strokeWidth="2"
                    strokeDasharray={`${94 * (1 - (free ? p.shot / 39 : p.cool / 480))} 95`}
                  />
                )}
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
                <text y="4" fontSize="12" textAnchor="middle" fill="white">
                  {free ? i + 1 : symbols[i]}
                </text>
                <path d={`M-8 -18h${p.life * 5}`} stroke="#fff" strokeWidth="3" />
                {!!p.load && <circle cx="8" cy="7" r="4" fill="#ffee60" />}
              </g>
            ),
        )}
        {d.shots.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="4" fill="#ffffbf" />
        ))}
      </svg>
      <Pads
        surface={surface}
        gesture={free ? "move" : "tap"}
        players={o.run.players}
        pads={pads}
        paused={o.paused}
      />
      {free ? (
        <div className="choices">
          <button
            onPointerDown={(e) => {
              if (pulse.current !== null || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              pulse.current = e.pointerId;
              skill(false);
            }}
            onPointerUp={(e) => {
              if (pulse.current === e.pointerId) pulse.current = null;
            }}
            onPointerCancel={(e) => {
              if (pulse.current === e.pointerId) pulse.current = null;
            }}
            onLostPointerCapture={(e) => {
              if (pulse.current === e.pointerId) pulse.current = null;
            }}
            onClick={(e) => {
              if (!e.detail) skill(false);
            }}
          >
            {pulse.current !== null ? o.t("Pulsuje", "Pulsing") : o.t("Drž puls", "Hold pulse")}
          </button>
          <button disabled={d.p[0].load < 2 || !wallTarget(d)} onClick={() => skill(true)}>
            {o.t("Zeď", "Wall")} · 2
          </button>
        </div>
      ) : (
        <div className="choices">
          {d.p.slice(0, o.run.players).map((v, i) => (
            <button
              key={i}
              disabled={v.cool > 0 || v.life <= 0}
              onClick={() => {
                pads[i].dash = true;
              }}
            >
              {i === 0 ? o.t("Štít", "Shield") : o.t("Skok", "Jump")}
              {v.cool > 0 && ` · ${Math.ceil(v.cool / 60)} s`}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
