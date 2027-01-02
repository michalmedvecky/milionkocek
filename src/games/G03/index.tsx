import { useRef, useState } from "react";
import { Undo2 } from "lucide-react";
import { z } from "zod";
import { shuffle, type Options, type Game } from "../../core/rules";
export type Lab = { tubes: number[][]; past: number[][][] };
export function pour(tubes: number[][], a: number, b: number, cap = 4, one = false) {
  const from = tubes[a],
    to = tubes[b],
    v = from?.at(-1);
  if (a === b || !v || !to || to.length >= cap || (to.length && to.at(-1) !== v)) return false;
  do {
    from.pop();
    to.push(v);
  } while (!one && from.at(-1) === v && to.length < cap);
  return true;
}
export function map(level: number, mode: number, cap = 4, one = false) {
  const s = { seed: 37 * level + mode + 11 },
    n = 3 + Math.floor((level - 1) / 5);
  const tubes: number[][] = Array.from({ length: n }, (_, i) => Array(cap).fill(i + 1));
  tubes.push([], []);
  const path: number[][] = [];
  // Undo legal pours, rejecting every split whose inverse would move more layers.
  for (let k = 0; k < 8 + level + mode * 3; k++) {
    const candidates: number[][] = [];
    for (const [a, from] of tubes.entries())
      for (const [b, to] of tubes.entries()) {
        if (!from.length || a === b || from.at(-1) === to.at(-1) || to.length === cap) continue;
        for (let count = 1; count <= Math.min(one ? 1 : from.length, cap - to.length); count++) {
          if (from.at(-count) !== from.at(-1)) break;
          if (from.length === count || from.at(-count - 1) === from.at(-1)) candidates.push([a, b, count]);
        }
      }
    if (!candidates.length) break;
    const [a, b, count] = shuffle(s, candidates).sort(
      (a, b) => Number(!tubes[a[1]].length) - Number(!tubes[b[1]].length),
    )[0];
    tubes[b].push(...tubes[a].splice(-count));
    path.unshift([b, a]);
  }
  if (mode === 0) tubes.push([]);
  return { tubes, path };
}
export const sorted = (tubes: number[][], cap = 4) =>
  tubes.every((c) => !c.length || (c.length === cap && c.every((v) => v === c[0])));
const colors = [
  "",
  "#245e84",
  "#b63422",
  "#196852",
  "#843fbe",
  "#da5820",
  "#314084",
  "#bd298b",
  "#796215",
  "#137988",
  "#633932",
];
function Board({ run, t, change }: Options) {
  const one = run.id === "G32",
    cap = one ? 3 + Math.floor((run.level - 1) / 10) : 4;
  const [problem, explain] = useState("");
  const [a, pick] = useState(-1),
    d = run.data as Lab;
  const drag = useRef(false);
  const [carried, carry] = useState(-1);
  const [over, hover] = useState(-1);
  const source = carried < 0 ? a : carried;
  const accepts = (i: number) =>
    source >= 0 &&
    source !== i &&
    d.tubes[i].length < cap &&
    (!d.tubes[i].length || d.tubes[i].at(-1) === d.tubes[source].at(-1));
  function reset() {
    carry(-1);
    hover(-1);
  }
  function target(x: number, y: number, button: HTMLButtonElement) {
    const dest = document.elementFromPoint(x, y)?.closest(".lab button");
    return button.parentElement && dest ? [...button.parentElement.children].indexOf(dest) : -1;
  }
  function tap(b: number, aSource = a) {
    const a = aSource;
    explain("");
    if (a < 0 && !d.tubes[b].length) {
      explain(
        one
          ? t("Nejdřív vyber věž s kuličkou.", "Pick a tower with marbles first.")
          : t("Nejdřív vyber baňku s barvou.", "Choose a flask containing colour first."),
      );
      return;
    }
    if (a < 0 || a === b) {
      pick(a === b || !d.tubes[b].length ? -1 : b);
      return;
    }
    const next = structuredClone(run),
      lab = next.data as Lab;
    if (!pour(lab.tubes, a, b, cap, one)) {
      pick(a);
      explain(
        d.tubes[b].length === cap
          ? t("Tady už není místo. Zkus jinou nádobu.", "This one is full. Try another.")
          : t("Horní barvy se liší. Zkus jinou nádobu.", "Top colours don’t match. Try another."),
      );
      change(run, -8);
      return;
    }
    lab.past = [...d.past.slice(-99), d.tubes];
    next.steps++;
    next.score = Math.max(1, 1000 - next.steps);
    if (sorted(lab.tubes, cap)) next.end = "win";
    pick(-1);
    change(next);
  }
  const stuck = d.tubes.every(
    (tube, i) =>
      !tube.length ||
      d.tubes.every(
        (target, j) =>
          i === j || target.length === cap || (target.at(-1) !== tube.at(-1) && target.length > 0),
      ),
  );
  return (
    <>
      <p>
        {stuck
          ? t("Slepá ulička. Vrať tah.", "Dead end. Undo a move.")
          : one
            ? t("Jedna barva v každé věži", "One color per tower")
            : t("Jedna barva v každé baňce", "One color per flask")}{" "}
        · {run.steps}
      </p>
      <div className={one ? "lab marble" : "lab"}>
        {d.tubes.map((tube, i) => (
          <button
            key={i}
            aria-pressed={source === i}
            data-over={over === i && source !== i}
            data-target={accepts(i)}
            onPointerDown={(e) => {
              if (!e.isPrimary) return;
              drag.current = false;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId) || !tube.length) return;
              const j = target(e.clientX, e.clientY, e.currentTarget);
              if (j !== i) carry(i);
              hover(j);
            }}
            onLostPointerCapture={reset}
            onPointerCancel={reset}
            onPointerUp={(e) => {
              if (!e.isPrimary) return;
              const dest = document.elementFromPoint(e.clientX, e.clientY)?.closest(".lab button");
              const parent = e.currentTarget.parentElement;
              drag.current = dest !== e.currentTarget || carried >= 0;
              reset();
              if (parent && dest && dest !== e.currentTarget && d.tubes[i].length) {
                tap([...parent.children].indexOf(dest), i);
              }
            }}
            onClick={(e) => {
              if (!drag.current || !e.detail) tap(i);
              drag.current = false;
            }}
            aria-label={`${(one ? t("Věž ", "Tower ") : t("Baňka ", "Flask ")) + (i + 1)} · ${tube.join(" ")}`}
          >
            <span>
              {tube.map((v, j) => (
                <b key={j} style={{ height: `${100 / cap}%`, backgroundColor: colors[v] }}>
                  {v}
                </b>
              ))}
            </span>
          </button>
        ))}
      </div>
      <button
        disabled={!d.past.length}
        onClick={() => {
          explain("");
          pick(-1);
          change({
            ...run,
            steps: run.steps - 1,
            score: run.steps === 1 ? 0 : Math.max(1, 1001 - run.steps),
            data: { tubes: d.past.at(-1), past: d.past.slice(0, -1) },
          });
        }}
      >
        <Undo2 />
        {t("Krok zpět", "Undo")}
      </button>
      <small>
        {problem ||
          (source >= 0
            ? d.tubes.some((_, i) => accepts(i))
              ? t("Klepni na žlutě označené místo.", "Tap a yellow destination.")
              : t("Odtud to nejde. Klepni znovu a výběr zrušíš.", "No destination. Tap again to deselect.")
            : one
              ? t("Vyber věž. Přesuneš jen horní kuličku.", "Pick a tower. Only the top marble moves.")
              : t("Vyber baňku. Přeliješ vrchní barvu.", "Choose a flask to pour the top colour."))}
      </small>
    </>
  );
}
const tubes = z
  .array(z.array(z.int().min(1).max(10)).max(4))
  .min(5)
  .max(13);
export const lab: Game = {
  id: "G03",
  cats: [2, 5],
  levels: 40,
  title: ["Barevná laboratoř", "Color Lab"],
  goal: [
    "Roztřiď barvy. Každá baňka má být prázdná nebo plná jediné barvy.",
    "Sort the layers into full flasks of one color.",
  ],
  hint: [
    "Klepni na baňku a pak na druhou. Horní vrstvu můžeš přelít do prázdné baňky nebo na stejnou barvu.",
    "Tap the source and then the destination.",
  ],
  easy: ["Na přelévání máš jednu prázdnou baňku navíc.", "One extra empty flask."],
  hard: ["Barvy jsou víc promíchané.", "More mixing steps."],
  init: (s) => ({ tubes: map(s.level, s.mode).tubes, past: [] }),
  valid: (d) => z.strictObject({ tubes, past: z.array(tubes).max(100) }).safeParse(d).success,
  Board,
};
