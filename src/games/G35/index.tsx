import { Stamp } from "../../shared/ink";
import { z } from "zod";
import type { Run, Game, Options } from "../../core/rules";
import { useLive } from "../../shared/live";
import { useMotion, Marble } from "../../shared/stage";
const schema = z.strictObject({
  x: z.number(),
  y: z.number(),
  vx: z.number(),
  vy: z.number(),
  gate: z.int().min(0).max(5),
  frame: z.int(),
  penalty: z.int(),
});
export type Skyline = z.infer<typeof schema>;
export function center(l: number, y: number, f: number) {
  return (
    150 +
    (34 + l * 2) * Math.sin(y * (0.009 + 0.0007 * l)) +
    (l >= 8 && y > 250 && y < 520 ? Math.sin(((y - 250) * Math.PI) / 270) * Math.sin(f * 0.018) * 22 : 0)
  );
}
export function step(s: Run, d: Skyline, x: number, y: number) {
  d.frame++;
  const braking = !x && !y;
  d.vx = d.vx * (braking ? 0.86 : 0.939) + x * 0.19;
  d.vy = d.vy * (braking ? 0.86 : 0.94) - y * 0.17 + (s.level >= 4 ? 0.024 * Math.sin(d.y / 80) : 0);
  d.x += d.vx;
  d.y = Math.max(0, d.y + d.vy);
  if (Math.abs(d.x - center(s.level, d.y, d.frame)) > [52, 43, 35][s.mode]) {
    d.penalty += 180;
    d.y = d.gate * 200;
    d.x = center(s.level, d.y, d.frame);
    d.vx = d.vy = 0;
  }
  d.gate = Math.max(d.gate, Math.floor(d.y / 200));
  if (d.y >= 1000) {
    s.end = "win";
    s.score = Math.max(1, 10000 - d.frame - d.penalty);
    s.winner = `${((d.frame + d.penalty) / 60).toFixed(2)} s`;
  }
}
function Board(o: Options) {
  const { m, handlers } = useMotion(o.paused);
  const { d } = useLive<Skyline>(o, (s, d) => {
    if (d.frame || m.current.x || m.current.y) step(s, d, m.current.x, m.current.y);
  });
  const x = (y: number) => center(o.run.level, y, d.frame),
    h = [52, 43, 35][o.run.mode];
  const track = Array.from({ length: 100 }, (_, i) => Math.floor(d.y / 5) * 5 - 120 + i * 5)
    .filter((y) => y >= -40 && y <= 1000)
    .map((y) => `${x(y)},${340 + d.y - y}`)
    .join(" ");
  return (
    <>
      <p>
        {((d.frame + d.penalty) / 60).toFixed(1)} s · {d.gate}/5 · {Math.floor(d.y / 10)}%{" "}
        {d.penalty > 0 && <> · +{d.penalty / 60} s</>}
      </p>
      <svg role="img" aria-label={o.t("Trať", "Track")} className="stage" viewBox="0 0 300 420" {...handlers}>
        {Array.from({ length: 14 }, (_, i) => (
          <g key={i} transform={`translate(${i % 2 ? 228 : 0} ${((i * 73 + d.y * 0.5) % 560) - 95})`}>
            <rect width="72" height="80" fill={i % 3 ? "#efb73b" : "#427e9d"} />
            <path d="M0 0 36 -20 72 0 36 20Z" fill="#b63422" stroke="#192a29" />
            {i % 4 === 0 && <Stamp name="perch" size={45} x={35} y={-28} />}
            <path d="M8 40H64M8 64H64" stroke="#fffacc" strokeWidth="7" strokeDasharray="9 9" />
          </g>
        ))}
        <polyline
          points={track}
          fill="none"
          stroke="#243c50"
          strokeWidth={2 * h + 6}
          transform="translate(0 6)"
        />
        <polyline points={track} fill="none" stroke="#fff9dc" strokeWidth={2 * h} />
        <polyline points={track} fill="none" stroke="#efbb72" strokeWidth={3} strokeDasharray="12 10" />
        {[200, 400, 600, 800, 1000].map((y) => (
          <path
            key={y}
            d={`M${x(y) - h} ${340 + d.y - y}h${2 * h}`}
            stroke={y === 1000 ? "#372c63" : "#28ab93"}
            strokeWidth={8}
            strokeDasharray="7 3"
          />
        ))}
        <path
          d={`M${d.x} 340l${d.vx * 16} ${-d.vy * 16}`}
          stroke="#192b2a"
          strokeDasharray="3 5"
          strokeWidth={3}
        />
        <Marble x={d.x} y={340} />
      </svg>
      <small>
        {Math.abs(d.x - x(d.y)) > h * 0.64 && o.run.mode !== 2
          ? d.x > x(d.y)
            ? o.t("← Zpátky doleva", "← Steer left")
            : o.t("Zpátky doprava →", "Steer right →")
          : !d.frame
            ? o.t("Táhni nahoru a nech prst na ploše.", "Drag up along the track.")
            : o.t("Před zatáčkou zvedni prst a zpomalíš.", "Lift to slow down before a bend.")}
      </small>
    </>
  );
}
export const city: Game = {
  id: "G35",
  action: true,
  cats: [3],
  levels: 12,
  title: ["Kulička nad městem", "Skyline Marble"],
  goal: [
    "Doveď kuličku přes pět bran do cíle co nejrychleji.",
    "Reach the finish through five gates as fast as possible.",
  ],
  hint: [
    "Táhni prstem tam, kam má kulička jet. Před zatáčkou prst zvedni a kulička zpomalí.",
    "Drag or use arrows to roll. Release to slow down.",
  ],
  easy: ["Na širší dráze máš víc místa.", "Wider track."],
  hard: ["Na užší dráze brzdi dřív.", "Narrower track."],
  init: () => ({ x: 150, y: 0, vx: 0, vy: 0, gate: 0, frame: 0, penalty: 0 }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
