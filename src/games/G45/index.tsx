import { Ink } from "../../shared/ink";
import { Apple, Bath, Shirt, Sun } from "lucide-react";
import { z } from "zod";
import type { Game, Options } from "../../core/rules";
const schema = z.strictObject({
  hat: z.int().min(0).max(7),
  acts: z.array(z.int().min(0).max(3)).max(4),
  stars: z.int().min(0).max(5),
  face: z.int().min(0).max(5),
  night: z.boolean(),
});
type Cloud = z.infer<typeof schema>;
function Board({ run, t, change }: Options) {
  const d = run.data as Cloud;
  function doIt(i: number) {
    const next = structuredClone(run),
      v = next.data as Cloud;
    if (i === 0) v.hat = (v.hat + 1) % 8;
    if (i === 3) v.stars = (v.stars % 5) + 1;
    if ((i !== 3 || v.stars === 5) && !v.acts.includes(i)) v.acts.push(i);
    v.face = i === 3 && v.stars === 5 ? 5 : i + 1;
    next.steps++;
    change(next, i + 3);
  }
  return (
    <>
      <p>
        {d.acts.length}/4 · {d.stars}/5 ★
      </p>
      <div className={`cloud ${d.night ? "night" : ""}`}>
        <svg viewBox="0 0 300 300" aria-hidden="true">
          <path
            d="M80 225C13 226 13 135 72 135C66 30 227 24 231 137C297 137 286 225 226 225Z"
            fill="#fff1cd"
            stroke="#192a29"
            strokeWidth="5"
          />
          {[104, 196].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="163" rx="9" ry={d.face === 3 ? 2 : 11} fill="#192a29" />
              <circle cx={x} cy="186" r="10" fill="#ea9a89" />
            </g>
          ))}
          <path
            d={`M130 182Q150 ${190 + d.face * 5} 170 182`}
            fill={d.face === 2 ? "#f27991" : "none"}
            stroke="#192a29"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
        <span className="hat">
          <Ink name={`hat${d.hat}`} />
        </span>
        <button
          aria-label={t("Chytit hvězdu", "Catch star")}
          style={{ top: `${[6, 75, 12, 72, 5][d.stars % 5]}%`, left: `${[7, 50, 73, 4, 43][d.stars % 5]}%` }}
          onClick={() => doIt(3)}
        >
          <Ink size={40} name="toy11" />
        </button>
      </div>
      <div className="choices">
        {[Shirt, Apple, Bath].map((Icon, i) => (
          <button
            key={i}
            aria-label={t(["Obléct", "Nakrmit", "Vykoupat"][i], ["Dress", "Feed", "Bathe"][i])}
            aria-pressed={d.acts.includes(i)}
            onClick={() => doIt(i)}
          >
            <Icon />
          </button>
        ))}
        <button
          aria-label={t("Pozadí", "Background")}
          onClick={() => change({ ...run, data: { ...d, night: !d.night } })}
        >
          <Sun />
        </button>
      </div>
      <button
        onClick={() => change({ ...run, score: d.acts.length, end: d.acts.length === 4 ? "win" : "saved" })}
      >
        {t("Uložit obláček", "Save cloud")}
      </button>
    </>
  );
}
export const cloud: Game = {
  id: "G45",
  cats: [5, 8],
  creative: true,
  title: ["Můj obláček", "My Cloud"],
  variants: [
    ["Ráno", "Morning"],
    ["Den", "Day"],
    ["Noc", "Night"],
  ],
  goal: [
    "Obleč, nakrm a umyj obláček. Chyť pět hvězd.",
    "Dress, feed and wash your cloud. Catch five stars.",
  ],
  hint: ["Klepni na doplňky, jablko, vanu a hvězdičku.", "Tap accessories, apple, bath and star."],
  easy: ["Světlé pozadí.", "Light background."],
  hard: ["Noční obloha.", "Night sky."],
  init: (s) => ({ hat: s.mode, acts: [], stars: 0, face: 0, night: s.mode === 2 }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
