import { Stamp } from "../../shared/ink";
import { z } from "zod";
import { random, type Game, type Options, type Run } from "../../core/rules";
import { useLive } from "../../shared/live";
import { useEffect } from "react";
const ball = z.strictObject({
  x: z.number(),
  y: z.number(),
  vx: z.number(),
  vy: z.number(),
  kind: z.int().min(1).max(10),
  rest: z.int().nonnegative(),
});
const schema = z.strictObject({
  balls: z.array(ball).max(300),
  x: z.number(),
  kind: z.int().min(1).max(5),
  next: z.int().min(1).max(5),
  over: z.int().nonnegative(),
  can: z.boolean(),
});
type Fruit = z.infer<typeof ball>;
export type Bowl = z.infer<typeof schema>;
const radius = (v: number) => 10 + v * 3.4;
const clamp = (x: number, r: number, w: number) => Math.max(r, Math.min(w - r, x));
export function drop(d: Bowl, s: Run) {
  if (!d.can) return;
  d.balls.push({
    x: clamp(d.x, radius(d.kind), s.mode === 2 ? 255 : 300),
    y: 31,
    vx: 0,
    vy: 0,
    kind: d.kind,
    rest: 0,
  });
  d.can = false;
  d.kind = d.next;
  d.x = clamp(d.x, radius(d.kind), s.mode === 2 ? 255 : 300);
  d.next = 1 + random(s, 5);
  s.steps++;
}
export function step(s: Run, d: Bowl) {
  const w = s.mode === 2 ? 255 : 300;
  const gone = new Set<Fruit>(),
    born: Fruit[] = [];
  const positions = d.balls.map((b) => [b.x, b.y]);
  for (const b of d.balls) {
    const r = radius(b.kind);
    b.vy = Math.min(b.vy + 0.21, 7);
    b.vx *= 0.985;
    b.x += b.vx;
    b.y += b.vy;
    if (b.y > 400 - r) {
      b.y = 400 - r;
      b.vy *= -0.1;
      if (b === d.balls.at(-1)) d.can = true;
    }
    if (b.x < r || b.x > w - r) {
      b.x = clamp(b.x, r, w);
      b.vx *= -0.38;
      if (b === d.balls.at(-1)) d.can = true;
    }
  }
  for (let pass = 0; pass < 4; pass++)
    for (let i = 0; i < d.balls.length; i++)
      for (let j = i + 1; j < d.balls.length; j++) {
        const a = d.balls[i],
          b = d.balls[j];
        if (gone.has(a) || gone.has(b)) continue;
        const dx = b.x - a.x,
          dy = b.y - a.y,
          len = Math.hypot(dx, dy),
          extra = radius(a.kind) + radius(b.kind) - len;
        if (extra < 0) continue;
        if (j === d.balls.length - 1) d.can = true;
        if (a.kind === b.kind) {
          gone.add(a);
          gone.add(b);
          s.score += 2 ** a.kind;
          if (a.kind < 10)
            born.push({ kind: a.kind + 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, vx: 0, vy: -0.8, rest: 0 });
          continue;
        }
        const nx = len ? dx / len : 1,
          ny = len ? dy / len : 0;
        const impulse = Math.max(0, ((a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * 0.55);
        for (const [v, k] of [
          [a, -1],
          [b, 1],
        ] as const) {
          v.x = clamp(v.x + (nx * k * extra) / 2, radius(v.kind), w);
          v.y = Math.min(400 - radius(v.kind), v.y + (ny * k * extra) / 2);
          v.vx += k * impulse * nx;
          v.vy += k * impulse * ny;
        }
      }
  // Contacts cancel gravity through position corrections, not just velocity.
  d.balls.forEach((b, i) => {
    const [x, y] = positions[i];
    b.rest = Math.hypot(b.x - x, b.y - y) < 0.65 ? b.rest + 1 : 0;
  });
  d.balls = d.balls.filter((v) => !gone.has(v)).concat(born);
  d.over = d.balls.some((b) => b.rest > 10 && b.y - radius(b.kind) < 76) ? d.over + 1 : 0;
  if (d.over >= 120) s.end = "done";
}
function Slice({ x, y, v }: { x: number; y: number; v: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${radius(v) / 20})`}>
      <circle r="19" fill="#fff1cd" />
      <Stamp name={`fruit${v}`} y={-1} size={47} />
    </g>
  );
}
function Board(o: Options) {
  const { d, act, s } = useLive<Bowl>(o, step),
    w = s.mode === 2 ? 255 : 300;
  const landing = d.balls.reduce((y, b) => {
    const dx = b.x - d.x,
      r = radius(b.kind) + radius(d.kind);
    return Math.abs(dx) < r ? Math.min(y, b.y - Math.sqrt(r * r - dx * dx)) : y;
  }, 400 - radius(d.kind));
  function aim(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    act((v) => {
      v.x = clamp(((e.clientX - rect.left) * w) / rect.width, radius(v.kind), w);
    });
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) act(drop);
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight")
        act((v) => {
          v.x = clamp(v.x + (e.key === "ArrowLeft" ? -8 : 8), radius(v.kind), w);
        });
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <>
      <p>
        {o.t("Další plod", "Next fruit")}{" "}
        <svg aria-label={String(d.next)} role="img" width="36" height="32" viewBox="-30 -30 60 60">
          <Slice x={0} y={0} v={d.next} />
        </svg>{" "}
        · {s.score}
      </p>
      <svg
        role="img"
        aria-label={o.t("Mísa", "Bowl")}
        className="bowl"
        viewBox={`0 0 ${w} 400`}
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          aim(e);
        }}
        onPointerMove={(e) => {
          if (e.isPrimary) aim(e);
        }}
        onPointerUp={(e) => {
          if (!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const r = e.currentTarget.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
          aim(e);
          act(drop);
        }}
      >
        <path
          d={`M0 76H${w}`}
          stroke={d.over ? "#be2032" : "#166a68"}
          strokeWidth={d.over ? 4 : 2}
          strokeDasharray="5 5"
        />
        {d.can && (
          <>
            {landing > 54 && (
              <ellipse
                cx={d.x}
                cy={landing}
                rx={radius(d.kind)}
                ry={radius(d.kind)}
                fill="#fff1cd66"
                stroke="#192a29"
                strokeDasharray="3 3"
              />
            )}
            <path d={`M${d.x} 35V${Math.max(35, landing)}`} stroke="#25807c" strokeDasharray="3 5" />
            <Slice x={d.x} y={31} v={d.kind} />
          </>
        )}
        {d.balls.map((b, i) => (
          <Slice key={i} x={b.x} y={b.y} v={b.kind} />
        ))}
      </svg>
      <small>
        {d.over > 0
          ? o.t(
              `Nad čárou · ${((120 - d.over) / 60).toFixed(1)} s`,
              `Above the line · ${((120 - d.over) / 60).toFixed(1)} s`,
            )
          : d.can && d.balls.some((b) => b.kind === d.kind)
            ? o.t("Zkus pustit ovoce na stejný plod.", "Try dropping it on matching fruit.")
            : d.can
              ? o.t(
                  "Zvedni prst nad mísou a ovoce spadne. Mimo mísu tah zrušíš.",
                  "Release inside to drop, outside to cancel.",
                )
              : o.t("Počkej na dopad…", "Wait for landing…")}
      </small>
    </>
  );
}
export const bowl: Game = {
  id: "G05",
  title: ["Ovocná mísa", "Fruit Bowl"],
  cats: [2, 5],
  goal: [
    "Spoj dva stejné plody v jeden větší. Když ovoce zůstane dvě sekundy nad čárou, hra končí.",
    "Merge identical fruits. Keep settled fruit below the line for two seconds.",
  ],
  hint: [
    "Posuň prst nad místo, kam má ovoce spadnout. Zvedni prst a ovoce spadne.",
    "Drag to aim and release to drop.",
  ],
  easy: ["Čára ukazuje, kam ovoce spadne.", "Use the aiming guide."],
  hard: ["Mísa je o 15 % užší.", "The bowl is 15% narrower."],
  init: (s) => ({ balls: [], x: 140, kind: 1 + random(s, 5), next: 1 + random(s, 5), over: 0, can: true }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
