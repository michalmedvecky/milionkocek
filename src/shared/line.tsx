import { Ink } from "./ink";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ZoomIn } from "lucide-react";
import { chooseMove } from "./lineBot";
import { playerNumber, type Run, type Options, type Text } from "../core/rules";
import { Grid } from "./grid";
export type Lines = { cells: number[]; turn: number; results: number[]; line: number[]; moves?: number[] };
function dims(s: Run) {
  return s.id === "G27" ? [7, 6, 4] : s.mode === 0 ? [3, 3, 3] : s.mode === 1 ? [10, 10, 5] : [15, 15, 5];
}
export function init(s: Run) {
  const [w, h] = dims(s);
  return { cells: Array(w * h).fill(0), turn: 1, results: [0, 0], line: [], moves: [] };
}
export function valid(d: unknown, s: Run) {
  const [w, h] = dims(s);
  return z
    .strictObject({
      cells: z.array(z.int().min(0).max(2)).length(w * h),
      turn: z.literal([1, 2]),
      results: z.array(z.int()).length(2),
      line: z.array(z.int()).max(15),
      moves: z
        .array(
          z
            .int()
            .min(0)
            .max(w * h - 1),
        )
        .max(w * h)
        .optional(),
    })
    .safeParse(d).success;
}
export function line(c: number[], w: number, i: number, player: number) {
  let best = [i];
  for (const [x, y] of [
    [1, 0],
    [1, 1],
    [0, 1],
    [1, -1],
  ]) {
    const row = [i];
    for (const sign of [-1, 1])
      for (let j = i; ; ) {
        const k = j + (x + y * w) * sign;
        if (c[k] !== player || Math.abs((j % w) - (k % w)) > 1) break;
        row.push(k);
        j = k;
      }
    if (row.length > best.length) best = row;
  }
  return best;
}
export function target(s: Run, i: number) {
  const c = (s.data as Lines).cells;
  if (!Number.isInteger(i) || i < 0 || i >= c.length) return -1;
  if (s.id !== "G27") return !c[i] ? i : -1;
  for (let k = (i % 7) + 35; k >= 0; k -= 7) if (!c[k]) return k;
  return -1;
}
export function place(run: Run, i: number) {
  const k = target(run, i);
  if (k < 0 || run.end) return run;
  const s = structuredClone(run),
    [w, , need] = dims(s),
    d = s.data as Lines;
  d.cells[k] = d.turn;
  d.moves ??= [];
  d.moves.push(k);
  s.steps++;
  const path = line(d.cells, w, k, d.turn);
  if (path.length >= need) {
    d.results[d.turn - 1] = 1;
    d.line = path;
    s.end = s.players === 1 && d.turn === 2 ? "loss" : "win";
    s.score = s.end === "win" ? 1000 - s.steps : 0;
    s.winner = s.id === "G26" ? (d.turn === 1 ? "×" : "○") : d.turn === 1 ? "★" : "○";
  } else if (!d.cells.includes(0)) s.end = "draw";
  else d.turn = 3 - d.turn;
  return s;
}
export function bot(s: Run) {
  const next = structuredClone(s),
    d = next.data as Lines;
  return place(next, chooseMove(next, d.cells, dims(next), d.turn));
}
const piece = (gravity: boolean, v: number) => (gravity ? `disc${v}` : v === 1 ? "cross" : "ring");

export function LineReview({ run, t }: { run: Run; t: Text }) {
  const d = run.data as Lines,
    [w, h] = dims(run),
    moves = d.moves ?? [];
  const [ply, seek] = useState(moves.length);
  const hidden = new Set(moves.slice(ply));
  const win = ply === moves.length && d.line.length > 0;
  const first = Math.min(...d.line),
    last = Math.max(...d.line);
  const gravity = run.id === "G27";
  const player =
    run.players === 1
      ? d.turn === 1
        ? t("Vyhráváš", "You win")
        : t("Vyhrál soupeř", "Bot wins")
      : t(`Vyhrává hráč ${d.turn}`, `Player ${d.turn} wins`);
  return (
    <>
      <strong>
        {run.end === "draw" ? t("Remíza", "Draw") : player} · {t("Počet tahů", "Moves")} {run.steps}
      </strong>
      <div className="reviewBoard" style={{ gridTemplateColumns: `repeat(${w},1fr)` }}>
        {d.cells.map((v, i) => (
          <span key={i} data-last={i === moves[ply - 1]} data-win={win && d.line.includes(i)}>
            {!!v && !hidden.has(i) && <Ink name={piece(gravity, v)} />}
          </span>
        ))}
        {win && (
          <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`}>
            <line
              x1={(first % w) + 0.5}
              y1={Math.floor(first / w) + 0.5}
              x2={(last % w) + 0.5}
              y2={Math.floor(last / w) + 0.5}
              stroke="#192a29"
              strokeWidth=".095"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
      {!!moves.length && (
        <div className="choices reviewControls">
          <button
            disabled={!ply}
            onClick={() => seek(ply - 1)}
            aria-label={t("Předchozí tah", "Previous move")}
          >
            ←
          </button>
          <input
            type="range"
            min={0}
            max={moves.length}
            value={ply}
            aria-label={t("Průběh partie", "Move history")}
            onChange={(e) => seek(+e.target.value)}
          />
          <span>
            {run.steps - moves.length + ply}/{run.steps}
          </span>
          <button
            disabled={ply === moves.length}
            onClick={() => seek(ply + 1)}
            aria-label={t("Další tah", "Next move")}
          >
            →
          </button>
        </div>
      )}
    </>
  );
}
export function LineBoard({ run, t, paused, change }: Options) {
  const d = run.data as Lines,
    [w, h] = dims(run),
    gravity = run.id === "G27",
    solo = run.players === 1 && d.turn === 2;
  const [invalid, warn] = useState(false);
  const [hover, look] = useState(-1);
  const [ghost, set] = useState(-1),
    [zoom, scale] = useState(false);
  useEffect(() => {
    if (!solo || paused || run.end) return;
    const token = setTimeout(() => change(bot(run)), 400);
    return () => clearTimeout(token);
  }, [solo, paused, run, change]);
  const preview = hover >= 0 && !solo ? target(run, hover) : ghost;
  const need = dims(run)[2];
  const finish = preview >= 0 && run.mode !== 2 && line(d.cells, w, preview, d.turn).length >= need;
  const block = preview >= 0 && run.mode !== 2 && line(d.cells, w, preview, 3 - d.turn).length >= need;
  function tap(i: number) {
    if (solo || paused || run.end) return;
    const k = target(run, i);
    warn(k < 0);
    if (k < 0) {
      set(-1);
      change(run, -9);
      return;
    }
    if ((gravity || w > 3) && ghost !== k) {
      set(k);
      return;
    }
    set(-1);
    change(place(run, i));
  }
  return (
    <>
      <p className="lineTurn" aria-live="polite">
        <Ink name={piece(gravity, d.turn)} size={27} />
        {solo
          ? t("Soupeř přemýšlí", "Bot is thinking")
          : run.players === 1
            ? t("Tvůj tah", "Your move")
            : t("Hráč ", "Player ") + playerNumber(run, d.turn - 1)}
        <span>
          {invalid
            ? gravity
              ? t("Plný sloupec", "Full column")
              : t("Obsazeno", "Taken")
            : finish
              ? t("Výhra!", "Win!")
              : block
                ? t("Blok!", "Block!")
                : preview >= 0
                  ? gravity
                    ? `${t("Sloupec", "Column")} ${(preview % w) + 1}`
                    : `${String.fromCharCode(65 + (preview % w))}${1 + Math.floor(preview / w)}`
                  : !run.steps
                    ? gravity
                      ? t("Vyber sloupec", "Pick a column")
                      : t("Vyber pole", "Pick a square")
                    : `${t("Tah", "Move")} ${run.steps + 1}`}
        </span>
      </p>
      <div className={`lineWrap${zoom ? " zoom" : ""}`}>
        <Grid
          n={w}
          size={w * h}
          style={gravity ? "discs" : "notebook"}
          label={(i) => `${i + 1} · ${d.cells[i]}`}
          press={tap}
          preview={zoom ? undefined : look}
          render={(i) => {
            const v = d.cells[i] || (preview === i ? d.turn : 0);
            return (
              <>
                {gravity && preview >= 0 && preview % w === i % w && i < preview && (
                  <i className="fallLine" />
                )}
                {!!v && (
                  <span className="counter" data-last={i === d.moves?.at(-1)} data-ghost={preview === i}>
                    <Ink name={piece(gravity, v)} />
                  </span>
                )}
              </>
            );
          }}
        />
      </div>
      {w > 3 && (
        <div className="choices">
          <button aria-pressed={zoom} aria-label={t("Lupa", "Zoom")} onClick={() => scale(!zoom)}>
            <ZoomIn />
          </button>
          <button
            disabled={ghost < 0}
            aria-label={t("Zrušit výběr", "Clear selection")}
            onClick={() => set(-1)}
          >
            ×
          </button>
          <button className={ghost >= 0 ? "primary" : ""} disabled={ghost < 0} onClick={() => tap(ghost)}>
            {t("Potvrdit tah", "Confirm move")}
          </button>
        </div>
      )}
    </>
  );
}
