import { Stamp } from "../../shared/ink";
import { useRef } from "react";
import { z } from "zod";
import { random, type Game, type Options, type Run } from "../../core/rules";
import { useLive } from "../../shared/live";
const dot = z.strictObject({ x: z.number(), y: z.number(), c: z.int().min(0).max(4) });
const schema = z.strictObject({
  frame: z.int(),
  balls: z.array(dot.extend({ vx: z.number(), vy: z.number() })).max(32),
  paint: z.array(dot).max(100),
});
export type Paint = z.infer<typeof schema>;
type Pt = [number, number];
export function stroke(s: Run, d: Paint, [x, y]: Pt, [u, v]: Pt) {
  const dx = u - x,
    dy = v - y;
  let count = 0;
  d.balls = d.balls.filter((b) => {
    const f = Math.max(0, Math.min(1, ((b.x - x) * dx + (b.y - y) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(x + f * dx - b.x, y + f * dy - b.y) > (s.mode === 0 && b.c ? 25 : 19)) return true;
    if (!b.c) {
      if (s.mode) s.score = Math.max(0, s.score - 3);
    } else {
      count++;
      s.score++;
    }
    d.paint.push({ x: b.x, y: b.y, c: b.c });
    d.paint = d.paint.slice(-100);
    return false;
  });
  return count;
}
export function step(s: Run, d: Paint) {
  const interval = [41, 30, 22][s.mode];
  const burst = d.frame % (interval * 8);
  // A fast group every eighth launch creates a short chance for a three-ball stroke.
  if (d.frame % interval === 0 || burst === 6 || burst === 12) {
    const x = 30 + random(s, 240);
    d.balls.push({
      x,
      y: 430,
      vx: (150 - x) * 0.01,
      vy: -5 - random(s, 26) / 10,
      c: burst <= 12 ? 1 + random(s, 4) : random(s, 5),
    });
  }
  d.balls = d.balls.filter((b) => {
    b.vy += 0.067;
    b.y += b.vy;
    b.x += b.vx;
    return b.y < 460;
  });
  if (++d.frame === 3600) s.end = "done";
}
const colors = ["#192a29", "#d94329", "#247565", "#efb73b", "#427e9d"];
function Board(o: Options) {
  const played = useRef(false);
  const { d, s, act } = useLive<Paint>(o, (s, d) => {
    if (!played.current && d.frame === 36 && s.mode !== 2 && !s.score && !d.paint.length) return;
    step(s, d);
  });
  const bonus = useRef({ n: 0, until: 0 });
  const points = useRef(new Map<number, { last: Pt; hits: number; trail: Pt[] }>());
  function point(e: React.PointerEvent<SVGSVGElement>): Pt {
    const pos = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()?.inverse());
    return [pos.x, pos.y];
  }
  function cut(e: React.PointerEvent<SVGSVGElement>) {
    const p = points.current.get(e.pointerId);
    if (!p) return;
    const q = point(e);
    act((v, s) => {
      p.hits += stroke(s, v, p.last, q);
    });
    p.trail.push(q);
    if (p.trail.length > 7) p.trail.shift();
    p.last = q;
  }
  return (
    <>
      <p>
        {s.score} · {Math.ceil(60 - d.frame / 60)} s{" "}
        {d.frame < bonus.current.until && `★ +${bonus.current.n}`}
      </p>
      <svg
        role="img"
        aria-label={o.t("Plátno", "Canvas")}
        viewBox="0 0 300 420"
        className="stage"
        onPointerDown={(e) => {
          played.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          points.current.set(e.pointerId, { last: point(e), hits: 0, trail: [point(e)] });
          cut(e);
        }}
        onPointerMove={cut}
        onPointerUp={(e) => {
          cut(e);
          const n = points.current.get(e.pointerId)?.hits ?? 0;
          if (n >= 3)
            act((_, s) => {
              s.score += n;
              bonus.current = { n, until: d.frame + 45 };
            });
        }}
        onPointerCancel={(e) => points.current.delete(e.pointerId)}
        onLostPointerCapture={(e) => points.current.delete(e.pointerId)}
      >
        {d.paint.map((p, i) => (
          <g key={i} fill={colors[p.c]} opacity=".4" transform={`translate(${p.x} ${p.y}) rotate(${i * 23})`}>
            <ellipse rx="23" ry="15" />
            <circle cx="23" cy="-14" r="5" />
            <circle cx="-16" cy="21" r="3" />
          </g>
        ))}
        {d.balls.map((b, i) => (
          <g key={i} transform={`translate(${b.x} ${b.y})`}>
            <path d="M0 24Q-7 32 0 42" stroke="#192a29" fill="none" />
            <Stamp name={`balloon${b.c}`} size={50} />
          </g>
        ))}
        {Array.from(points.current, ([id, p]) => (
          <polyline
            key={id}
            fill="none"
            stroke={p.hits >= 3 ? "#efb73b" : "#247565"}
            strokeLinecap="round"
            strokeWidth={5}
            points={p.trail.join(" ")}
          />
        ))}
      </svg>
      <small>
        {!s.score
          ? o.t("Přejeď přes balónky. Vyhni se křížkům.", "Swipe through balloons. Avoid crosses.")
          : o.t("Tři balónky jedním tahem přidají bonus.", "Swipe through three balloons for a bonus.")}
      </small>
    </>
  );
}
export const paint: Game = {
  id: "G38",
  title: ["Švih štětcem", "Paint Swipe"],
  cats: [3],
  action: true,
  goal: [
    "Kolik balónků zvládneš prasknout za minutu? Inkoust s křížkem ti ubere tři body.",
    "Slice balloons in one minute. Ink marked with a cross costs three points.",
  ],
  hint: [
    "Přejeď prstem přes balónky. Za tři jedním tahem získáš body navíc.",
    "Swipe across several balloons at once.",
  ],
  easy: ["Zásah inkoustu tě nestojí žádné body.", "No penalty for ink."],
  hard: ["Ve vzduchu je víc balónků najednou.", "More balloons at once."],
  init: () => ({ frame: 0, balls: [], paint: [] }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
