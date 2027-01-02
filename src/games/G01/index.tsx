import { Ink } from "../../shared/ink";
import { useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import type { Game, Options } from "../../core/rules";
import { Grid } from "../../shared/grid";
import { type Garden, batch, fits, schema, move, targets, rotate } from "./rules";
function Tile({ c, wood, ready = false }: { wood: boolean; c: number; ready?: boolean }) {
  return (
    <span className={`tile c${c}`} data-ready={ready}>
      {!!c && <Ink name={(wood ? "wood" : "tile") + c} />}
    </span>
  );
}
function Board({ run: s, t, change, paused }: Options) {
  const d = s.data as Garden,
    [choice, choose] = useState(-1),
    [blocked, mark] = useState(false),
    [ghost, preview] = useState<number[]>([]),
    [bloom, flower] = useState(new Set<number>());
  const stranded = s.id === "G34" && s.mode === 0 && !d.swapped && !fits(d, s);
  const ready = new Set<number>();
  if (ghost.length)
    for (const i of ghost) {
      if (s.id === "G34") {
        const start = (i % 9) - (i % 3) + Math.floor(i / 27) * 27;
        const square = Array.from({ length: 9 }, (_, j) => start + (j % 3) + Math.floor(j / 3) * 9);
        if (square.every((k) => d.cells[k] || ghost.includes(k))) for (const k of square) ready.add(k);
      }
      for (const delta of [1, 9]) {
        const row = Array.from({ length: 9 }, (_, j) => (delta === 1 ? i - (i % 9) : i % 9) + j * delta);
        if (row.every((k) => d.cells[k] || ghost.includes(k))) for (const k of row) ready.add(k);
      }
    }
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; moving: boolean; at: number } | null>(null);
  function place(i: number, k = choice) {
    if (paused || k < 0) return;
    const m = move(s, k, i);
    mark(!m);
    if (!m) {
      change(s, -11);
      return;
    }
    flower(m.cleared);
    setTimeout(() => flower(new Set()), 360);
    change(m.next, m.cleared.size ? 9 : 2);
    choose(-1);
  }
  return (
    <>
      <p>
        {s.id === "G34"
          ? t("Řádek, sloupec nebo 3 × 3", "Row, column or 3 × 3")
          : t("Vyplň řádek nebo sloupec", "Fill a row or column")}{" "}
        · {d.lines}
      </p>
      <div ref={box} className="garden">
        <Grid
          n={9}
          style={s.id === "G34" ? "soil wood" : "soil"}
          label={(i) => `${i + 1} ${d.cells[i] ? t("Obsazeno", "Filled") : t("Volno", "Empty")}`}
          preview={(i) => {
            const piece = d.pieces[choice];
            if (piece && !drag.current) preview(i < 0 ? [] : targets(d.cells, piece.shape, i));
          }}
          press={(i) => {
            if (!drag.current) place(i);
          }}
          render={(i) =>
            bloom.has(i) ? (
              <span className="bloom">
                <Tile wood={s.id === "G34"} c={3} />
              </span>
            ) : ghost.includes(i) ? (
              <span className="ghost">
                <Tile wood={s.id === "G34"} c={d.pieces[choice]?.color ?? 1} ready={ready.has(i)} />
              </span>
            ) : (
              <Tile wood={s.id === "G34"} c={d.cells[i]} ready={ready.has(i)} />
            )
          }
        />
      </div>
      <div className="pieces">
        {d.pieces.map((piece, k) => (
          <button
            key={k}
            aria-label={t("Dílek ", "Piece ") + (k + 1)}
            disabled={!piece}
            aria-pressed={choice === k}
            onClick={(e) => {
              if (!e.detail) {
                mark(false);
                choose(k);
              }
            }}
            onPointerDown={(e) => {
              if (drag.current) return;
              mark(false);
              choose(k);
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moving: false, at: -1 };
            }}
            onPointerMove={(e) => {
              const p = drag.current;
              if (!p || !piece || p.id !== e.pointerId) return;
              if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) {
                p.at = -1;
                preview([]);
                return;
              }
              p.moving = true;
              if (!box.current) return;
              const rect = box.current.getBoundingClientRect(),
                size = rect.width / 9;
              const x = Math.floor((e.clientX - rect.left) / size),
                row = (e.clientY - rect.top) / size,
                // Raise the preview above the thumb, easing it back down near the bottom edge.
                y = Math.floor(row - (e.pointerType === "touch" ? Math.min(1, (9 - row) / 2) : 0));
              const rows = piece.shape.split("/");
              p.at =
                x < 0 || x >= 9 || row < 0 || row >= 9
                  ? -1
                  : Math.min(x, 9 - rows[0].length) + 9 * Math.min(Math.max(0, y), 9 - rows.length);
              preview(targets(d.cells, piece.shape, p.at));
            }}
            onPointerUp={(e) => {
              const p = drag.current;
              if (p?.id !== e.pointerId) return;
              if (p.moving && p.at >= 0) place(p.at, k);
              preview([]);
              drag.current = null;
            }}
            onLostPointerCapture={(e) => {
              if (drag.current?.id !== e.pointerId) return;
              drag.current = null;
              preview([]);
            }}
          >
            {piece?.shape.split("/").map((row, i) => (
              <span className="strip" key={i}>
                {Array.from(row, (c, j) => (
                  <Tile wood={s.id === "G34"} key={j} c={+c * piece.color} />
                ))}
              </span>
            ))}
          </button>
        ))}
      </div>
      {s.mode === 0 && s.id === "G34" && (
        <button
          disabled={d.swapped}
          onClick={() => {
            const v = structuredClone(s);
            const fresh = { ...d, pieces: batch(v), swapped: true };
            if (!fits(fresh, s)) fresh.pieces[0].shape = "1";
            v.data = fresh;
            choose(-1);
            change(v);
          }}
        >
          {t("Vyměnit sadu", "Swap set")}
        </button>
      )}
      {s.mode === 0 && s.id === "G01" && (
        <button
          disabled={choice === -1}
          onClick={() => {
            const next = structuredClone(s),
              p = (next.data as Garden).pieces[choice];
            if (p) {
              mark(false);
              p.shape = rotate(p.shape);
              change(next);
            }
          }}
        >
          <RotateCw />
          {t("Otočit", "Rotate")}
        </button>
      )}
      <small>
        {stranded
          ? t("Nic se nevejde. Vyměň sadu!", "Out of space. Swap the set!")
          : blocked && !ghost.length
            ? t("Sem se dílek nevejde. Zkus jiné místo.", "That piece won’t fit here. Try another spot.")
            : ready.size
              ? t(`Sklidíš políček: ${ready.size}`, `Cleared cells: ${ready.size}`)
              : choice >= 0
                ? t("Klepni tam, kde bude levý horní roh dílku.", "Tap where the top left corner goes.")
                : t(
                    "Přetáhni některý dílek zdola na volná políčka.",
                    "Drag a piece from below onto free cells.",
                  )}
      </small>
    </>
  );
}
export const garden: Game = {
  id: "G01",
  title: ["Zahrada tvarů", "Block Garden"],
  cats: [2, 5],
  goal: [
    "Skládej dílky do záhonu. Plné řádky a sloupce zmizí a uvolní ti místo.",
    "Fill rows and columns to make them bloom. Play until nothing fits.",
  ],
  hint: [
    "Přetáhni dílek na prázdná políčka. Hra končí, když už se žádný dílek nevejde.",
    "Drag a piece or tap it and then its top left position.",
  ],
  easy: ["Dílky můžeš před položením otočit.", "Rotate the pieces."],
  hard: ["Přibudou dílky složené z pěti čtverečků.", "Includes irregular five-cell pieces."],
  init: (s) => ({ cells: Array(81).fill(0), pieces: batch(s), lines: 0 }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
