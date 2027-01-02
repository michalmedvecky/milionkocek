import { Stamp } from "../../shared/ink";
import { useEffect } from "react";
import { z } from "zod";
import { playerNumber, random, type Options, type Game, type Run } from "../../core/rules";
import { useLive } from "../../shared/live";
const nums = z.array(z.int().min(-2).max(10000000)).max(5);
const schema = z.strictObject({
  round: z.int().min(1).max(5),
  delay: z.number(),
  ms: z.number(),
  times: nums,
  points: nums,
  history: nums,
  rest: z.int().nonnegative(),
  message: z.string().max(80),
});
export type Reaction = z.infer<typeof schema>;
export function tap(d: Reaction, i: number) {
  if (d.rest || d.times[i] !== -1) return;
  d.times[i] = d.ms >= d.delay ? Math.round(d.ms - d.delay) : -2;
}
export function step(s: Run, d: Reaction) {
  if (d.rest) {
    if (--d.rest) return;
    if (d.round === (s.event?.quick ? 3 : 5)) {
      if (s.players === 1) {
        const sorted = [...d.history].sort((a, b) => a - b),
          mid = Math.floor(sorted.length / 2);
        const median = sorted.length
          ? Math.round((sorted[mid] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2)
          : 0;
        s.winner = sorted.length ? `${median} ms` : "—";
        s.score = sorted.length ? Math.max(1, 10000 - median) : 0;
        s.end = sorted.length ? "done" : "loss";
      } else {
        s.winner = d.points.join(" – ");
        s.score = Math.max(...d.points);
        s.end = d.points.filter((v) => v === s.score).length > 1 ? "draw" : "done";
      }
      return;
    }
    d.ms = 0;
    d.delay = 1500 + random(s, 2501);
    d.times.fill(-1);
    d.round++;
    d.message = "";
    return;
  }
  d.ms += 1000 / 60;
  const best = Math.min(...d.times.filter((v) => v >= 0));
  if (!d.times.includes(-1) || d.ms - d.delay > best + 20) {
    d.times.forEach((v, i) => {
      if (v >= 0 && v <= best + 20) d.points[i]++;
    });
    if (Number.isFinite(best)) d.history.push(best);
    d.message = Number.isFinite(best) ? `${best} ms` : "—";
    s.steps++;
    d.rest = 80;
  }
}
const keys = ["KeyA", "KeyF", "KeyJ", "KeyL"];
function Board(o: Options) {
  const { d, act } = useLive<Reaction>(o, step);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      const i = e.code === "Space" ? 0 : keys.indexOf(e.code);
      if (i >= 0 && i < o.run.players && !e.repeat) {
        e.preventDefault();
        act((d) => tap(d, i));
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  });
  const open = d.ms >= d.delay && !d.rest,
    bud = o.run.mode === 2 && d.ms > d.delay - 650 && d.ms < d.delay - 350;
  return (
    <>
      <p>
        {o.t("Kolo", "Round")} {d.round}/{o.run.event?.quick ? 3 : 5} · {d.points.join(" – ")}
      </p>
      <div className="reaction" style={{ gridTemplateColumns: o.run.players > 2 ? "1fr 1fr" : "1fr" }}>
        {d.times.map((v, i) => (
          <button
            key={i}
            style={{
              boxShadow: v === -1 ? undefined : `inset 0 0 0 6px ${v === -2 ? "#a82d22" : "#17544c"}`,
              outline: open && v === -1 ? "4px solid #18594d" : undefined,
              outlineOffset: -5,
              backgroundColor: ["#99c9c1", "#ea9a89", "#c1cf82", "#f6ca72"][i],
            }}
            onPointerDown={() => act((d) => tap(d, i))}
            onClick={(e) => {
              if (!e.detail) act((d) => tap(d, i));
            }}
          >
            <span>
              {o.run.event
                ? (o.run.event.team ? o.t("Tým ", "Team ") : o.t("Hráč ", "Player ")) + playerNumber(o.run, i)
                : ["●", "▲", "■", "◆"][i]}{" "}
              {o.run.players === 1 && v === -1 ? o.t("Tvoje plocha", "Your zone") : keys[i].slice(-1)} ·{" "}
              {v === -2 ? o.t("Brzy", "Early") : v >= 0 ? `${v} ms` : d.points[i]}
            </span>
          </button>
        ))}
        <div className="signal">
          {d.rest ? (
            d.message === "—" && o.run.players === 1 ? (
              o.t("Brzy", "Early")
            ) : (
              d.message
            )
          ) : (
            <svg viewBox="0 0 100 100" aria-label={open ? o.t("Teď", "Now") : o.t("Čekej", "Wait")}>
              <Stamp name={open ? "bloom" : "bud"} x={50} y={50} size={100} />
              {bud && <circle cx="50" cy="33" r="13" fill="#efb73b" />}
            </svg>
          )}
        </div>
      </div>
      <small>
        {open
          ? o.t("Teď klepni!", "Tap now!")
          : d.rest && d.times[0] === -2 && o.run.players === 1
            ? o.t("Moc brzy. Počkej na otevřený květ.", "Too early. Wait for the open flower.")
            : o.run.players === 1 && d.history.length
              ? `${o.t("Nejrychleji", "Fastest")} · ${Math.min(...d.history)} ms`
              : o.t("Klepni, až se poupě otevře.", "Tap when the flower opens.")}
      </small>
    </>
  );
}
export const signal: Game = {
  id: "G08",
  title: ["Bleskový signál", "Flash Flower"],
  cats: [3, 4],
  max: 4,
  action: true,
  goal: [
    "Jak rychle zareaguješ na rozkvetlou květinu? Máš pět pokusů.",
    "Wait for the flower to open and win the most of five rounds.",
  ],
  hint: [
    "Počkej, až se poupě otevře. Pak hned klepni na svou barvu. Když klepneš dřív, pokus propadá.",
    "Tap your zone or press A, F, J or L. Holding does not count.",
  ],
  easy: ["Sleduj okvětní lístky.", "Wait for all the petals."],
  hard: ["Poupě může žlutě bliknout. Počkej, až se otevře.", "Watch for a decoy bud."],
  init: (s) => ({
    round: 1,
    delay: 1500 + random(s, 2501),
    ms: 0,
    times: Array(s.players).fill(-1),
    points: Array(s.players).fill(0),
    history: [],
    rest: 0,
    message: "",
  }),
  valid: (d, s) => {
    const a = schema.safeParse(d);
    return a.success && a.data.times.length === s.players && a.data.points.length === s.players;
  },
  Board,
};
