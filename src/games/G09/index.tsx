import { Ink } from "../../shared/ink";
import { useEffect, useState } from "react";
import { z } from "zod";
import { playerNumber, shuffle, type Options, type Game, type Run } from "../../core/rules";
import { Grid } from "../../shared/grid";
const schema = z.strictObject({
  deck: z.array(z.int().min(0).max(14)).max(30),
  open: z.array(z.int().min(0).max(29)).max(2),
  pairs: z.array(z.int().min(0).max(14)).max(15),
  turn: z.int().min(0).max(3),
  points: z.array(z.int().min(0).max(15)).max(4),
});
export type Cards = z.infer<typeof schema>;
export function flip(run: Run, i: number) {
  const s = structuredClone(run),
    d = s.data as Cards;
  if (d.open.length === 2 || d.pairs.includes(d.deck[i]) || d.open.includes(i) || s.end) return run;
  d.open.push(i);
  if (d.open.length === 2) {
    s.steps++;
    if (d.deck[d.open[0]] === d.deck[i]) {
      d.points[d.turn]++;
      d.pairs.push(d.deck[i]);
      d.open = [];
      s.score = s.players === 1 ? Math.max(1, 1000 - s.steps) : Math.max(...d.points);
      if (d.pairs.length * 2 === d.deck.length) {
        s.end = s.players === 1 ? "win" : d.points.filter((v) => v === s.score).length > 1 ? "draw" : "done";
        if (s.players > 1) s.winner = d.points.join(" – ");
      }
    }
  }
  return s;
}
const animals = [
  "liška",
  "medvěd",
  "zajíc",
  "kočka",
  "sova",
  "jezevec",
  "myš",
  "rys",
  "jelen",
  "mýval",
  "veverka",
  "vlk",
  "panda",
  "králík",
  "tygr",
];
const en = [
  "fox",
  "bear",
  "hare",
  "cat",
  "owl",
  "badger",
  "mouse",
  "lynx",
  "deer",
  "raccoon",
  "squirrel",
  "wolf",
  "panda",
  "rabbit",
  "tiger",
];
function Animal({ v }: { v: number }) {
  const c = [
    "#ef7731",
    "#955834",
    "#dbb38a",
    "#ffce62",
    "#aa6e41",
    "#555b78",
    "#ac9aac",
    "#c78342",
    "#bd7449",
    "#a3acbb",
    "#dd5635",
    "#6a879b",
    "#f4f4ef",
    "#ffffff",
    "#ff9728",
  ][v];
  return (
    <svg style={{ width: "100%", height: "100%" }} viewBox="0 0 80 80" aria-hidden="true">
      {[-1, 1].map((k) => (
        <g key={k} transform={`translate(40 0) scale(${k} 1)`}>
          {v === 8 && (
            <path
              d="M12 30 25 14V3 M25 14 35 9"
              stroke="#674338"
              fill="none"
              strokeWidth="5"
              strokeLinecap="round"
            />
          )}
          {[1, 6, 12].includes(v) ? (
            <circle cx="20" cy="27" r={v === 6 ? 16 : 12} fill={v === 12 ? "#222947" : c} />
          ) : v === 2 || v === 13 ? (
            <ellipse cx="13" cy="23" rx="9" ry="22" fill={c} />
          ) : (
            <path d="M8 30 30 10 27 47Z" fill={c} />
          )}
        </g>
      ))}
      <ellipse cx="40" cy="46" rx="30" ry="26" fill={c} stroke="#192a29" strokeWidth={2} />
      <path d="M29 60Q40 67 51 60" fill="none" stroke="#192a29" strokeWidth="2" />
      {[-1, 1].map((k) => (
        <g key={k} transform={`translate(40 0) scale(${k} 1)`}>
          {[12, 9, 5, 4].includes(v) && (
            <ellipse cx="13" cy="43" rx="12" ry={v === 5 ? 18 : 11} fill={v === 4 ? "#fff5b0" : "#30324b"} />
          )}
          <circle cx="13" cy="44" r="6" fill="white" />
          <circle cx="12" cy="45" r="4.3" fill="#22253f" />
          <ellipse cx="6" cy="56" rx="9" ry="7" fill="#fff1df" />
          {[14, 3, 7].includes(v) && <path d="M3 22 9 22 7 34Z" fill="#5a403e" />}
        </g>
      ))}
      <path d="M34 52 Q40 49 46 52 L40 58Z" fill={v === 4 ? "#f7872e" : "#262843"} />
    </svg>
  );
}
function Board({ run, t, paused, change }: Options) {
  const d = run.data as Cards;
  const [aim, point] = useState(-1);
  useEffect(() => {
    if (d.open.length !== 2 || paused) return;
    const timer = setTimeout(
      () => change({ ...run, data: { ...d, open: [], turn: (d.turn + 1) % run.players } }, -4),
      [1250, 900, 740][run.mode],
    );
    return () => clearTimeout(timer);
  }, [d, paused, change, run]);
  return (
    <>
      <p>
        {run.players === 1
          ? d.open.length === 2
            ? t("Zapamatuj si, kde leží.", "Remember their positions.")
            : d.open.length === 1
              ? t("Kde je stejné zvíře?", "Find the other card with this animal.")
              : !run.steps
                ? t("Otoč dvě karty.", "Turn over two cards.")
                : `${t("Pokusy", "Attempts")} ${run.steps}`
          : `${t("Na tahu hráč ", "Player ") + playerNumber(run, d.turn)} · ${d.points.join(" – ")}`}
      </p>
      <Grid
        n={[4, 5, 6][run.mode]}
        size={d.deck.length}
        style="cards"
        preview={point}
        label={(i) =>
          `${i + 1} ${d.open.includes(i) || d.pairs.includes(d.deck[i]) ? t(animals[d.deck[i]], en[d.deck[i]]) : t("Karta", "Card")}`
        }
        press={(i) => {
          if (d.open.length < 2 && !d.open.includes(i) && !d.pairs.includes(d.deck[i])) change(flip(run, i));
        }}
        render={(i) =>
          d.pairs.includes(d.deck[i]) || d.open.includes(i) ? (
            <span className={d.pairs.includes(d.deck[i]) ? "pair" : ""}>
              <Animal v={d.deck[i]} />
            </span>
          ) : (
            <span data-card={aim === i}>
              <Ink name="card" />
            </span>
          )
        }
      />
      <p>
        {t("Dvojice", "Pairs")} {d.pairs.length}/{d.deck.length / 2}
        {run.players === 1 && ` · ${t("Omyly", "Misses")} ${run.steps - d.pairs.length}`}
      </p>
    </>
  );
}
export const memory: Game = {
  id: "G09",
  title: ["Pexeso", "Forest Pairs"],
  cats: [4, 6],
  max: 4,
  goal: ["Najdi všechny dvojice stejných zvířat.", "Find the most animal pairs. Play again after a match."],
  hint: [
    "Klepni na dvě karty. Když se zvířata liší, zapamatuj si, kde byla. Za dvojici hraješ znovu.",
    "Turn over two different cards. Remember their positions.",
  ],
  easy: ["Hledáš šest dvojic.", "Six pairs."],
  hard: ["Hledáš patnáct dvojic.", "Fifteen pairs."],
  init: (s) => ({
    deck: shuffle(
      s,
      Array.from({ length: [12, 20, 30][s.mode] }, (_, i) => Math.floor(i / 2)),
    ),
    open: [],
    pairs: [],
    turn: 0,
    points: Array(s.players).fill(0),
  }),
  valid: (d, s) => {
    const a = schema.safeParse(d);
    return (
      a.success &&
      a.data.deck.length === [12, 20, 30][s.mode] &&
      a.data.turn < s.players &&
      a.data.points.length === s.players
    );
  },
  Board,
};
