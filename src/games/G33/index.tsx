import { Ink } from "../../shared/ink";
import { useState } from "react";
import { z } from "zod";
import { shuffle, type Options, type Game, type Run } from "../../core/rules";
const stack = z.array(z.int().min(0).max(11)).max(72);
const schema = z.strictObject({ columns: z.array(stack).length(9), tray: stack.max(7) });
export type Attic = z.infer<typeof schema>;
export function setup(s: Run) {
  s.seed = s.level * 27 + 515;
  const columns: number[][] = Array.from({ length: 9 }, () => []);
  const path: number[] = [];
  const groups = 6 + Math.floor(((s.level - 1) * 18) / 23);
  // Deal two of each toy first. Bury each third toy under its neighbour.
  // The recorded order needs at most four slots before the first match.
  const span = s.mode === 0 ? 1 : s.mode === 2 && s.level >= 5 ? 3 : 2;
  for (let i = 0; i < groups; i += span) {
    const count = Math.min(span, groups - i);
    const slots = shuffle(s, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    function put(j: number, k: number) {
      columns[k].unshift((i + j) % 12);
      path.push(k);
    }
    for (let j = 0; j < count; j++) {
      put(j, slots[2 * j]);
      put(j, slots[2 * j + 1]);
      if (j > 0) put(j - 1, slots[2 * j]);
    }
    put(count - 1, slots[count === 1 ? 2 : 0]);
  }
  return { columns, path };
}
export function collect(s: Run, i: number) {
  const next = structuredClone(s),
    d = next.data as Attic;
  const v = d.columns[i].pop();
  if (v === undefined || s.end) return s;
  d.tray.push(v);
  next.steps++;
  if (d.tray.filter((x) => x === v).length === 3) {
    d.tray = d.tray.filter((x) => x !== v);
    next.score += 30;
  }
  if (d.tray.length >= (s.mode === 2 ? 6 : 7)) next.end = "loss";
  else if (!d.columns.some((c) => c.length)) next.end = "win";
  return next;
}
function Toy({ v }: { v: number }) {
  return <Ink name={`toy${v}`} />;
}
function Board({ run, t, change }: Options) {
  const d = run.data as Attic,
    [focus, set] = useState(-1);
  const names = t(
    "Jablko,Ptáček,Auto,Třešně,Mrak,Květ,Srdce,Klíč,List,Nota,Letadlo,Hvězda",
    "Apple,Bird,Car,Cherries,Cloud,Flower,Heart,Key,Leaf,Note,Plane,Star",
  ).split(",");
  const column = d.columns[focus],
    top = column?.at(-1),
    under = column?.at(-2);
  const match = d.tray.find(
    (v) => d.tray.filter((n) => n === v).length === 2 && d.columns.some((c) => c.at(-1) === v),
  );
  const left = (run.mode === 2 ? 6 : 7) - d.tray.length;
  return (
    <>
      <p>
        {top === undefined
          ? left === 1
            ? t("Poslední místo! Dokonči trojici.", "Last slot! Finish a triple.")
            : match !== undefined && run.mode !== 2
              ? `${t("Chybí třetí kus", "One more")} · ${names[match]}`
              : d.tray.length
                ? `${t("Volná místa", "Free slots")} · ${left}/${left + d.tray.length}`
                : t("Klepni na tři stejné hračky", "Tap three matching toys")
          : `${names[top]} · ${d.tray.filter((v) => v === top).length + 1}/3${under === undefined ? "" : ` ↓ ${names[under]}`}`}
      </p>
      <div className="attic">
        {d.columns.map((c, i) => (
          <button
            key={i}
            disabled={!c.length}
            aria-label={names[c.at(-1) ?? 0]}
            onPointerDown={() => set(i)}
            onPointerLeave={() => set(-1)}
            onPointerCancel={() => set(-1)}
            data-ready={
              (run.mode === 0 && d.tray.filter((v) => v === c.at(-1)).length === 2) ||
              (run.mode === 1 && run.steps === 1 && c.at(-1) === d.tray[0])
            }
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              set(-1);
              if (
                e.detail &&
                (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
              )
                return;
              change(collect(run, i));
            }}
          >
            {c.slice(-3).map((v, j) => (
              <span
                key={j}
                style={{ transform: `translateY(${-j * 4}px) rotate(${(((i + j) % 3) - 1) * 9}deg)` }}
              >
                <Toy v={v} />
                {j === Math.min(c.length, 3) - 1 && c.length > 1 && <b>{c.length}</b>}
              </span>
            ))}
          </button>
        ))}
      </div>
      <div className="choices">
        {Array.from({ length: run.mode === 2 ? 6 : 7 }, (_, i) => (
          <span key={i} className="toy">
            {d.tray[i] !== undefined && <Toy v={d.tray[i]} />}
          </span>
        ))}
      </div>
    </>
  );
}
export const attic: Game = {
  id: "G33",
  title: ["Půdní poklady", "Attic Treasures"],
  levels: 24,
  cats: [2, 5],
  goal: [
    "Ukliď všechny hračky ze stolu. Tři stejné hračky v přihrádce zmizí.",
    "Clear the table. Triples disappear from the tray.",
  ],
  hint: [
    "Klepni na hračku, která leží navrchu. Snaž se dokončit trojici, než se přihrádka zaplní.",
    "Tap the top toy. Hold to see its name.",
  ],
  easy: ["Hra zvýrazní hračku, která ti doplní trojici.", "Complete triples on top."],
  hard: ["V přihrádce je jen šest míst.", "Overlapping triples and six slots."],
  init: (s) => ({ columns: setup(s).columns, tray: [] }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
