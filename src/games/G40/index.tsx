import { useRef } from "react";
import { Stamp } from "../../shared/ink";
import { z } from "zod";
import { random, type Game, type Options, type Run } from "../../core/rules";
import { useLive } from "../../shared/live";
import { useMotion } from "../../shared/stage";
const schema = z.strictObject({
  y: z.number(),
  x: z.number(),
  v: z.number(),
  top: z.number(),
  frame: z.int(),
  branches: z
    .array(z.strictObject({ x: z.number(), y: z.number(), motion: z.boolean(), weak: z.boolean() }))
    .min(1)
    .max(20),
});
export type Forest = z.infer<typeof schema>;
function append(s: Run, d: Forest) {
  const last = d.branches[d.branches.length - 1];
  d.branches.push({
    x: last.y === 0 ? 150 : Math.min(244, Math.max(56, last.x + random(s, 133) - 66)),
    y: last.y + [62, 72, 80][s.mode],
    motion: last.y > 450 && random(s, 4) === 1,
    weak: last.y > 300 && random(s, 5) === 1,
  });
}
function xAt(b: Forest["branches"][0], frame: number) {
  return b.x + (b.motion ? Math.sin(frame * 0.023) * 17 : 0);
}
export function step(s: Run, d: Forest, x: number) {
  d.frame++;
  d.x = Math.min(288, Math.max(12, d.x + x * 3.4));
  const prev = d.y;
  d.v -= 0.24;
  d.y += d.v;
  if (d.v < 0)
    for (const b of d.branches) {
      if (prev >= b.y && d.y <= b.y && (b.y === 0 || Math.abs(d.x - xAt(b, d.frame)) <= 41)) {
        d.y = b.y;
        d.v = 7.6;
        if (b.weak) d.branches = d.branches.filter((v) => v !== b);
        break;
      }
    }
  d.top = Math.max(d.top, d.y);
  s.score = Math.floor(d.top / 10);
  if (d.y < d.top - 280) {
    s.end = "done";
    return;
  }
  while (d.branches[d.branches.length - 1].y < d.top + 340) append(s, d);
  d.branches = d.branches.filter((b) => b.y > d.top - 300);
}
function Board(o: Options) {
  const { m, handlers } = useMotion(o.paused, true);
  const started = useRef(false);
  const { s, d } = useLive<Forest>(o, (s, d) => {
    if (d.frame || m.current.x || started.current) step(s, d, m.current.x);
  });
  const offset = Math.max(360, d.top + 140);
  return (
    <>
      <p>
        {s.score} m · {o.t("Další cíl", "Next goal")} {50 * (1 + Math.floor(s.score / 50))} m
      </p>
      <svg
        role="img"
        aria-label={o.t("Koruny", "Canopy")}
        className="stage"
        viewBox="0 0 300 420"
        {...handlers}
        onPointerDown={(e) => {
          started.current = true;
          handlers.onPointerDown(e);
        }}
      >
        <path
          d="M135 404H165M41 397L32 404L41 411M259 397L268 404L259 411"
          fill="none"
          stroke="#192a29"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d={`M${d.x} ${offset - d.y}v70`} stroke="#192b2a80" strokeWidth="2" strokeDasharray="4 5" />
        {d.branches.map((b) => (
          <g key={b.y} transform={`translate(${xAt(b, d.frame)} ${offset - b.y})`}>
            <Stamp name="twig" x={-23} y={-4} size={29} />
            <rect
              x={b.y === 0 ? -150 : -40}
              y="0"
              width={b.y === 0 ? 300 : 80}
              height="10"
              rx="5"
              fill="#986237"
            />
            <path
              d={b.y === 0 ? "M-148 0H148" : "M-38 0H38"}
              stroke={b.weak ? "#d4753c" : "#259452"}
              strokeWidth="6"
              strokeDasharray={b.weak ? "10 6" : "none"}
            />
          </g>
        ))}
        <g transform={`translate(${d.x} ${offset - d.y - 13})`}>
          <path d="M-6 7Q-29 12 -23 -9" fill="none" stroke="#192b2a" strokeWidth="5" strokeLinecap="round" />
          <Stamp name="mourek" size={35} />
        </g>
      </svg>
      <small>
        {!d.frame
          ? o.t("Klepni doprostřed pro první skok.", "Tap the center to jump.")
          : o.t("Drž vlevo či vpravo. Uprostřed zastavíš.", "Hold left or right. Center to stop.")}
      </small>
    </>
  );
}
export const jumper: Game = {
  id: "G40",
  title: ["Skokan v korunách", "Canopy Jumper"],
  action: true,
  cats: [3],
  goal: [
    "Vyskákej po větvích co nejvýš. Prasklá větev tě unese jen jednou.",
    "Bounce as high as possible. Cracked branches last one jump.",
  ],
  hint: [
    "Klepni doprostřed a kočka začne skákat. Podrž prst vlevo nebo vpravo a naveď ji na další větev.",
    "Hold left or right or use the arrow keys.",
  ],
  easy: ["Větve jsou blíž u sebe.", "Shorter jumps."],
  hard: ["Mezi větvemi jsou větší mezery.", "Larger gaps."],
  init: (s) => {
    const d: Forest = {
      x: 150,
      y: 0,
      v: 7.6,
      frame: 0,
      top: 0,
      branches: [{ x: 150, y: 0, motion: false, weak: false }],
    };
    for (let k = 0; k < 6; k++) append(s, d);
    return d;
  },
  valid: (d) => schema.safeParse(d).success,
  Board,
};
