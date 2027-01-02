import { Stamp } from "../../shared/ink";
import { useEffect, useRef } from "react";
import { z } from "zod";
import { random, type Game, type Options, type Run } from "../../core/rules";
import { useLive } from "../../shared/live";
import { symbols } from "../../shared/arena";
const circle = z.strictObject({
  x: z.number().min(0).max(340),
  y: z.number().min(0).max(400),
  r: z.number().positive().max(80),
});
const planet = circle.extend({ points: z.number().nonnegative() });
const schema = z.strictObject({
  frame: z.int().nonnegative(),
  items: z.array(circle).max(130),
  p: z.array(planet).length(4),
});
export type Port = z.infer<typeof schema>;
type Circle = z.infer<typeof circle>;
const distance = (a: Circle, b: Circle) => Math.hypot(a.x - b.x, a.y - b.y);
export function absorb(d: Port, solo = false) {
  const gains = [0, 0, 0, 0];
  d.items = d.items.filter((item) => {
    const dist = d.p.map((p, i) =>
      (!solo || i === 0) && item.r < p.r && distance(item, p) + item.r <= p.r ? distance(item, p) : Infinity,
    );
    const best = Math.min(...dist);
    if (best === Infinity) return true;
    const share = (Math.PI * item.r ** 2) / dist.filter((v) => v === best).length;
    dist.forEach((v, i) => {
      if (v === best) gains[i] += share;
    });
    return false;
  });
  d.p.forEach((p, i) => {
    p.points += gains[i];
    p.r = Math.min(60, Math.sqrt(225 + p.points * 0.21));
  });
}
export function step(s: Run, d: Port, dx: number, dy: number) {
  d.frame++;
  for (const [i, p] of d.p.entries()) {
    if (i > 0) {
      if (s.mode === 0) continue;
      let nearest: Circle | undefined;
      for (const item of d.items)
        if (item.r < p.r && (!nearest || distance(p, item) < distance(p, nearest))) nearest = item;
      if (!nearest) continue;
      dx = nearest.x - p.x;
      dy = nearest.y - p.y;
    }
    const factor = (i ? (s.mode === 2 ? 1.55 : 1.08) : 1.75) / Math.max(1, Math.hypot(dx, dy));
    p.x = Math.min(340, Math.max(0, p.x + dx * factor));
    p.y = Math.min(400, Math.max(0, p.y + dy * factor));
  }
  absorb(d, s.mode === 0);
  s.score = Math.round(d.p[0].points);
  if (s.mode !== 0 && d.items.length <= 5 && d.frame < 7200) {
    // Leave space around the players so each fresh delivery is up for grabs.
    for (let i = 0; i < 56; i++) {
      const item = {
        x: 20 + random(s, 300),
        y: 20 + random(s, 360),
        r: i < 30 ? 5 + random(s, 8) : 12 + random(s, 14),
      };
      if (d.p.every((p) => distance(p, item) > p.r)) d.items.push(item);
    }
    s.steps++;
  }
  if (s.mode === 0 ? !d.items.length : d.frame >= 7200) {
    s.end = d.p.every((p) => p.points <= d.p[0].points) ? "win" : "done";
    if (s.mode !== 0) s.winner = d.p.map((p) => Math.round(p.points)).join(" – ");
  }
}
function Board(o: Options) {
  const vector = useRef([0, 0]),
    start = useRef([0, 0]),
    keys = useRef(new Set<string>());
  const { d, s, act } = useLive<Port>(o, (s, d) => {
    const key = (a: string, b: string) => Number(keys.current.has(a) || keys.current.has(b));
    const x = vector.current[0] + key("ArrowRight", "d") - key("ArrowLeft", "a");
    const y = vector.current[1] + key("ArrowDown", "s") - key("ArrowUp", "w");
    if (!d.frame && !x && !y && !s.event) return;
    step(s, d, x, y);
  });
  useEffect(() => {
    if (o.paused) {
      vector.current = [0, 0];
      keys.current.clear();
      return;
    }
    const fn = (e: KeyboardEvent) => {
      if (e.key.startsWith("Arrow")) e.preventDefault();
      if (e.type === "keydown") keys.current.add(e.key);
      else keys.current.delete(e.key);
    };
    window.addEventListener("keydown", fn);
    window.addEventListener("keyup", fn);
    return () => {
      window.removeEventListener("keydown", fn);
      window.removeEventListener("keyup", fn);
    };
  }, [o.paused]);
  return (
    <>
      <p>
        {s.mode !== 0 && `${Math.ceil(120 - d.frame / 60)} s · `}
        {s.score} ·{" "}
        {s.mode === 0 ? (
          d.items.length
        ) : (
          <>
            {o.t("Pořadí", "Rank")} {1 + d.p.filter((p) => p.points > d.p[0].points).length}/4
          </>
        )}
      </p>
      <svg
        className="port"
        role="img"
        aria-label={o.t("Přístav", "Spaceport")}
        viewBox="0 0 340 400"
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = [e.clientX, e.clientY];
        }}
        onPointerMove={(e) => {
          if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId)) {
            const dx = e.clientX - start.current[0],
              dy = e.clientY - start.current[1],
              n = Math.hypot(dx, dy);
            if (n > 38) start.current = [e.clientX - (38 * dx) / n, e.clientY - (38 * dy) / n];
            vector.current = n < 3 ? [0, 0] : [dx / 15, dy / 15];
          }
        }}
        onPointerUp={(e) => {
          if (e.isPrimary) vector.current = [0, 0];
        }}
        onPointerCancel={(e) => {
          if (e.isPrimary) vector.current = [0, 0];
        }}
        onLostPointerCapture={(e) => {
          if (e.isPrimary) vector.current = [0, 0];
        }}
      >
        {s.mode !== 0 &&
          d.p.slice(1).map((p, k) => {
            const i = k + 1;
            return (
              <g key={i}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={p.r}
                  fill="#100f38"
                  stroke={["#fff1cd", "#ff8899", "#fed96b", "#eba3ff"][i]}
                  strokeWidth="4"
                />
                <text x={p.x} y={p.y + 4} fontSize={12} textAnchor="middle" fill="white">
                  {symbols[i]}
                </text>
              </g>
            );
          })}
        {d.items.map((v, i) => (
          <g key={i} transform={`translate(${v.x} ${v.y}) scale(${v.r / 10})`}>
            <path
              d="M0 -9 8 -4V5L0 9 -8 5V-4Z"
              fill={v.r < d.p[0].r ? "#efb73b" : "#769da9"}
              stroke={v.r < d.p[0].r ? "#fff1cd" : "#427e9d"}
            />
            <path d="M-8 -4 0 0 8 -4V5L0 9 -8 5Z" fill="#57244866" />
            <path d="M0 0V9" stroke="#fff9" />
          </g>
        ))}
        <circle cx={d.p[0].x} cy={d.p[0].y} r={d.p[0].r} stroke="#fff1cd" strokeWidth={2} fill="none" />
        <Stamp name="hungry" x={d.p[0].x} y={d.p[0].y} size={d.p[0].r * 2.15} />
        {!d.frame && (
          <text
            x={d.p[0].x}
            y={d.p[0].y + 33}
            textAnchor="middle"
            fill="#fff1cd"
            fontSize="18"
            fontWeight="900"
          >
            {o.t("Ty", "You")}
          </text>
        )}
        {Math.hypot(...vector.current) > 0 && (
          <path
            transform={`translate(${d.p[0].x} ${d.p[0].y}) rotate(${(Math.atan2(vector.current[1], vector.current[0]) * 180) / Math.PI}) translate(${d.p[0].r + 2} 0)`}
            d="M0 -7L12 0L0 7Z"
            stroke="#142344"
            strokeWidth="2"
            fill="#ffdf74"
          />
        )}
      </svg>
      <small>
        {!d.frame ? (
          o.t("Táhni ke žluté zásilce a drž prst na ploše.", "Drag to start. Cover a yellow parcel.")
        ) : s.mode === 0 || !s.score ? (
          o.t("Táhni ke žluté zásilce a celou ji zakryj.", "Drag to steer or use WASD.")
        ) : (
          <>
            {o.t("Vlna", "Wave")} {s.steps + 1} · {o.t("Nejlepší soupeř", "Best rival")}{" "}
            {Math.round(Math.max(...d.p.slice(1).map((p) => p.points)))}
          </>
        )}
      </small>
      {s.mode === 0 && (
        <button
          onClick={() =>
            act((_, s) => {
              s.end = "done";
            })
          }
        >
          {o.t("Dokončit", "Finish")}
        </button>
      )}
    </>
  );
}
export const port: Game = {
  id: "G20",
  cats: [3, 5],
  action: true,
  title: ["Hladová planeta", "Hungry Planet"],
  goal: [
    "Za dvě minuty nasbírej víc bodů než soupeři. S každou spolknutou zásilkou rosteš.",
    "Swallow smaller parcels completely and score the most in 120 seconds.",
  ],
  hint: [
    "Táhni prstem k menší zásilce. Spolkneš ji, až ji celou zakryješ. Začni těmi nejmenšími.",
    "Drag to move. Release to stop.",
  ],
  easy: ["Hraješ bez soupeřů a bez časového limitu.", "Free cleanup with no timer."],
  hard: ["Soupeři se pohybují rychleji.", "Faster rivals."],
  init: (s) => ({
    frame: 0,
    p: [
      [30, 30],
      [310, 370],
      [310, 30],
      [30, 370],
    ].map(([x, y]) => ({ x, y, r: 15, points: 0 })),
    items: Array.from({ length: 115 }, (_, i) => ({
      x: 20 + random(s, 300),
      y: 20 + random(s, 360),
      r: i < 60 ? 4 + random(s, 5) : 9 + random(s, 13),
    })),
  }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
