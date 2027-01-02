import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowLeft, ArrowRight } from "lucide-react";
import { z } from "zod";
import { random, type Run, type Options, type Game } from "../../core/rules";
type Data = { cells: number[]; continued: boolean };
export function merge(line: number[]) {
  const a = line.filter(Boolean),
    out: number[] = [];
  let score = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === a[i + 1]) {
      out.push(a[i] * 2);
      score += a[i] * 2;
      i++;
    } else out.push(a[i]);
  }
  return { values: out.concat(Array(line.length - out.length).fill(0)), score };
}
function add(s: Run, c: number[], first = false) {
  const free = c.flatMap((v, i) => (v ? [] : [i]));
  c[free[random(s, free.length)]] = first || random(s, 10) < 9 ? 2 : 4;
}
export function slide(s: Run, dir: number) {
  const next = structuredClone(s),
    d = next.data as Data,
    c = d.cells,
    n = Math.sqrt(c.length);
  for (let row = 0; row < n; row++) {
    const indices = Array.from({ length: n }, (_, i) => (dir % 2 ? row + i * n : row * n + i));
    if (dir >= 2) indices.reverse();
    const m = merge(indices.map((i) => c[i]));
    indices.forEach((v, i) => {
      c[v] = m.values[i];
    });
    next.score += m.score;
  }
  if (c.every((v, i) => v === (s.data as Data).cells[i])) return s;
  add(next, c);
  next.steps++;
  if (c.every((v, i) => v && v !== c[i + n] && ((i + 1) % n === 0 || v !== c[i + 1]))) next.end = "done";
  return next;
}
function Board({ run, t, change, paused }: Options) {
  const d = run.data as Data,
    n = Math.sqrt(d.cells.length),
    target = run.mode === 2 ? 256 : 2048;
  const [direction, show] = useState(-1);
  function swipe(x: number, y: number) {
    const dx = x - pointer.current[0],
      dy = y - pointer.current[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return -1;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 0) : dy > 0 ? 3 : 1;
  }
  const [blocked, mark] = useState(false);
  const pointer = useRef<number[]>([]);
  const won = !d.continued && d.cells.includes(target);
  const merges =
    run.mode !== 2 && (!run.score || blocked) && !won
      ? [0, 1, 2, 3].filter((i) => slide(run, i).score > run.score)
      : [];
  function go(i: number) {
    if (!won) {
      const next = slide(run, i);
      mark(next === run);
      if (next !== run) change(next);
    }
  }
  useEffect(() => {
    if (paused) return;
    const fn = (e: KeyboardEvent) => {
      const i = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].indexOf(e.key);
      if (i >= 0) {
        e.preventDefault();
        go(i);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  });
  return (
    <>
      <p>
        {blocked
          ? t("Tímhle směrem to nejde.", "No move that way.")
          : won
            ? t("Cíl splněn!", "Target reached!")
            : d.continued
              ? t("Největší kámen", "Highest tile")
              : t("Spoj čísla do", "Merge to")}{" "}
        {!blocked && (d.continued ? Math.max(...d.cells) : target)}
        {!won && !blocked && merges.length > 0
          ? t(" · Žlutou spojíš dvojici", " · Gold merges a pair")
          : !blocked &&
            !won &&
            !d.continued &&
            ` · ${t("Další", "Next")} ${Math.min(target, 2 * Math.max(...d.cells))}`}
      </p>
      <div
        className="board numbers"
        data-blocked={blocked}
        onLostPointerCapture={(e) => {
          if (pointer.current[2] === e.pointerId) {
            pointer.current = [];
            show(-1);
          }
        }}
        style={{ gridTemplateColumns: `repeat(${n},1fr)` }}
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pointer.current = [e.clientX, e.clientY, e.pointerId];
        }}
        onPointerMove={(e) => {
          if (pointer.current[2] === e.pointerId) show(swipe(e.clientX, e.clientY));
        }}
        onPointerUp={(e) => {
          if (pointer.current[2] !== e.pointerId) return;
          const dir = swipe(e.clientX, e.clientY);
          pointer.current = [];
          show(-1);
          if (dir >= 0) go(dir);
        }}
      >
        {d.cells.map((v, i) => (
          <span
            key={`${i}-${v}`}
            data-filled={!!v}
            style={{
              background: v
                ? ["#ffedbc", "#efb73b", "#ea9a89", "#99c9c1", "#bacc71", "#c7aecf"][(Math.log2(v) - 1) % 6]
                : "#fff4d433",
              fontSize: v >= 1024 ? "min(4vw,25px)" : undefined,
            }}
          >
            {v || ""}
          </span>
        ))}
      </div>
      <div className="choices">
        {won ? (
          <>
            <button onClick={() => change({ ...run, end: "win" })}>{t("Dokončit", "Finish")}</button>
            <button onClick={() => change({ ...run, data: { ...d, continued: true } })}>
              {t("Pokračovat", "Continue")}
            </button>
          </>
        ) : (
          [ArrowLeft, ArrowUp, ArrowRight, ArrowDown].map((Icon, i) => (
            <button
              key={i}
              aria-label={t("Směr ", "Direction ") + ["←", "↑", "→", "↓"][i]}
              data-merge={merges.includes(i)}
              aria-pressed={direction === i}
              onClick={() => go(i)}
            >
              <Icon />
            </button>
          ))
        )}
      </div>
    </>
  );
}
export const numbers: Game = {
  id: "G04",
  cats: [2, 6],
  title: ["Číselné ostrovy", "Number Islands"],
  goal: [
    "Spojuj stejná čísla, dokud nevytvoříš kámen s číslem 2048.",
    "Merge equal tiles to 2048. Each tile merges only once per move.",
  ],
  hint: [
    "Přejeď prstem po desce. Všechny kameny se posunou tím směrem a ze dvou dvojek vznikne čtyřka.",
    "Swipe across the board or use arrow keys.",
  ],
  easy: ["Na desce 5 × 5 máš víc místa.", "Bigger 5 × 5 grid."],
  hard: ["Na desce 3 × 3 máš míň místa.", "Reach 256 on a 3 × 3 board."],
  init: (s) => {
    const cells = Array([25, 16, 9][s.mode]).fill(0);
    add(s, cells, true);
    add(s, cells, true);
    return { cells, continued: false };
  },
  valid: (d, s) =>
    z
      .strictObject({
        continued: z.boolean(),
        cells: z
          .array(
            z
              .int()
              .nonnegative()
              .refine((n) => !n || Number.isInteger(Math.log2(n))),
          )
          .length([25, 16, 9][s.mode]),
      })
      .safeParse(d).success,
  Board,
};
