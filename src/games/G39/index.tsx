import { Stamp } from "../../shared/ink";
import { useEffect } from "react";
import { z } from "zod";
import { random, type Game, type Options, type Run } from "../../core/rules";
import { useLive } from "../../shared/live";
const schema = z.strictObject({
  y: z.number(),
  vy: z.number(),
  frame: z.int(),
  gates: z.array(z.strictObject({ x: z.number(), y: z.number(), passed: z.boolean() })).length(3),
});
export type Night = z.infer<typeof schema>;
export function flap(d: Night) {
  d.vy = -3.6;
  if (!d.frame) d.frame = 1;
}
const gap = (s: Run) => Math.max(52, [93, 78, 67][s.mode] - Math.floor(s.score / 10) * 4);
export function step(s: Run, d: Night) {
  if (!d.frame) return;
  d.frame++;
  d.vy += 0.135;
  d.y += d.vy;
  if (d.y > 405 || d.y < 14) {
    s.end = "done";
    return;
  }
  for (const g of d.gates) {
    g.x -=
      1.7 +
      0.17 * Math.sin(d.frame * 0.013) +
      Math.min(0.32, Math.floor(s.score / 10) * [0, 0.04, 0.08][s.mode]);
    if (Math.abs(g.x - 68) < 27 && Math.abs(g.y - d.y) + 14 >= gap(s)) {
      s.end = "done";
      return;
    }
    if (!g.passed && g.x + 14 < 54) {
      g.passed = true;
      s.score++;
    }
  }
  if (d.gates[0].x < -15) {
    const last = d.gates[2];
    d.gates.shift();
    d.gates.push({
      x: last.x + 179,
      y: Math.max(96, Math.min(324, last.y + random(s, 111) - 55)),
      passed: false,
    });
  }
}
function Board(o: Options) {
  const { d, s, act } = useLive<Night>(o, step);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) act(flap);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const next = d.gates.find((g) => !g.passed);
  const lift =
    d.frame > 0 && s.mode !== 2 && s.score < 3 && next && d.vy > 0 && d.y + 10 * d.vy + 7 >= next.y + 12;
  return (
    <>
      <p>
        {o.t("Brány", "Gates")} · {s.score}
      </p>
      <button
        className="flight"
        aria-label={o.t("Vzlétnout", "Fly")}
        onPointerDown={(e) => {
          if (e.isPrimary) act(flap);
        }}
        onClick={(e) => {
          if (!e.detail) act(flap);
        }}
      >
        <svg viewBox="0 0 300 420" aria-hidden="true">
          {d.gates.map((g, i) => (
            <g key={i} transform={`translate(${g.x} ${g.y})`}>
              {s.mode !== 2 && <path d="M-9 0H9" stroke="#fff1cd" strokeWidth="3" />}
              <path d={`M0 -430V-${gap(s)}M0 430V${gap(s)}`} stroke="#a75635" strokeWidth="28" />
              <path
                d={`M0 -430V-${gap(s)}M0 430V${gap(s)}`}
                stroke="#efb73b"
                strokeWidth="23"
                strokeDasharray="9 7"
              />
            </g>
          ))}
          {!!d.frame &&
            s.mode !== 2 &&
            [8, 14, 20].map((n) => (
              <circle
                key={n}
                cx={68 + 1.7 * n}
                cy={d.y + n * d.vy + (0.135 * n * (n + 1)) / 2}
                r={3}
                fill="#fff1cd"
                opacity={1 - n / 30}
              />
            ))}
          <g transform={`translate(68 ${d.y})`}>
            <Stamp name="lantern" size={36} />
            {(!d.frame || lift) && (
              <path d="M25 5L25 -23L17 -13M25 -23L33 -13" stroke="#fff1cd" strokeWidth="3" fill="none" />
            )}
          </g>
        </svg>
      </button>
      <small>
        {d.frame
          ? lift
            ? o.t("Teď klepni!", "Tap now!")
            : o.t("Nech lampion klesat mezi klepnutími.", "Let it drift down between taps.")
          : o.t("Klepni a lampion vzlétne.", "Tap to launch")}
      </small>
    </>
  );
}
export const lantern: Game = {
  id: "G39",
  title: ["Let lampionu", "Lantern Flight"],
  action: true,
  cats: [3],
  goal: [
    "Kolika branami proletíš s lampionem, než se dotkneš okraje nebo země?",
    "Pass through as many gates as possible without hitting the ground.",
  ],
  hint: [
    "Klepni na oblohu a lampion vzlétne. Každým klepnutím ho zvedneš, mezi klepnutími klesá.",
    "Tap to start and tap again to climb.",
  ],
  easy: ["Brány mají širší otvory.", "Larger gaps."],
  hard: ["Brány mají užší otvory.", "Tighter gates."],
  init: () => ({
    y: 220,
    vy: 0,
    frame: 0,
    gates: [245, 424, 603].map((x, i) => ({ x, y: 200 - i * 30, passed: false })),
  }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
