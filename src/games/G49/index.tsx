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
const values = { p: 1, b: 3, n: 3, r: 5, q: 9, k: 0 };
export function chessReply(g: Chess, s: Run) {
  const choices = g.moves({ verbose: true }).map((m) => {
    let value = random(s, 6);
    if (s.mode === 0) return { san: m.san, value };
    if (m.san.endsWith("#")) return { san: m.san, value: 10000 };
    if (m.captured) value += values[m.captured] * 24;
    if (m.promotion) value += values[m.promotion] * 24;
    if (m.san.endsWith("+")) value += 5;
    if (/^[de][45]$/.test(m.to)) value += 5;
    if ("bn".includes(m.piece) && m.from.endsWith("8")) value += 4;
    if (m.isKingsideCastle() || m.isQueensideCastle()) value += 8;
    const after = new Chess(m.after);
    if (after.isAttacked(m.to, "w") && !after.isAttacked(m.to, "b"))
      value -= values[m.promotion ?? m.piece] * 24;
    if (s.mode === 2) {
      let worst = 0;
      for (const reply of after.moves({ verbose: true })) {
        if (reply.san.endsWith("#")) {
          worst = 5000;
          break;
        }
        const gain =
          (reply.captured ? values[reply.captured] : 0) + (reply.promotion ? values[reply.promotion] - 1 : 0);
        const risk = after.isAttacked(reply.to, "b") ? values[reply.piece] : 0;
        worst = Math.max(worst, (gain - risk) * 24 + (reply.san.endsWith("+") ? 4 : 0));
      }
      value -= worst;
    }
    return { san: m.san, value };
  });
  return choices.sort((a, b) => b.value - a.value)[0]?.san;
}
function Board({ run, t, paused, change }: Options) {
  const d = run.data as Match,
    g = useMemo(() => replay(d), [d]),
    [drag, look] = useState<[Square, Square | undefined]>(),
    [from, select] = useState<Square>(),
    [promo, set] = useState("q");
  const [illegal, warn] = useState(false);
  const bot = run.players === 1 && g.turn() === "b",
    origin = drag?.[0] ?? from,
    options = origin ? g.moves({ square: origin, verbose: true }) : [];
  useEffect(() => {
    if (!bot || paused) return;
    const timer = setTimeout(() => {
      const s = structuredClone(run);
      const san = chessReply(g, s);
      if (san) change(move(s, san));
    }, 400);
    return () => clearTimeout(timer);
  }, [bot, paused, run, g, change]);
  const last = useMemo(() => g.history({ verbose: true }).at(-1), [g]);
  const pos = (i: number) => square(d.rotated ? 63 - i : i);
  return (
    <>
      <p>
        {g.turn() === "w" ? t("Bílý", "White") : t("Černý", "Black")}
        {last && ` · ${last.from}–${last.to}`}
        {g.inCheck() ? t(" · Šach", " · Check") : ""}
        {bot
          ? t(" · Přemýšlím…", " · Thinking…")
          : run.mode === 0 && origin && options.some((m) => m.san.endsWith("#"))
            ? t(" · Mat v tahu!", " · Mate in one!")
            : illegal
              ? t(" · Sem nemůžeš", " · Illegal move")
              : origin
                ? options.length
                  ? t(" · Vyber cíl", " · Pick a target")
                  : t(" · Bez tahu", " · No legal moves")
                : !last
                  ? t(" · Vyber figurku", " · Pick a piece")
                  : ""}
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
          warn(false);
          if (m) {
            select(undefined);
            change(move(run, m.san));
          } else {
            warn(true);
            select(pos(a));
          }
        }}
        label={(i) => `${pos(i)} ${g.get(pos(i))?.type ?? ""}`}
        press={(i) => {
          if (bot) return;
          const k = pos(i),
            m = options.find((m) => m.to === k && (!m.promotion || m.promotion === promo));
          warn(false);
          if (m) {
            select(undefined);
            change(move(run, m.san));
          } else if (g.get(k)?.color === g.turn()) select(k === from ? undefined : k);
          else warn(true);
        }}
        render={(i) => {
          const k = pos(i),
            p = g.get(k);
          return (
            <span
              className={p?.color === "w" ? "whitePiece" : ""}
              style={{
                background:
                  origin === k
                    ? "#fcc951"
                    : drag?.[1] === k
                      ? options.some((m) => m.to === k)
                        ? "#94d4ac"
                        : "#f7b990"
                      : last && (k === last.from || k === last.to)
                        ? "#efb73b80"
                        : "transparent",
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
  goal: [
    "Dej soupeři mat. Zaútoč na jeho krále tak, aby se nemohl zachránit.",
    "Checkmate the opposing king.",
  ],
  hint: [
    "Klepni na svou figurku a potom na zvýrazněné pole. Začít můžeš pěšcem před králem.",
    "Pick a piece and a highlighted square. Choose promotion before moving.",
  ],
  easy: ["Soupeř táhne náhodně.", "Random opponent."],
  hard: ["Soupeř si hlídá figurky a hledá cestu k matu.", "The bot checks replies, material and mate."],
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
