import { useEffect, useRef } from "react";
import { z } from "zod";
import type { Game, Options, Run } from "../../core/rules";
import { tone } from "../../core/audio";
import { useLive } from "../../shared/live";
export const tunes = [
  [0, 4, 7, 9, 7, 4, 2, 4, 0, 2, 4, 7, 2, 4, 0, -5],
  [0, 3, 7, 10, 8, 7, 3, 5, 0, 7, 8, 12, 10, 7, 5, 3],
  [9, 7, 4, 0, 2, 4, 0, -3, 4, 7, 11, 12, 9, 7, 4, 7],
  [0, 5, 7, 9, 5, 2, 0, 2, 5, 9, 12, 9, 7, 4, 2, 0],
  [12, 7, 8, 5, 7, 3, 5, 0, 3, 0, -2, 0, 3, 5, 7, 10],
  [0, 2, 7, 4, 9, 7, 12, 11, 9, 4, 7, 2, 4, 2, 0, 7],
];
const note = z.strictObject({
  at: z.number(),
  lane: z.int().min(0).max(3),
  length: z.number(),
  hit: z.int().min(-1).max(100),
  held: z.boolean(),
});
const schema = z.strictObject({
  ms: z.number(),
  beat: z.number().min(400).max(600),
  offset: z.number().min(-250).max(250),
  notes: z.array(note).max(200),
  combo: z.int().nonnegative(),
});
export type Song = z.infer<typeof schema>;
export function chart(s: Run): Song {
  const beat = 580 - 32 * (s.level - 1),
    notes = [];
  for (let i = 0; i < 112; i++) {
    if (s.mode === 0 && i % 2) continue;
    const phrase = Math.floor(i / 16);
    const base = (tunes[s.level - 1][i % 16] + 12 + i) % 4;
    const lane = phrase === 2 || phrase === 5 ? 3 - base : (base + [0, 0, 0, 1, 1, 0, 0][phrase]) % 4;
    notes.push({ lane, at: 1800 + i * beat, length: i % 16 === 12 ? beat * 0.65 : 0, hit: 0, held: false });
    if (s.mode === 2 && i % 4 === 0)
      notes.push({ lane: (lane + 2) % 4, at: 1800 + i * beat, length: 0, hit: 0, held: false });
  }
  return { ms: 0, beat, notes, combo: 0, offset: 0 };
}
export function press(d: Song, s: Run, lane: number, down: boolean) {
  const n = d.notes.find((v) => v.lane === lane && (down ? !v.hit && !v.held : v.held));
  if (!n) return;
  const delta = d.ms + d.offset - n.at;
  if (!down) {
    n.held = false;
    if (delta < n.length - 150) {
      n.hit = -1;
      d.combo = 0;
      return;
    }
  } else {
    if (Math.abs(delta) > 150) {
      d.combo = 0;
      return;
    }
    n.hit = Math.abs(delta) <= 70 ? 100 : 50;
    if (n.length) {
      n.held = true;
      return;
    }
  }
  d.combo++;
  s.score += n.hit;
  s.steps++;
}
export function step(s: Run, d: Song, sound = false) {
  const index = Math.floor((d.ms - 1800) / d.beat);
  d.ms += 1000 / 60;
  const i = Math.floor((d.ms - 1800) / d.beat);
  if (sound && i >= 0 && i < 112 && i !== index) {
    tone(tunes[s.level - 1][i % 16], 0.09);
    if (i % 2 === 0) tone([-12, -8, -10, -5][Math.floor(i / 4) % 4], 0.045);
  }
  for (const v of d.notes) {
    if (!v.hit && d.ms + d.offset > v.at + 150) {
      v.hit = -1;
      d.combo = 0;
    }
    if (v.held && d.ms + d.offset >= v.at + v.length) press(d, s, v.lane, false);
  }
  if (d.ms > 1800 + 112 * d.beat) s.end = "done";
}
const keys = ["D", "F", "J", "K"];
function Board(o: Options) {
  const feedback = useRef<Record<number, { until: number; message: string }>>({});
  const { d, act, s } = useLive<Song>(o, (s, d) => step(s, d, o.song));
  const fingers = useRef(new Map<number, number>());
  const held = useRef(new Set<number>());
  function key(i: number, down: boolean) {
    if (i < 0 || held.current.has(i) === down) return;
    if (down) held.current.add(i);
    else held.current.delete(i);
    act((v, s) => {
      if (down) {
        const note = v.notes.find((n) => n.lane === i && !n.hit);
        const delta = note ? v.ms + v.offset - note.at : Infinity;
        const missed = v.notes.some((n) => n.lane === i && n.hit === -1 && v.ms + v.offset - n.at < 350);
        const message =
          (missed && delta < -150) || delta > 150
            ? o.t("Pozdě", "Late")
            : delta < -150
              ? o.t("Brzy", "Early")
              : Math.abs(delta) <= 70
                ? "+100"
                : "+50";
        feedback.current[i] = {
          until: v.ms + 420,
          message: note?.length && Math.abs(delta) <= 150 ? o.t("Drž", "Hold") : message,
        };
      }
      const hold = !down && v.notes.find((n) => n.lane === i && n.held);
      press(v, s, i, down);
      if (hold)
        feedback.current[i] = {
          until: v.ms + 420,
          message: hold.hit < 0 ? o.t("Drž déle", "Too short") : `+${hold.hit}`,
        };
      if (down && o.effects) tone(i * 3, 0.025);
    });
  }
  useEffect(() => {
    if (o.paused) {
      held.current.clear();
      fingers.current.clear();
      return;
    }
    const fn = (e: KeyboardEvent) => {
      if (!e.repeat) key(keys.indexOf(e.key.toUpperCase()), e.type === "keydown");
    };
    window.addEventListener("keydown", fn);
    window.addEventListener("keyup", fn);
    return () => {
      window.removeEventListener("keydown", fn);
      window.removeEventListener("keyup", fn);
    };
  });
  return (
    <>
      <p>
        {!s.score && d.ms < 5000
          ? o.t("Klepni na dráhu u čáry", "Tap a lane at the line")
          : `${s.score} · ${o.t("Série", "Combo")} ${d.combo}`}{" "}
        · {Math.ceil((1800 + 112 * d.beat - d.ms) / 1000)} s
      </p>
      <div className="musicGame">
        {keys.map((k, i) => (
          <button
            key={k}
            data-down={held.current.has(i)}
            aria-label={o.t("Dráha ", "Lane ") + (i + 1)}
            data-hit={
              s.mode !== 2 &&
              d.notes.some((n) => n.lane === i && !n.hit && Math.abs(n.at - d.ms - d.offset) <= 150)
            }
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              fingers.current.set(e.pointerId, i);
              key(i, true);
            }}
            onLostPointerCapture={(e) => {
              fingers.current.delete(e.pointerId);
              if (![...fingers.current.values()].includes(i)) key(i, false);
            }}
          >
            {d.notes
              .filter((n) => n.lane === i && (!n.hit || n.held) && n.at < d.ms + 2000)
              .map((n) => (
                <span
                  key={n.at}
                  style={{
                    bottom: `${14 + (n.at - d.ms - d.offset) * 0.05}%`,
                    height: `${8 + n.length * 0.05}%`,
                  }}
                >
                  <svg aria-hidden="true" viewBox="0 0 40 36">
                    <path
                      fill="currentColor"
                      d="M21 25V2Q38 6 35 18L25 11V26Q25 35 13 34C-2 33 5 17 21 22Z"
                    />
                  </svg>
                </span>
              ))}
            {feedback.current[i]?.until > d.ms && <em>{feedback.current[i].message}</em>}
            <b>{d.notes.some((n) => n.lane === i && n.held) ? o.t("Drž", "Hold") : k}</b>
          </button>
        ))}
        <i />
      </div>
      <label>
        {o.t("Časování", "Offset")}{" "}
        <input
          type="range"
          min="-250"
          max="250"
          step="10"
          value={d.offset}
          onChange={(e) =>
            act((v) => {
              v.offset = +e.target.value;
            })
          }
        />
        {d.offset} ms
      </label>
    </>
  );
}
export const rhythm: Game = {
  id: "G15",
  title: ["Hudební kapky", "Melody Drops"],
  action: true,
  cats: [3],
  levels: 6,
  goal: [
    "Zahraj celou skladbu. Čím přesněji se trefíš do rytmu, tím víc bodů získáš.",
    "Play the song. Hit within 70 ms of the line for full points.",
  ],
  hint: [
    "Až kapka dorazí k čáře, klepni do její dráhy. U dlouhé kapky drž prst na místě až do konce.",
    "Tap at the line. Hold long drops. Keys D F J K.",
  ],
  easy: ["Zahraješ jen polovinu not.", "Half as many notes."],
  hard: ["Některé tóny hraj dvěma prsty.", "Includes chords."],
  init: chart,
  valid: (d) => schema.safeParse(d).success,
  Board,
};
