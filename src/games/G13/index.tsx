import { useState } from "react";
import { Undo2 } from "lucide-react";
import { z } from "zod";
import { shuffle, random, type Run, type Options, type Game } from "../../core/rules";
const screws = z.array(z.int().min(1).max(6)).max(60);
const state = z.strictObject({
  stacks: z.array(screws).min(1).max(9),
  order: screws,
  held: screws,
  filled: z.int().min(0).max(2),
});
type Layer = z.infer<typeof state>;
export type Workshop = Layer & { past: Layer[] };
export function generate(level: number, mode: number) {
  const rng = { seed: level * 343 + mode * 97 },
    num = 3 + Math.floor(level / 5);
  const order = shuffle(
    rng,
    Array.from({ length: num + 2 }, (_, i) => 1 + (i % Math.min(num, 6))),
  );
  const stacks: number[][] = Array.from({ length: Math.min(num + 1, 8) }, () => []);
  const path: number[] = [];
  const sequence = order.flatMap((v) => [v, v, v]);
  for (let i = 2; i < sequence.length - 1; i += 3)
    if (random(rng, 2)) [sequence[i], sequence[i + 1]] = [sequence[i + 1], sequence[i]];
  for (const v of sequence) {
    const k = random(rng, stacks.length);
    stacks[k].unshift(v);
    path.push(k);
  }
  return { data: { order, stacks, filled: 0, held: [], past: [] }, path };
}
export function take(s: Run, k: number) {
  if (s.end) return s;
  const next = structuredClone(s),
    d = next.data as Workshop;
  const { past, ...old } = s.data as Workshop;
  const v = d.stacks[k]?.at(-1);
  if (!v || (v !== d.order[0] && d.held.length >= (s.mode === 2 ? 3 : 5))) return s;
  d.stacks[k].pop();
  next.steps++;
  d.past = [...past, old];
  if (v !== d.order[0]) d.held.push(v);
  else d.filled++;
  while (d.filled === 3) {
    d.order.shift();
    d.filled = 0;
    while (d.filled < 3 && d.held.includes(d.order[0])) {
      d.held.splice(d.held.indexOf(d.order[0]), 1);
      d.filled++;
    }
  }
  if (!d.order.length) next.end = "win";
  else if (d.held.length === (s.mode === 2 ? 3 : 5) && !d.stacks.some((stack) => stack.at(-1) === d.order[0]))
    next.end = "loss";
  next.score = next.steps * 10;
  return next;
}
const paint = ["", "#b63422", "#245980", "#247565", "#874411", "#79416c", "#243c50"];
function Bolt({ v }: { v: number }) {
  return (
    <span className="bolt" style={{ backgroundColor: paint[v] }}>
      {["", "+", "−", "×", "▲", "◆", "●"][v]}
    </span>
  );
}
function Board({ run, t, change }: Options) {
  const d = run.data as Workshop,
    [detail, set] = useState(-1);
  return (
    <>
      <div className="choices">
        {t("Krabička", "Box")} <Bolt v={d.order[0]} /> {d.filled}/3{" "}
        {run.mode < 2 && d.order[1] && (
          <>
            {" "}
            → <Bolt v={d.order[1]} />
          </>
        )}
      </div>
      <div className="workshop">
        {d.stacks.map((stack, i) => (
          <button
            key={i}
            aria-label={t("Vrstva ", "Layer ") + (i + 1)}
            disabled={!stack.length}
            data-match={(run.mode === 0 || (run.mode === 1 && !run.steps)) && stack.at(-1) === d.order[0]}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              set(i);
            }}
            onPointerUp={() => set(-1)}
            onPointerCancel={() => set(-1)}
            onLostPointerCapture={() => set(-1)}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              if (
                !e.detail ||
                (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)
              )
                change(take(run, i));
            }}
          >
            {!!stack.length && (
              <>
                <Bolt v={stack[stack.length - 1]} />
                <small>{stack.length}</small>
              </>
            )}
          </button>
        ))}
      </div>
      <p>
        {detail < 0
          ? `${t("Rezerva", "Reserve")} · ${(run.mode === 2 ? 3 : 5) - d.held.length} ${t("volných", "free")}`
          : `${t("Pod šroubem", "Underneath")} · ${["–", "+", "−", "×", "▲", "◆", "●"][d.stacks[detail].at(-2) ?? 0]}`}
      </p>
      <div className="choices">
        {Array.from({ length: run.mode === 2 ? 3 : 5 }, (_, i) => (
          <Bolt key={i} v={d.held[i] ?? 0} />
        ))}
      </div>
      <button
        disabled={!d.past.length}
        onClick={() =>
          change({
            ...run,
            steps: run.steps - 1,
            score: run.score - 10,
            data: { ...d.past.at(-1), past: d.past.slice(0, -1) },
          })
        }
      >
        <Undo2 />
        {t("Krok zpět", "Undo")}
      </button>
      <small>
        {detail < 0
          ? !run.steps
            ? t("Klepni na šroub se znakem z krabičky.", "Tap a screw matching the box.")
            : t("Podrž šroub a uvidíš, co je pod ním.", "Hold a screw to peek underneath.")
          : d.stacks[detail].at(-1) === d.order[0]
            ? t("Do krabičky", "Into the box")
            : d.held.length === (run.mode === 2 ? 3 : 5)
              ? t("Rezerva je plná", "Reserve full")
              : t("Do rezervy", "Into reserve")}
      </small>
    </>
  );
}
export const workshop: Game = {
  id: "G13",
  cats: [2, 6],
  title: ["Dílna", "Workshop"],
  levels: 25,
  goal: [
    "Rozeber všechny vrstvy. Do každé krabičky patří tři stejné šrouby.",
    "Unscrew all layers. Fill each box with three matching screws.",
  ],
  hint: [
    "Klepni na šroub se stejnou značkou, jakou má krabička. Ostatní šrouby zabírají místo v rezervě.",
    "Tap a screw. Other types wait in reserve.",
  ],
  easy: ["Správné šrouby se zvýrazní.", "Follow the symbol on the box."],
  hard: ["Do rezervy se vejdou jen tři šrouby.", "Only three reserve slots."],
  init: (s) => generate(s.level, s.mode).data,
  valid: (d) => state.extend({ past: z.array(state).max(60) }).safeParse(d).success,
  Board,
};
