import { Ink } from "../../shared/ink";
import { Chess, type Square } from "chess.js";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { random, type Options, type Game, type Run } from "../../core/rules";
import { Grid } from "../../shared/grid";
const schema = z.strictObject({ moves: z.array(z.string().max(12)).max(2048), rotated: z.boolean() });
type Match = z.infer<typeof schema>;
export function replay(d: Match) {
  const game = new Chess();
  for (const move of d.moves) game.move(move, { strict: true });
  return game;
}
export function move(run: Run, san: string) {
  const s = structuredClone(run),
    d = s.data as Match;
  d.moves.push(san);
  s.steps++;
  const game = replay(d);
  if (game.isCheckmate()) {
    s.end = s.players === 1 && game.turn() === "w" ? "loss" : "win";
    s.winner = game.turn() === "w" ? "0 – 1" : "1 – 0";
    s.score = s.end === "win" ? 1 : 0;
  } else if (game.isDraw()) s.end = "draw";
  return s;
}
const square = (i: number) => ("abcdefgh"[i % 8] + (8 - Math.floor(i / 8))) as Square;
const pieces = { p: "♟︎", r: "♜︎", b: "♝︎", n: "♞︎", q: "♛︎", k: "♚︎" };
function Board({ run, t, paused, change }: Options) {
  const d = run.data as Match,
    g = useMemo(() => replay(d), [d]),
    [drag, look] = useState<[Square, Square | undefined]>(),
    [from, select] = useState<Square>(),
    [promo, set] = useState("q");
  const bot = run.players === 1 && g.turn() === "b",
    origin = drag?.[0] ?? from,
    options = origin ? g.moves({ square: origin, verbose: true }) : [];
  useEffect(() => {
    if (!bot || paused) return;
    const timer = setTimeout(() => {
      const s = structuredClone(run),
        values = { p: 1, b: 3, n: 3, r: 5, q: 9, k: 0 };
      const choices = g.moves({ verbose: true }).map((m) => ({
        san: m.san,
        value:
          random(s, 8) +
          (s.mode === 0
            ? 0
            : (m.captured ? values[m.captured] : 0) * 20 +
              (m.san.includes("#") ? 999 : m.san.includes("+") ? 5 : 0) +
              (m.promotion ? values[m.promotion] * 10 : 0)),
      }));
      if (choices.length) change(move(s, choices.sort((a, b) => b.value - a.value)[0].san));
    }, 400);
    return () => clearTimeout(timer);
  }, [bot, paused, run, g, change]);
  const pos = (i: number) => square(d.rotated ? 63 - i : i);
  return (
    <>
      <p>
        {g.turn() === "w" ? t("Bílý", "White") : t("Černý", "Black")}
        {g.inCheck() ? t(" · Šach", " · Check") : ""}
      </p>
      <Grid
        n={8}
        style="chess"
        track={(i, j) =>
          look(
            !bot && i >= 0 && g.get(pos(i))?.color === g.turn()
              ? [pos(i), j >= 0 ? pos(j) : undefined]
              : undefined,
          )
        }
        drop={(a, b) => {
          if (bot || g.get(pos(a))?.color !== g.turn()) return;
          const m = g
            .moves({ square: pos(a), verbose: true })
            .find((m) => m.to === pos(b) && (!m.promotion || m.promotion === promo));
          if (m) {
            select(undefined);
            change(move(run, m.san));
          } else select(pos(a));
        }}
        label={(i) => `${pos(i)} ${g.get(pos(i))?.type ?? ""}`}
        press={(i) => {
          if (bot) return;
          const k = pos(i),
            m = options.find((m) => m.to === k && (!m.promotion || m.promotion === promo));
          if (m) {
            select(undefined);
            change(move(run, m.san));
          } else select(g.get(k)?.color === g.turn() ? k : undefined);
        }}
        render={(i) => {
          const k = pos(i),
            p = g.get(k);
          return (
            <span
              className={p?.color === "w" ? "whitePiece" : ""}
              style={{
                background: origin === k ? "#fcc951" : drag?.[1] === k ? "#f7b990" : "transparent",
              }}
            >
              {p && <Ink name={p.color + p.type} />}
              {options.some((m) => m.to === k) && <i className="legal" data-take={!!p} />}
              <small>{k}</small>
            </span>
          );
        }}
      />
      <div className="choices">
        <button onClick={() => change({ ...run, data: { ...d, rotated: !d.rotated } })}>
          {t("Otočit", "Rotate")}
        </button>
        <label>
          {t("Proměna", "Promote")}
          <select value={promo} onChange={(e) => set(e.target.value)}>
            {(["q", "n", "b", "r"] as const).map((v) => (
              <option key={v} value={v}>
                {pieces[v]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="moves">{d.moves.join(" ")}</p>
    </>
  );
}
export const chess: Game = {
  id: "G49",
  title: ["Šachová zahrada", "Chess Garden"],
  max: 2,
  cats: [4, 6],
  goal: ["Dej soupeřovu králi mat.", "Checkmate the opposing king."],
  hint: [
    "Vyber figurku a jedno z vyznačených polí. Před proměnou zvol figuru.",
    "Pick a piece and a highlighted square. Choose promotion before moving.",
  ],
  easy: ["Náhodné tahy soupeře.", "Random opponent."],
  hard: ["Soupeř hledá braní a šachy.", "Opponent looks for captures and checks."],
  init: () => ({ moves: [], rotated: false }),
  valid: (d) => {
    const a = schema.safeParse(d);
    if (!a.success) return false;
    try {
      return !replay(a.data).isGameOver();
    } catch {
      return false;
    }
  },
  Board,
};
