import { Stamp } from "../../shared/ink";
import { useSwipe } from "../../shared/swipe";
import { useEffect } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { z } from "zod";
import { random, type Options, type Game, type Run } from "../../core/rules";
import { useLive } from "../../shared/live";
const row = z.strictObject({ at: z.number(), safe: z.int().min(0).max(2), type: z.int().min(0).max(2) });
const schema = z.strictObject({
  rows: z.array(row).length(4),
  lane: z.int().min(0).max(2),
  distance: z.number().nonnegative(),
  jump: z.int().nonnegative(),
  duck: z.int().nonnegative(),
  pending: z.enum(["duck", "jump"]).optional(),
  letters: z.int().nonnegative(),
});
export type Road = z.infer<typeof schema>;
export function make(s: Run, d: Road) {
  const last = d.rows.at(-1),
    i = last?.safe ?? 1;
  const safe = i === 1 ? random(s, 3) : random(s, 2) ? i : 1;
  d.rows.push({
    at: (last?.at ?? 0) + (s.mode && d.distance >= 100 ? 16 + random(s, 9) : 20),
    safe,
    type: random(s, 3),
  });
}
export function step(s: Run, d: Road) {
  d.distance += Math.min(14, [6, 8, 10][s.mode] + Math.floor(d.distance / 100) * 0.7) / 60;
  d.jump = Math.max(0, d.jump - 1);
  d.duck = Math.max(0, d.duck - 1);
  if (!d.jump && !d.duck && d.pending) {
    d[d.pending] = d.pending === "jump" ? 46 : 45;
    delete d.pending;
  }
  const obstacle = d.rows[0];
  if (obstacle.at <= d.distance) {
    if (d.lane === obstacle.safe) d.letters++;
    else if (!(obstacle.type === 0 ? d.jump > 3 && d.jump < 43 : obstacle.type === 1 ? d.duck : false))
      s.end = "done";
    d.rows.shift();
    make(s, d);
    s.steps++;
  }
  s.score = Math.floor(d.distance) + 5 * d.letters;
}
function Board(o: Options) {
  const { d, s, act } = useLive<Road>(o, step),
    swipe = useSwipe((dir) => move((dir + 2) % 4));
  const next = d.rows[0];
  const coach = o.run.mode === 0 || (o.run.mode === 1 && s.steps < 4);
  const towards = next.safe - d.lane;
  function move(i: number) {
    act((v) => {
      if (i === 0 || i === 2) v.lane = Math.max(0, Math.min(2, v.lane + i - 1));
      else if (!v.duck && !v.jump) {
        if (i === 1) v.jump = 46;
        else v.duck = 45;
      } else if (v.duck + v.jump <= 7) v.pending = i === 1 ? "jump" : "duck";
    });
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const i = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].indexOf(e.key);
      if (i >= 0 && !e.repeat) {
        e.preventDefault();
        move(i);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const x = (i: number, k: number) => 160 + (i - 1) * 102 * k;
  return (
    <>
      <p>
        {Math.floor(d.distance)} m · {o.t("Dopisy", "Letters")} {d.letters} · {s.score}
      </p>
      <svg className="forest" role="img" aria-label={o.t("Cesta", "Path")} viewBox="0 0 320 400" {...swipe}>
        <path d="M146 103 85 400M174 103 235 400" stroke="#fff4b7" strokeWidth="3" strokeDasharray="12 8" />
        {d.rows
          .slice(0, 3)
          .reverse()
          .map((r) => {
            const f = Math.max(0.02, 1 - (r.at - d.distance) / 55),
              k = 0.27 + f * 0.73;
            return [0, 1, 2].map((i) => (
              <g key={r.at + i} transform={`translate(${x(i, k)} ${111 + f * 214}) scale(${k})`}>
                <ellipse cy="10" rx="33" ry="7" fill="#673f2933" />
                {i === r.safe ? (
                  <Stamp name="mail" y={-11} size={61} />
                ) : r.type === 0 ? (
                  <ellipse rx="39" ry="13" fill="#239cd5" stroke="#c6f7ff" strokeWidth="3" />
                ) : r.type === 1 ? (
                  <path d="M-36 6V-52H40V-22H-31" fill="#8a4930" stroke="#682d22" strokeWidth="5" />
                ) : (
                  <path
                    d="M-40 6 -29 -31 5 -51 32 -33 42 6Z"
                    fill="#525870"
                    stroke="#192b2a"
                    strokeWidth="3"
                  />
                )}
              </g>
            ));
          })}
        <g
          transform={`translate(${x(d.lane, 1)} ${310 - 62 * Math.sin((d.jump * Math.PI) / 46)}) scale(1 ${d.duck ? 0.45 : 1})`}
        >
          <Stamp name="fox" y={-10} size={66} />
        </g>
      </svg>
      <div className="choices">
        {[ArrowLeft, ArrowUp, ArrowRight, ArrowDown].map((Icon, i) => (
          <button
            data-guide={coach && (towards < 0 ? i === 0 : towards > 0 && i === 2)}
            aria-label={["←", "↑", "→", "↓"][i]}
            key={i}
            onPointerDown={() => move(i)}
            onClick={(e) => {
              if (!e.detail) move(i);
            }}
          >
            <Icon />
          </button>
        ))}
      </div>
      <small>
        {coach
          ? towards < 0
            ? o.t("← Doleva pro dopis", "← Move left for the letter")
            : towards > 0
              ? o.t("Pro dopis doprava →", "Move right for the letter →")
              : o.t("Zůstaň v pruhu, dopis je před tebou.", "Stay in this lane for the letter.")
          : o.t("Přeskoč louži, podlez větev, vyhni se skále.", "Jump puddles, duck branches, avoid rocks.")}
      </small>
    </>
  );
}
export const forest: Game = {
  id: "G16",
  title: ["Lesní pošta", "Forest Mail"],
  cats: [3],
  action: true,
  goal: [
    "Posbírej cestou co nejvíc dopisů. Přeskoč louži, podlez větev a vyhni se skále.",
    "Collect letters and avoid obstacles across three lanes.",
  ],
  hint: [
    "Přejetím do strany změníš pruh. Přejeď nahoru a skočíš, dolů a skrčíš se.",
    "Swipe sideways, up to jump or down to duck.",
  ],
  easy: ["Na začátku běžíš pomaleji.", "Slower start."],
  hard: ["Už na startu běžíš rychleji.", "Faster start."],
  init: (s) => {
    const d: Road = { rows: [], distance: 0, lane: 1, jump: 0, duck: 0, letters: 0 };
    for (let k = 0; k < 4; k++) make(s, d);
    return d;
  },
  valid: (d) => schema.safeParse(d).success,
  Board,
};
