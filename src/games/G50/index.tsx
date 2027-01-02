import { Ink } from "../../shared/ink";
import { useEffect, useState } from "react";
import {
  Apple,
  Bike,
  Book,
  Car,
  Cherry,
  Cloud,
  Crown,
  Flower,
  Guitar,
  Heart,
  House,
  KeyRound,
  Leaf,
  Moon,
  Plane,
  Star,
  Sun,
  Train,
  TreePine,
  Umbrella,
  Watch,
  Camera,
  Snowflake,
  GlassWater,
  Clock,
  Cake,
  Shirt,
  Gift,
  Pencil,
  Music,
  Bird,
  Cat,
  Snail,
  Panda,
  Turtle,
  Shrimp,
  Squirrel,
  Dog,
  Fish,
  Rat,
  Worm,
  Rabbit,
  Bug,
  Duck,
  PiggyBank,
} from "lucide-react";
import { z } from "zod";
import { shuffle, random, type Text, type Game, type Run, type Options } from "../../core/rules";
import { Grid } from "../../shared/grid";
const objects = [
  Apple,
  Bike,
  Book,
  Car,
  Cherry,
  Cloud,
  Crown,
  Flower,
  Guitar,
  Heart,
  House,
  KeyRound,
  Leaf,
  Moon,
  Plane,
  Star,
  Sun,
  Train,
  TreePine,
  Umbrella,
  Watch,
  Camera,
  Snowflake,
  GlassWater,
  Clock,
  Cake,
  Shirt,
  Gift,
  Pencil,
  Music,
];
const words =
  "apple,bicycle,book,car,cherries,cloud,crown,flower,guitar,heart,house,key,leaf,moon,plane,star,sun,train,pine tree,umbrella,watch,camera,snowflake,water,clock,cake,shirt,gift,pencil,music".split(
    ",",
  );
const animals = [
  Bird,
  Cat,
  Snail,
  Panda,
  Turtle,
  Shrimp,
  Squirrel,
  Dog,
  Fish,
  Rat,
  Worm,
  Rabbit,
  Bug,
  Duck,
  PiggyBank,
];
const zoo = [
  "pták,kočka,hlemýžď,panda,želva,kreveta,veverka,pes,ryba,krysa,žížala,králík,brouk,kachna,prase",
  "bird,cat,snail,panda,turtle,shrimp,squirrel,dog,fish,rat,worm,rabbit,beetle,duck,pig",
];
const places = [
  "Francie,Itálie,Německo,Belgie,Irsko,Rakousko,Nizozemsko,Polsko,Japonsko,Ukrajina,Maďarsko,Estonsko,Rumunsko,Bulharsko,Finsko,Česko,Slovensko,Španělsko,Portugalsko,Norsko,Švédsko,Dánsko,Chorvatsko,Řecko,Kanada,Austrálie,Indie,Egypt,Brazílie,Argentina",
  "France,Italy,Germany,Belgium,Ireland,Austria,Netherlands,Poland,Japan,Ukraine,Hungary,Estonia,Romania,Bulgaria,Finland,Czechia,Slovakia,Spain,Portugal,Norway,Sweden,Denmark,Croatia,Greece,Canada,Australia,India,Egypt,Brazil,Argentina",
];
const capitals = [
  "Paříž,Řím,Berlín,Brusel,Dublin,Vídeň,Amsterdam,Varšava,Tokio,Kyjev,Budapešť,Tallinn,Bukurešť,Sofie,Helsinky,Praha,Bratislava,Madrid,Lisabon,Oslo,Stockholm,Kodaň,Záhřeb,Atény,Ottawa,Canberra,Nové Dillí,Káhira,Brasília,Buenos Aires",
  "Paris,Rome,Berlin,Brussels,Dublin,Vienna,Amsterdam,Warsaw,Tokyo,Kyiv,Budapest,Tallinn,Bucharest,Sofia,Helsinki,Prague,Bratislava,Madrid,Lisbon,Oslo,Stockholm,Copenhagen,Zagreb,Athens,Ottawa,Canberra,New Delhi,Cairo,Brasília,Buenos Aires",
];
const bands = [
  "bwr",
  "gwr",
  "krj",
  "kjr",
  "gwo",
  "rwr",
  "rwb",
  "wr",
  "w",
  "bj",
  "rwg",
  "bkw",
  "bjr",
  "wgr",
  "w",
];
const ratio = [1.5, 1.5, 5 / 3, 15 / 13, 2, 1.5, 1.5, 8 / 5, 1.5, 1.5, 2, 11 / 7, 1.5, 5 / 3, 18 / 11];
function Flag({ i }: { i: number }) {
  const w = ratio[i] * 100,
    v = i === 0 || i === 1 || i === 3 || i === 4 || i === 12;
  return (
    <svg viewBox={`0 0 ${w} 100`} className="flag" aria-hidden="true">
      {Array.from(bands[i], (c, j) => {
        const len = (v ? w : 100) / bands[i].length;
        return (
          <rect
            key={j}
            x={v ? j * len : 0}
            y={v ? 0 : j * len}
            width={v ? len : w}
            height={v ? 100 : len}
            fill={
              (
                {
                  b: i === 11 ? "#4891d9" : "#123f91",
                  g: "#00945c",
                  r: "#df263c",
                  o: "#ff873d",
                  w: "white",
                  k: "#161616",
                  j: "#ffcd33",
                } as Record<string, string>
              )[c]
            }
          />
        );
      })}
      {i === 8 && <circle cx={w / 2} cy="50" r="30" fill="#bc002d" />}
      {i === 14 && <path d="M0 50H164M59 0V100" stroke="#002f6c" strokeWidth="27.27" />}
    </svg>
  );
}
const schema = z.strictObject({
  list: z.array(z.int().min(0).max(29)).min(10).max(12),
  index: z.int().min(0).max(12),
  points: z.array(z.int().nonnegative()).max(4),
  miss: z.boolean(),
  correct: z.boolean(),
});
type Quiz = z.infer<typeof schema>;
export const sets = [
  ["Počítání", "Math"],
  ["Angličtina", "English"],
  ["Zeměpis", "Geography"],
  ["Vlajky", "Flags"],
  ["Zvířata", "Animals"],
  ["Robot", "Robot"],
];
export function robot(index: number, m: number) {
  const n = 5 + m;
  const wall = m === 2 ? 1 + (index % 2) : 1 + (index % (n - 2));
  const gap = m === 2 ? 4 + (Math.floor(index / 2) % 3) : (wall * 2 + Math.floor(index / (n - 2))) % n;
  const column = (x: number, open: number) =>
    Array.from({ length: n }, (_, i) => i * n + x).filter((k) => Math.floor(k / n) !== open);
  const blocked = column(wall, gap);
  if (m === 2) blocked.push(...column(5, Math.floor(index / 6) + (index % 2)));
  return { n, blocked, gap };
}
export function arithmetic(k: number, mode: number, t: Text) {
  const a = 2 + (k % 10),
    b = 3 + Math.floor(k / 10),
    c = (k % 7) + 2;
  if (mode === 0) return { prompt: `${a} + ${b}`, answer: a + b };
  if (mode === 1)
    return k % 2
      ? { prompt: `${a} × ${b}`, answer: a * b }
      : { prompt: `${a * b + c} − ${c}`, answer: a * b };
  switch (k % 5) {
    case 0:
      return { prompt: `${b}x + ${c} = ${a * b + c}, x = ?`, answer: a };
    case 1:
      return { prompt: `${b * 5} % ${t("z", "of")} ${a * 20}`, answer: a * b };
    case 2:
      return { prompt: `(${a} + ${c})² − ${a * a}`, answer: (a + c) ** 2 - a * a };
    case 3:
      return { prompt: `${a * b} ÷ ${b} + ${c} × 4`, answer: a + c * 4 };
    default:
      return { prompt: `${a}² − ${b} × ${c}`, answer: a * a - b * c };
  }
}
export function question(s: Run, k: number, t: Text) {
  const lang = +t("0", "1"),
    x = k % 15,
    reverse = k >= 15;
  const Icon = s.level === 2 ? objects[k] : animals[x];
  const country = places[lang].split(","),
    names = zoo[lang].split(",");
  const n = s.level === 4 || s.level === 5 ? 15 : 30,
    index = n === 15 ? x : k;
  const math = arithmetic(k, s.mode, t);
  const options = shuffle({ seed: s.seed + k }, [index, (index + 1) % n, (index + 7) % n, (index + 11) % n]);
  const label = (i: number) => {
    if (s.level === 1) {
      const offset = (i - index + n) % n;
      const sign = k % 2 ? -1 : 1;
      const delta =
        offset === 0
          ? 0
          : offset === 1
            ? sign
            : offset === 7
              ? (2 + (k % 4)) * sign
              : k % 3 === 0
                ? 7 * sign
                : -sign;
      return String(math.answer + delta);
    }
    if (s.level === 2) return words[i];
    if (s.level === 4 && reverse) return <Flag i={i} />;
    if (s.level === 5 && reverse) {
      const Animal = animals[i];
      return <Animal size={38} />;
    }
    return s.level === 5 ? names[i] : country[i];
  };
  const prompt =
    s.level === 1 ? (
      math.prompt + (math.prompt.endsWith("?") ? "" : " = ?")
    ) : s.level === 3 ? (
      `${t("Kde leží ", "Where is ") + capitals[lang].split(",")[k]}?`
    ) : s.level === 4 ? (
      reverse ? (
        country[x]
      ) : (
        <Flag i={x} />
      )
    ) : s.level === 5 && reverse ? (
      names[x]
    ) : (
      <Icon size={82} />
    );
  return { options, index, label, prompt };
}
function Board({ run, t, change, paused }: Options) {
  const d = run.data as Quiz,
    k = d.list[d.index] ?? 0,
    q = question(run, k, t);
  const [wrong, mark] = useState<number[]>([]);
  const [path, set] = useState<number[]>([0]),
    [failed, warn] = useState(false);
  const { n, blocked } = robot(k, run.mode),
    i = d.index % run.players;
  const [position, walk] = useState<number>();
  const walking = position !== undefined;
  useEffect(() => {
    if (paused || position === undefined) return;
    const timer = setTimeout(() => {
      if (position + 1 < path.length) walk(position + 1);
      else walk(undefined);
    }, 110);
    return () => clearTimeout(timer);
  }, [position, paused, path]);
  function answer(ok: boolean) {
    if (d.correct) return;
    const next = structuredClone(run),
      v = next.data as Quiz;
    v.correct = ok;
    if (ok && !v.miss) {
      v.points[i]++;
      next.score++;
    }
    if (!ok) v.miss = true;
    change(next, ok ? 7 : -8);
  }
  function advance() {
    const next = structuredClone(run),
      v = next.data as Quiz;
    v.index++;
    v.correct = false;
    v.miss = false;
    next.steps++;
    if (v.index === d.list.length) {
      next.end = "done";
      next.winner = v.points.join(" – ");
    }
    set([0]);
    mark([]);
    warn(false);
    change(next);
  }
  return (
    <>
      <p>
        {t(sets[run.level - 1][0], sets[run.level - 1][1])} · {d.index + 1}/{d.list.length} ·{" "}
        {t("Hráč ", "Player ")}
        {i + 1}
      </p>
      {run.level === 6 ? (
        <>
          <Grid
            n={n}
            style="robot"
            label={(i) => String(i + 1)}
            press={(i) => {
              if (walking || d.correct) return;
              const prev = path[path.length - 1];
              if (path.at(-2) === i) {
                warn(false);
                set(path.slice(0, -1));
                return;
              }
              if (
                blocked.includes(i) ||
                Math.abs((i % n) - (prev % n)) + Math.abs(Math.floor(i / n) - Math.floor(prev / n)) !== 1 ||
                path.length > 60
              ) {
                warn(true);
                return;
              }
              warn(false);
              set([...path, i]);
            }}
            render={(i) =>
              path[position ?? path.length - 1] === i ? (
                <Ink name="robot" />
              ) : blocked.includes(i) ? (
                "■"
              ) : i === n * n - 1 ? (
                "★"
              ) : path.includes(i) ? (
                "·"
              ) : (
                ""
              )
            }
          />
          {failed && <p>{t("Vyber sousední volné pole.", "Choose an adjacent free square.")}</p>}
          {walking && (
            <p>
              {t("Krok", "Step")} {position} / {path.length - 1}
            </p>
          )}
          {!walking && !d.correct && (
            <div className="choices">
              <button
                onClick={() => {
                  warn(false);
                  set([0]);
                }}
              >
                {t("Znovu", "Reset")}
              </button>
              <button
                disabled={path.length < 2}
                onClick={() => {
                  set(path.slice(0, -1));
                  warn(false);
                }}
                aria-label={t("Vrátit krok", "Undo step")}
              >
                ↶
              </button>
              <button
                disabled={path.length < 2}
                onClick={() => {
                  walk(0);
                  answer(path.at(-1) === n * n - 1);
                }}
              >
                {t("Spustit", "Run")}
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="quizPrompt">{q.prompt}</div>
          <div className="answers" key={run.steps}>
            {q.options.map((j) => (
              <button
                key={j}
                data-correct={d.correct && j === q.index}
                disabled={d.correct || wrong.includes(j)}
                onClick={() => {
                  if (j !== q.index) mark([...wrong, j]);
                  answer(j === q.index);
                }}
              >
                {q.label(j)}
              </button>
            ))}
          </div>
        </>
      )}
      {!walking && d.miss && !d.correct && (
        <p>
          {run.level === 6 ? (
            t("Dojdi ke hvězdě.", "Reach the star.")
          ) : run.mode !== 0 && wrong.length < 2 ? (
            run.level === 1 && wrong.length ? (
              Number(q.label(wrong[0])) > Number(q.label(q.index)) ? (
                t("Výsledek je menší. Zkus to znovu.", "Try a smaller number.")
              ) : (
                t("Výsledek je větší. Zkus to znovu.", "Try a larger number.")
              )
            ) : (
              t("Zkus jinou možnost.", "Try a different answer.")
            )
          ) : (
            <>
              {t("Hledej ", "Look for ")}
              {q.label(q.index)}
            </>
          )}
        </p>
      )}
      {!walking && d.correct && (
        <button className="primary" onClick={advance}>
          {d.miss ? t("Opraveno · Dál", "Corrected · Next") : t("Správně! Dál", "Correct! Next")}
        </button>
      )}
    </>
  );
}
export const quiz: Game = {
  Board,
  id: "G50",
  title: ["Výpravy za poznáním", "Learning Trips"],
  cats: [4, 6],
  max: 4,
  levels: 6,
  goal: [
    "Kolik úkolů zvládneš na první pokus? Za každý získáš bod.",
    "Choose a set and earn one point for each correct first answer.",
  ],
  hint: [
    "Klepni na správnou odpověď. Když se spleteš, můžeš to zkusit znovu.",
    "Tap an answer. For the robot, plan adjacent steps to the star.",
  ],
  easy: ["V počítání tě čekají menší čísla a robot má kratší cestu.", "Smaller numbers and shorter paths."],
  hard: [
    "V počítání tě čekají i procenta a mocniny. Robot má delší cestu.",
    "Equations, percentages, powers and longer paths.",
  ],
  init: (s) => {
    const list = shuffle(
      s,
      Array.from({ length: s.level === 6 ? 12 : 30 }, (_, i) => i),
    );
    random(s, 8);
    return {
      list: list.slice(0, Math.ceil(10 / s.players) * s.players),
      index: 0,
      points: Array(s.players).fill(0),
      correct: false,
      miss: false,
    };
  },
  valid: (d, s) => {
    const a = schema.safeParse(d);
    return a.success && a.data.points.length === s.players && a.data.index < a.data.list.length;
  },
};
