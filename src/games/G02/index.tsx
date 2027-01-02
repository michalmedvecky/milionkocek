import { Ink, Stamp } from "../../shared/ink";
import levels from "./levels.json";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import type { Game, Options } from "../../core/rules";
import { Grid } from "../../shared/grid";
import { init, exchange, adjacent, suggest, type Gems } from "./rules";
function Gem({ n }: { n: number }) {
  if (!n) return null;
  return (
    <svg viewBox="0 0 40 40" className="gem" aria-hidden="true">
      <Stamp name={`gem${n % 10}`} x={20} y={20} size={41} />
      {n === 30 ? (
        <g fill="none" strokeWidth={4}>
          <path d="M9 23Q20 1 31 23" stroke="#fd4c75" />
          <path d="M12 26Q20 8 28 26" stroke="#3a62ff" />
        </g>
      ) : (
        n >= 10 && <path stroke="#fff1cd" strokeWidth="5" d={n < 20 ? "M3 20H37" : "M20 3V37"} />
      )}
    </svg>
  );
}
function Board({ run, t, paused, reduced, change }: Options) {
  const d = run.data as Gems,
    [choice, set] = useState(-1),
    [frame, paint] = useState<number[]>(),
    [bad, warn] = useState(false);
  const pending = useRef<ReturnType<typeof exchange>>(undefined);
  const [step, advance] = useState(0);
  useEffect(() => {
    const q = pending.current;
    if (paused || !q) return;
    const timer = setTimeout(
      () => {
        if (step >= q.frames.length || reduced) {
          pending.current = undefined;
          paint(undefined);
          change(q.next, Math.min(14, 3 + q.frames.length));
        } else {
          paint(q.frames[step]);
          advance(step + 1);
        }
      },
      reduced ? 0 : 105,
    );
    return () => clearTimeout(timer);
  }, [step, paused, reduced, change, frame]);
  function pair(a: number, b: number) {
    if (paused || pending.current) return;
    set(-1);
    const q = exchange(run, a, b);
    if (!q) {
      warn(true);
      change(run, -10);
      return;
    }
    warn(false);
    pending.current = q;
    paint(d.cells);
    advance(0);
  }
  const [aim, point] = useState<number[]>([]);
  const [idle, wait] = useState(false);
  useEffect(() => {
    wait(false);
    if (run.mode !== 1 || paused || choice !== -1 || frame) return;
    const timer = setTimeout(() => wait(true), 6500);
    return () => clearTimeout(timer);
  }, [run.mode, paused, choice, frame]);
  const help =
    (run.mode === 0 || idle || (run.mode === 1 && (bad || (run.level === 1 && !run.steps)))) &&
    !frame &&
    !paused &&
    choice < 0;
  const hint = useMemo(() => (help ? suggest(run) : []), [run, help]);
  const names = [
    t("Duha", "Rainbow"),
    t("Modrý", "Blue"),
    t("Růžový", "Pink"),
    t("Zelený", "Green"),
    t("Zlatý", "Gold"),
    t("Fialový", "Purple"),
  ];
  return (
    <>
      <div className="gemgoal">
        {d.thorns ? t("Trní a květináče", "Thorns and pots") : <Gem n={d.target} />}
        {d.need} · {t("Zbývá tahů", "Moves left")} {d.moves}
      </div>
      <Grid
        n={7}
        style={d.thorns ? "water wishes" : "water"}
        label={(i) => `${names[d.cells[i] % 10]} ${i + 1}`}
        track={(a, b) => {
          if (!pending.current) point(a >= 0 && b >= 0 && adjacent(a, b) ? [a, b] : []);
        }}
        swipe={pair}
        press={(i) => {
          if (pending.current) return;
          if (choice >= 0 && adjacent(choice, i)) pair(choice, i);
          else {
            warn(false);
            set(choice === i ? -1 : i);
          }
        }}
        render={(i) => (
          <span
            data-swap={aim.includes(i)}
            className={choice === i ? "marked" : hint?.includes(i) ? "suggested" : ""}
          >
            <Gem n={(frame ?? d.cells)[i]} />
            {d.thorns?.includes(i) && (
              <b className="thorn">
                <Ink name="thorn" />
              </b>
            )}
            {d.pots?.includes(i) && (
              <b className="pot">
                <Ink name="pot" />
              </b>
            )}
          </span>
        )}
      />
      <p aria-live="polite">
        {frame
          ? step >= 3
            ? t(`Kaskáda ×${Math.ceil(step / 2)}`, `Cascade ×${Math.ceil(step / 2)}`)
            : t("Kameny padají…", "Gems falling…")
          : bad
            ? t("Trojice nevznikla. Tah ti zůstává.", "Try another pair. No move lost.")
            : choice >= 0
              ? t("Teď klepni na sousední kámen.", "Now tap a neighbouring gem.")
              : hint?.length
                ? t("Prohoď dva označené kameny.", "Swap the two marked gems.")
                : t("Prohoď sousední kameny a slož trojici.", "Swap neighbours to make three.")}
      </p>
      <small>
        {bad && hint?.length
          ? t("Zkus teď vyměnit označenou dvojici.", "Try swapping the marked pair.")
          : d.thorns
            ? t("Spoj trojici vedle trní nebo pod květináčem.", "Match beside thorns or under pots.")
            : t("Sbírej barvu zobrazenou nad deskou.", "Collect the colour shown above the board.")}
      </small>
    </>
  );
}
export const schema = z.strictObject({
  cells: z
    .array(
      z
        .int()
        .min(1)
        .max(30)
        .refine((n) => n === 30 || (n % 10 >= 1 && n % 10 <= 5)),
    )
    .length(49),
  moves: z.int().min(1).max(30),
  target: z.int().min(1).max(5),
  need: z.int().min(1).max(40),
});
export const gems: Game = {
  id: "G02",
  cats: [2, 6],
  title: ["Vodopád drahokamů", "Gem Cascade"],
  levels: 30,
  goal: [
    "Nasbírej tolik drahokamů, kolik ukazuje počítadlo nahoře. Hlídej si počet tahů.",
    "Collect the target gems before you run out of moves.",
  ],
  hint: [
    "Prohoď prstem dva sousední kameny. Tři nebo víc stejných v řadě zmizí.",
    "Swipe to a neighbor or tap two adjacent gems.",
  ],
  easy: ["Máš osm tahů navíc. Hra ti ukáže možný tah.", "Eight extra moves and hints."],
  hard: ["Máš o čtyři tahy méně.", "Four fewer moves."],
  init: (s) => {
    s.seed = levels[s.level - 1].seed;
    return init(s);
  },
  valid: (d) => schema.safeParse(d).success,
  Board,
};
