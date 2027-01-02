import { useEffect, useState } from "react";
import {
  Cat,
  Dog,
  Rabbit,
  Bird,
  Fish,
  Snail,
  Turtle,
  Squirrel,
  Car,
  Plane,
  TrainFront,
  Bike,
  Ship,
  TramFront,
  Bus,
  Truck,
  Apple,
  Banana,
  Cherry,
  Carrot,
  IceCreamCone,
  Candy,
  Pizza,
  Croissant,
  Key,
  Clock,
  Phone,
  Camera,
  Brush,
  Bell,
  Glasses,
  Umbrella,
  TreePine,
  Flower,
  Leaf,
  Clover,
  Mountain,
  Shell,
  Sun,
  Moon,
  Guitar,
  Piano,
  Drum,
  Mic,
  Headphones,
  Radio,
  Music,
  Disc3,
} from "lucide-react";
import { random, shuffle, type Game, type Run, type Options, type Text } from "../../core/rules";
export const collection = [
  [
    "Zvířata",
    "Animals",
    "kočka pes králík pták ryba šnek želva veverka",
    "cat dog rabbit bird fish snail turtle squirrel",
    [Cat, Dog, Rabbit, Bird, Fish, Snail, Turtle, Squirrel],
  ],
  [
    "Doprava",
    "Transport",
    "auto letadlo vlak kolo loď tramvaj autobus náklaďák",
    "car plane train bike ship tram bus truck",
    [Car, Plane, TrainFront, Bike, Ship, TramFront, Bus, Truck],
  ],
  [
    "Jídlo",
    "Food",
    "jablko banán třešně mrkev zmrzlina bonbon pizza rohlík",
    "apple banana cherries carrot ice-cream candy pizza croissant",
    [Apple, Banana, Cherry, Carrot, IceCreamCone, Candy, Pizza, Croissant],
  ],
  [
    "Předměty",
    "Objects",
    "klíč hodiny telefon fotoaparát štětec zvonek brýle deštník",
    "key clock phone camera brush bell glasses umbrella",
    [Key, Clock, Phone, Camera, Brush, Bell, Glasses, Umbrella],
  ],
  [
    "Příroda",
    "Nature",
    "smrk květ list jetel hora mušle slunce měsíc",
    "spruce flower leaf clover mountain shell sun moon",
    [TreePine, Flower, Leaf, Clover, Mountain, Shell, Sun, Moon],
  ],
  [
    "Hudba",
    "Music",
    "kytara klavír buben mikrofon sluchátka rádio nota deska",
    "guitar piano drum microphone headphones radio note record",
    [Guitar, Piano, Drum, Mic, Headphones, Radio, Music, Disc3],
  ],
] as const;
export type Secret = {
  turn: number;
  spy: number;
  secret: number;
  phase: "role" | "talk" | "vote" | "guess";
  votes: number[];
  pool: number[];
  answers: number[];
  again: boolean;
};
function finish(s: Run, spy: boolean, t: Text) {
  s.end = "done";
  s.winner = spy ? t("Vyhrává pátrač", "Detective wins") : t("Vyhrává tým", "Team wins");
  s.data = null;
  s.seed = 0;
}
export function proceed(run: Run, t: Text, pick = -1) {
  const s = structuredClone(run),
    d = s.data as Secret;
  if (!d || s.end) return run;
  if (d.phase === "guess") {
    if (!d.answers.includes(pick)) return run;
    finish(s, pick === d.secret, t);
  } else if (d.phase === "vote") {
    if (pick === d.turn || !d.pool.includes(pick)) return run;
    d.votes[pick]++;
    if (++d.turn === s.players) {
      d.turn = 0;
      const top = d.pool.filter((i) => d.votes[i] === Math.max(...d.votes));
      d.votes.fill(0);
      if (top.length === 1 && top[0] === d.spy) {
        d.phase = "guess";
        d.answers = shuffle(s, [
          d.secret,
          ...shuffle(
            s,
            [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => i !== d.secret),
          ).slice(0, 3),
        ]);
      } else if (top.length === 1 || d.again) finish(s, true, t);
      else {
        d.pool = top;
        d.again = true;
      }
    }
  } else if (++d.turn === s.players * (d.phase === "talk" ? 2 : 1)) {
    d.turn = 0;
    d.phase = d.phase === "role" ? "talk" : "vote";
  }
  return s;
}
function Board({ run, t, change, paused }: Options) {
  const d = run.data as Secret | null;
  const [vote, choose] = useState(-1),
    [held, hold] = useState(false),
    [seen, mark] = useState(false),
    [ready, open] = useState(false);
  useEffect(() => {
    if (paused) {
      hold(false);
      open(false);
      choose(-1);
      mark(false);
    }
  }, [paused]);
  useEffect(() => {
    if (!held || paused) return;
    const timer = setTimeout(() => mark(true), 350);
    return () => clearTimeout(timer);
  }, [held, paused]);
  if (!d || paused) return null;
  const [cs, en, a, b, icons] = collection[run.level - 1];
  function exhibit(i: number) {
    const Icon = icons[i];
    return (
      <>
        <Icon size={34} />
        {t(a, b).split(" ")[i]}
      </>
    );
  }
  function next(i?: number) {
    hold(false);
    mark(false);
    open(false);
    choose(-1);
    change(proceed(run, t, i));
  }
  const player = (d.turn % run.players) + 1;
  return (
    <>
      <h2>
        {t(cs, en)} · {t("Hráč", "Player")} {d.phase === "guess" ? d.spy + 1 : player}
      </h2>
      {d.phase === "role" ? (
        <>
          <button
            className="secretCard"
            data-reveal={held}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              hold(true);
            }}
            onPointerMove={(e) => {
              if (!e.isPrimary) return;
              const b = e.currentTarget.getBoundingClientRect();
              if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
                hold(false);
            }}
            onLostPointerCapture={() => hold(false)}
            onPointerUp={() => hold(false)}
            onPointerCancel={() => hold(false)}
            onBlur={() => hold(false)}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") {
                hold(true);
              }
            }}
            onKeyUp={() => hold(false)}
          >
            {held ? (
              d.spy === d.turn ? (
                t("Jsi pátrač", "You are the detective")
              ) : (
                exhibit(d.secret)
              )
            ) : (
              <span>
                {seen
                  ? t("Podrž znovu, nebo předej telefon", "Hold again or pass the phone")
                  : t("Podrž kartu a přečti si ji", "Hold to reveal")}
              </span>
            )}
          </button>
          <button disabled={!seen || held} onClick={() => next()}>
            {t("Předat", "Pass")}
          </button>
        </>
      ) : d.phase === "talk" ? (
        <>
          <h3>
            {run.mode === 2
              ? t("Předveď beze slov", "Mime your clue")
              : run.mode === 0
                ? t("Řekni jedno slovo", "Say one word")
                : t("Řekni jednu větu", "Say one sentence")}{" "}
            · {1 + Math.floor(d.turn / run.players)} / 2
          </h3>
          <small>{t("Napověz ostatním, ale neprozraď název.", "Give a clue without saying the name.")}</small>
          <button onClick={() => next()}>{t("Další", "Next")}</button>
        </>
      ) : d.phase === "vote" ? (
        <>
          <h3>{d.again ? t("Rozstřel", "Runoff") : t("Tajné hlasování", "Secret ballot")}</h3>
          <small>
            {ready
              ? t("Kdo podle tebe neznal exponát?", "Who didn't know the exhibit?")
              : t("Vezmi si telefon a hlasuj potají.", "Take the phone and vote in private.")}
          </small>
          {ready ? (
            <div className="choices">
              {d.pool
                .filter((i) => i !== d.turn)
                .map((i) => (
                  <button key={i} aria-pressed={vote === i} onClick={() => choose(i)}>
                    {t("Hráč", "Player")} {i + 1}
                  </button>
                ))}
              <button disabled={vote < 0} onClick={() => next(vote)}>
                {t("Potvrdit hlas", "Confirm vote")}
              </button>
            </div>
          ) : (
            <button onClick={() => open(true)}>{t("Hlasovat", "Vote")}</button>
          )}
        </>
      ) : (
        <>
          <p>{t("Pátrač byl odhalen. Uhodne exponát?", "Detective found! Can they guess?")}</p>
          <div className="choices">
            {d.answers.map((i) => (
              <button key={i} onClick={() => next(i)}>
                {exhibit(i)}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
export const museum: Game = {
  id: "G54",
  min: 3,
  max: 8,
  levels: 6,
  cats: [4, 6],
  title: ["Záhada v muzeu", "Museum Mystery"],
  goal: [
    "Pátrač nezná tajný exponát. Po dvou kolech nápověd hlasujte, kdo to je.",
    "Find the detective after two rounds of clues. Leaving discards the round.",
  ],
  hint: [
    "Podrž kartu a potají si ji přečti. Předej telefon dál. Odhalený pátrač vyhraje, když uhodne exponát.",
    "Hold your card in private. The detective knows the category and can guess if caught.",
  ],
  variants: [
    ["Jedno slovo", "One word"],
    ["Věta", "Sentence"],
    ["Pantomima", "Mime"],
  ],
  easy: ["Každý smí napovědět jen jedním slovem.", "Say one word."],
  hard: ["Nápovědu předveď beze slov.", "Act out your clue."],
  init: (s) => ({
    phase: "role",
    turn: 0,
    again: false,
    spy: random(s, s.players),
    secret: random(s, 8),
    answers: [],
    pool: Array.from({ length: s.players }, (_, i) => i),
    votes: Array(s.players).fill(0),
  }),
  valid: (x, s) =>
    !!x && typeof x === "object" && "pool" in x && Array.isArray(x.pool) && x.pool.length <= s.players,
  Board,
};
