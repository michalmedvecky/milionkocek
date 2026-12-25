import { Ink } from "./ink";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ZoomIn } from "lucide-react";
import { random, type Run, type Options } from "../core/rules";
import { Grid } from "./grid";
export type Lines = { cells: number[]; turn: number; results: number[]; line: number[] };
function dims(s: Run) {
  return s.id === "G27" ? [7, 6, 4] : s.mode === 0 ? [3, 3, 3] : s.mode === 1 ? [10, 10, 5] : [15, 15, 5];
}
export function init(s: Run) {
  const [w, h] = dims(s);
  return { cells: Array(w * h).fill(0), turn: 1, results: [0, 0], line: [] };
}
export function valid(d: unknown, s: Run) {
  const [w, h] = dims(s);
  return z
    .strictObject({
      cells: z.array(z.int().min(0).max(2)).length(w * h),
      turn: z.literal([1, 2]),
      results: z.array(z.int()).length(2),
      line: z.array(z.int()).max(15),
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
  s.steps++;
  const path = line(d.cells, w, k, d.turn);
  if (path.length >= need) {
    d.results[d.turn - 1] = 1;
    d.line = path;
    s.end = s.players === 1 && d.turn === 2 ? "loss" : "win";
    s.score = s.end === "win" ? 1000 - s.steps : 0;
    s.winner = d.turn === 1 ? "☀ / ★" : "☾ / ○";
  } else if (!d.cells.includes(0)) s.end = "draw";
  else d.turn = 3 - d.turn;
  return s;
}
function bot(s: Run) {
  const next = structuredClone(s),
    d = next.data as Lines,
    [w, , need] = dims(s);
  const choices = d.cells.flatMap((v, i) => (!v && target(s, i) === i ? [i] : []));
  let best = -1,
    pick = 0;
  for (const i of choices) {
    const own = line(d.cells, w, i, 2).length,
      enemy = line(d.cells, w, i, 1).length;
    const cost =
      random(next, 20) +
      (s.mode === 0
        ? 0
        : own >= need
          ? 999
          : enemy >= need
            ? 500
            : s.mode === 2
              ? own ** 2 * 5 + enemy ** 2 * 4
              : 0);
    if (cost > best) {
      best = cost;
      pick = i;
    }
  }
  return place(next, pick);
}
export function LineBoard({ run, t, paused, change }: Options) {
  const d = run.data as Lines,
    [w, h] = dims(run),
    gravity = run.id === "G27",
    solo = run.players === 1 && d.turn === 2;
  const [hover, look] = useState(-1);
  const [ghost, set] = useState(-1),
    [zoom, scale] = useState(false);
  useEffect(() => {
    if (!solo || paused) return;
    const token = setTimeout(() => change(bot(run)), 400);
    return () => clearTimeout(token);
  }, [solo, paused, run, change]);
  const preview = hover >= 0 && !solo ? target(run, hover) : ghost;
  function tap(i: number) {
    if (solo) return;
    const k = target(run, i);
    if (k < 0) {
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
      <p>
        {t("Na tahu", "Turn")} · {solo ? t("Soupeř", "Bot") : d.turn}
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
                  <span className="counter" data-ghost={preview === i}>
                    <Ink name={gravity ? `disc${v}` : v === 1 ? "cross" : "ring"} />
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
          <button disabled={ghost < 0} onClick={() => tap(ghost)}>
            {t("Potvrdit tah", "Confirm move")}
          </button>
        </div>
      )}
    </>
  );
}
