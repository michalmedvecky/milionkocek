import { useEffect } from "react";
import { z } from "zod";
import type { Game, Options, Run } from "../../core/rules";
import { useLive } from "../../shared/live";
import { symbols } from "../../shared/arena";
const schema = z.strictObject({
  frame: z.int(),
  pull: z.number(),
  last: z.array(z.int()).max(4),
  results: z.array(z.int()).length(2),
  rest: z.int(),
});
export type Rope = z.infer<typeof schema>;
export function tug(s: Run, d: Rope, i: number) {
  if (d.rest || d.frame - d.last[i] < [18, 10, 10][s.mode]) return;
  if (s.mode === 2 && (d.frame % 30 > 11 || d.last[i] >= d.frame - (d.frame % 30))) return;
  d.pull += (i % 2 ? 1 : -1) / (i % 2 ? Math.floor(s.players / 2) : Math.ceil(s.players / 2));
  d.last[i] = d.frame;
}
export function step(s: Run, d: Rope) {
  if (d.rest) {
    d.rest--;
    return;
  }
  if (++d.frame >= 900 || Math.abs(d.pull) >= 20) {
    if (d.pull) d.results[Number(d.pull > 0)]++;
    s.score = d.results[0];
    s.steps++;
    if (s.event?.quick || d.results.includes(2)) {
      s.end = d.results[0] === d.results[1] ? "draw" : "done";
      s.winner = d.results.join(" – ");
    }
    d.frame = 0;
    d.pull = 0;
    d.rest = 60;
    d.last.fill(-30);
  }
}
const keys = ["A", "F", "J", "L"];
function Board(o: Options) {
  const { d, act } = useLive<Rope>(o, step);
  function hit(i: number) {
    act((v, s) => tug(s, v, i));
  }
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      const i = keys.indexOf(e.key.toUpperCase());
      if (i >= 0 && i < o.run.players && !e.repeat) hit(i);
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  });
  return (
    <>
      <p>
        {d.results.join(" – ")} ·{" "}
        {d.rest ? o.t("Další kolo", "Next round") : `${Math.ceil(15 - d.frame / 60)} s`}
      </p>
      <svg role="img" aria-label={o.t("Lano", "Rope")} viewBox="0 0 320 88" className="rope">
        <image
          href="/assets/cat.svg"
          x="30"
          y="0"
          width="51"
          height="46"
          transform={`rotate(${-12 + d.pull} 55 38)`}
        />
        <image
          href="/assets/cat.svg"
          x="239"
          y="0"
          width="51"
          height="46"
          transform={`rotate(${12 + d.pull} 264 38)`}
        />
        <path d="M25 15V75 M160 15V75 M295 15V75" stroke="#28805c" strokeWidth="4" />
        <path d="M0 40H320" stroke="#b3612d" strokeWidth="16" />
        <path
          d="M0 40H320"
          stroke="#ffdda5"
          strokeDasharray="9 6"
          strokeDashoffset={-d.pull * 6.75}
          strokeWidth="14"
        />
        <path d="M-9 24H9V70L0 59 -9 70Z" fill="#d94329" transform={`translate(${160 + d.pull * 6.75} 0)`} />
      </svg>
      <div className="tug">
        {d.last.map((_, i) => (
          <button
            key={i}
            style={{
              gridColumn: (i % 2) + 1,
              gridRow: 1 + Math.floor(i / 2),
              opacity: o.run.mode === 2 && d.frame % 30 > 11 ? 0.68 : 1,
            }}
            data-ready={
              !d.rest &&
              d.frame - d.last[i] >= [18, 10, 10][o.run.mode] &&
              (o.run.mode !== 2 || (d.frame % 30 <= 11 && d.last[i] < d.frame - (d.frame % 30)))
            }
            onPointerDown={() => hit(i)}
            onClick={(e) => {
              if (!e.detail) hit(i);
            }}
          >
            <span>
              {d.frame - d.last[i] < 9 ? "✓" : i % 2 ? "→" : "←"} {symbols[i]} {keys[i]}
            </span>
          </button>
        ))}
      </div>
      <small>
        {o.run.mode === 2
          ? o.t("Klepni, když tlačítko zlatě blikne.", "Pull on the golden flash.")
          : d.frame < 260 && !d.rest
            ? o.t("Klepejte každý na svou stranu. Držení nestačí.", "Tap your own side repeatedly.")
            : o.run.event?.quick
              ? o.t("Jedno kolo na 15 sekund.", "One 15-second round.")
              : o.t("První tým se dvěma body vítězí.", "First side to two wins.")}
      </small>
    </>
  );
}
export const rope: Game = {
  id: "G21",
  title: ["Přetahovaná", "Tug of War"],
  min: 2,
  max: 4,
  action: true,
  cats: [4],
  goal: [
    "Přetáhněte šátek na svou stranu. Na kolo máte 15 sekund. Dvě vyhraná kola znamenají vítězství.",
    "Pull the ribbon to your mark. After 15 seconds the knot decides.",
  ],
  hint: [
    "Každý opakovaně klepe na své tlačítko. Při každém klepnutí tým zatáhne za lano.",
    "Tap your side or press A F J L. Holding does not pull.",
  ],
  easy: ["Stačí klepnout třikrát za sekundu.", "Three taps per second are enough."],
  hard: ["Klepněte vždycky, když tlačítko zlatě blikne.", "Tap to the rhythm as your button brightens."],
  init: (s) => ({ frame: 0, pull: 0, rest: 0, results: [0, 0], last: Array(s.players).fill(-30) }),
  valid: (d, s) => {
    const a = schema.safeParse(d);
    return a.success && a.data.last.length === s.players;
  },
  Board,
};
