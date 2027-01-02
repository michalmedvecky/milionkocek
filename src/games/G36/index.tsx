import { z } from "zod";
import type { Run, Game, Options } from "../../core/rules";
import { useLive } from "../../shared/live";
import { useMotion, Marble } from "../../shared/stage";
const schema = z.strictObject({
  angle: z.number(),
  y: z.number(),
  vy: z.number(),
  floor: z.int(),
  chain: z.int(),
});
export type Helix = z.infer<typeof schema>;
const tau = Math.PI * 2;
export const floors = (s: Run) => 10 + Math.round(((s.level - 1) * 30) / 19);
// Give each tower its own turns. Keep adjacent gaps within reach after a fast descent.
export const gap = (s: Run, i: number) => {
  const phase = s.level * 0.74;
  const direction = s.level % 2 ? 1 : -1;
  return (phase + direction * (i * (0.89 + s.level * 0.014) + 0.43 * Math.sin(i * 1.53 + phase))) % tau;
};
function delta(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
export function step(s: Run, d: Helix, x: number) {
  d.angle += x * 0.085;
  d.vy += 0.19;
  d.y += d.vy;
  while (d.y >= 0 && d.vy > 0) {
    const a = delta(d.angle + gap(s, d.floor));
    if (Math.abs(a) < [0.85, 0.64, 0.48][s.mode] || d.chain >= 3) {
      if (d.chain >= 3) {
        // The shattered floor absorbs speed, leaving time to aim for the next opening.
        d.chain = 0;
        d.vy = Math.min(d.vy, 3);
      } else d.chain++;
      d.floor++;
      d.y -= 65;
      s.score++;
      if (d.floor >= floors(s)) {
        s.end = "win";
        return;
      }
    } else {
      if (Math.abs(delta(a + 2.55)) < 0.47) s.end = "loss";
      d.chain = 0;
      d.y = 0;
      d.vy = -5.4;
      return;
    }
  }
}
function Board(o: Options) {
  const { m, handlers } = useMotion(o.paused),
    { s, d, act } = useLive<Helix>(o, (s, d) => step(s, d, m.current.x));
  function rotate(e: React.PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const delta =
      ((e.clientX - m.current.sx) * tau) / Math.max(1, e.currentTarget.getBoundingClientRect().width);
    m.current.sx = e.clientX;
    act((v) => {
      v.angle += delta;
    });
  }
  const offset = delta(d.angle + gap(s, d.floor));
  return (
    <>
      <p>
        {d.floor} / {floors(s)} · {o.t("Průlet", "Streak")} {d.chain}
      </p>
      <svg
        role="img"
        aria-label={o.t("Věž", "Tower")}
        className="stage"
        viewBox="0 0 300 420"
        {...handlers}
        onPointerMove={rotate}
        onPointerUp={rotate}
      >
        <rect x="130" width="40" height="420" fill="#fff1cd" stroke="#192b2a" strokeWidth={3} />
        <path d="M143 0L142 420" stroke="#dfbea0" strokeWidth="3" />
        {[4, 3, 2, 1, 0].map((j) => {
          const idx = d.floor + j;
          if (idx >= floors(s)) return null;
          const a = d.angle + gap(s, idx);
          return (
            <g key={idx} transform={`translate(150 ${108 + j * 65 - d.y}) scale(1 .36)`}>
              {Array.from({ length: 64 }, (_, i) => {
                const t = (i * tau) / 64,
                  rel = delta(t - a);
                if (Math.abs(rel) < [0.85, 0.64, 0.48][s.mode]) return null;
                return (
                  <path
                    key={i}
                    d="M0 26V116"
                    strokeWidth={12}
                    transform={`rotate(${(-t * 180) / Math.PI})`}
                    stroke={
                      Math.abs(delta(rel - 2.55)) < 0.47
                        ? i % 2
                          ? "#922917"
                          : "#e66a4b"
                        : j % 2
                          ? "#427e9d"
                          : j % 4 === 0
                            ? "#efb73b"
                            : "#247565"
                    }
                  />
                );
              })}
            </g>
          );
        })}
        {s.mode !== 2 && (
          <path
            d={
              Math.abs(offset) < [0.85, 0.64, 0.48][s.mode]
                ? "M141 166L148 173L160 160"
                : offset > 0
                  ? "M165 166H135L142 159M135 166L142 173"
                  : "M135 166H165L158 159M165 166L158 173"
            }
            fill="none"
            stroke="#16382e"
            strokeWidth="4"
            strokeLinecap="round"
          />
        )}
        <path d="M150 154V184" stroke="#192a29" strokeDasharray="3 4" strokeWidth="2" />
        <circle
          cx={150}
          cy={139}
          r={16}
          fill="none"
          stroke={
            Math.abs(delta(d.angle + gap(s, d.floor))) < [0.85, 0.64, 0.48][s.mode] ? "#247565" : "#192a29"
          }
          strokeWidth={4}
        />
        <Marble x={150} y={139} />
      </svg>
      <small>
        {d.chain >= 3
          ? o.t("Prorazíš další patro!", "Break through the next floor!")
          : Math.abs(offset) < [0.85, 0.64, 0.48][s.mode]
            ? o.t("Mezera je pod tebou. Pusť prst.", "Gap aligned. Let go.")
            : s.mode === 2
              ? o.t("Přesuň mezeru pod kuličku.", "Bring a gap below the marble.")
              : offset > 0
                ? o.t("← Táhni doleva", "← Drag left")
                : o.t("Táhni doprava →", "Drag right →")}
      </small>
    </>
  );
}
export const spiral: Game = {
  id: "G36",
  action: true,
  levels: 20,
  cats: [3],
  title: ["Spirálová věž", "Spiral Tower"],
  goal: [
    "Dostaň kuličku na dno věže. Když dopadne na pruhy, prohraješ.",
    "Reach the bottom without touching stripes. Three drops break the next floor.",
  ],
  hint: [
    "Táhni do stran a natoč mezeru pod kuličku. Když proletíš třemi patry v řadě, další prorazíš.",
    "Drag sideways or hold an arrow key.",
  ],
  easy: ["Mezery mezi díly jsou širší.", "Wider gaps."],
  hard: ["Mezery mezi díly jsou užší.", "Narrower gaps."],
  init: (s) => ({
    angle: Math.abs(delta(gap(s, 0) + 2.55)) < 0.6 ? 1.2 - gap(s, 0) : 0,
    y: -55,
    vy: 0,
    chain: 0,
    floor: 0,
  }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
