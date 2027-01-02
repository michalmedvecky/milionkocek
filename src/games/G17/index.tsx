import { Stamp } from "../../shared/ink";
import { useEffect } from "react";
import { z } from "zod";
import { tone } from "../../core/audio";
import type { Game, Run, Options } from "../../core/rules";
import { useLive } from "../../shared/live";
import { tunes } from "../G15";
const beats = [
  "00100010",
  "01001000",
  "01010010",
  "00101010",
  "10010010",
  "10100100",
  "10010100",
  "10101000",
  "10001010",
  "01010001",
  "01000101",
  "10100101",
];
const schema = z.strictObject({
  frame: z.int().nonnegative(),
  air: z.int().nonnegative(),
  buffer: z.int().nonnegative(),
  attempts: z.int().nonnegative(),
});
export type Jump = z.infer<typeof schema>;
export const course = (level: number) =>
  Array.from({ length: 4 }, (_, i) => `00${beats[(level - 1 + i) % 12]}00`).join("");
export function jump(d: Jump) {
  if (!d.air) d.air = 32;
  else if (d.air <= 7) d.buffer = 8;
}
export function step(s: Run, d: Jump, sound = false) {
  const rate = [41, 36, 33][s.mode],
    bar = Math.floor(d.frame / rate),
    off = d.frame % rate;
  const pattern = course(s.level);
  if (sound && !off) tone(tunes[(s.level - 1) % 6][bar % 16]);
  if (d.air) d.air--;
  if (d.buffer) {
    d.buffer--;
    if (!d.air) {
      d.air = 32;
      d.buffer = 0;
    }
  }
  if (pattern[bar] === "1" && Math.abs(off - rate * 0.5) <= 5 && (d.air < 4 || d.air > 28)) {
    d.frame = s.mode === 2 ? 0 : Math.floor(bar / 12) * 12 * rate;
    d.air = 0;
    d.attempts++;
    d.buffer = 0;
    return;
  }
  d.frame++;
  s.score = Math.max(s.score, Math.floor((d.frame / (pattern.length * rate)) * 100));
  if (s.score === 100) s.end = "win";
}
function Board(o: Options) {
  const rate = [41, 36, 33][o.run.mode],
    pattern = course(o.run.level);
  const first = Math.floor((pattern.indexOf("1") + 0.5) * rate) - 17;
  const { d, s, act } = useLive<Jump>(o, (s, d) => {
    if (!s.event && s.mode !== 2 && !d.attempts && !d.air && d.frame === first) return;
    step(s, d, o.song);
  });
  const upcoming = pattern.indexOf("1", Math.floor(d.frame / rate));
  const until = (upcoming + 0.5) * rate - d.frame;
  const prompt = !d.air && s.mode !== 2 && until >= 9 && until <= 23;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) act(jump);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <>
      <p>
        {Math.floor((d.frame / (pattern.length * rate)) * 100)} % · {o.t("Nejvíc", "Best")} {s.score} % ·{" "}
        {o.t("Pokus", "Try")} {d.attempts + 1}
      </p>
      <button
        className="beat"
        aria-label={o.t("Skok", "Jump")}
        onPointerDown={(e) => {
          if (e.isPrimary) act(jump);
        }}
        onClick={(e) => {
          if (!e.detail) act(jump);
        }}
      >
        <svg viewBox="0 0 360 360" aria-hidden="true">
          {Array.from(pattern, (v, i) => {
            const x = 70 + (i + 0.5 - d.frame / rate) * 105;
            const ready =
              !d.air && ((x - 70) * rate) / 105 >= 9 && ((x - 70) * rate) / 105 <= 23 && s.mode !== 2;
            if (x < -55 || x > 415) return null;
            return (
              <g key={i} transform={`translate(${x} 254)`}>
                {s.mode !== 2 && i > 0 && i % 12 === 0 && (
                  <path
                    transform="translate(-52 0)"
                    d="M0 0V-100L27 -91L0 -82"
                    fill="#efb73b"
                    stroke="#1b3148"
                    strokeWidth="3"
                  />
                )}
                {v === "1" && ready && (
                  <path d="M-10 -52L0 -41L11 -52" stroke="#fff1cd" strokeWidth={5} fill="none" />
                )}
                {v === "1" ? (
                  i % 2 ? (
                    <path d="M-17 0 0 -30 17 0Z" fill="#d94329" stroke="#fff" strokeWidth={2} />
                  ) : (
                    <rect x="-17" y="0" width="34" height="106" fill="#170f33" />
                  )
                ) : null}
                <rect x="-51" y="0" width="32" height="6" fill="#fff1cd" />
                <rect x="19" width="32" height="6" fill="#fff1cd" />
              </g>
            );
          })}
          <g
            transform={`translate(70 ${230 - 90 * Math.sin((Math.PI * d.air) / 32)}) rotate(${d.air ? 16 - d.air : 0})`}
          >
            <Stamp name="mourek" size={54} />
          </g>
        </svg>
      </button>
      <small>
        {prompt
          ? o.t("Teď klepni a skoč!", "Tap now to jump!")
          : s.mode === 2
            ? o.t("Klepni před překážkou.", "Tap before the obstacle.")
            : o.t("Až se objeví šipka, klepni.", "Tap when the arrow appears.")}
      </small>
    </>
  );
}
export const beat: Game = {
  id: "G17",
  title: ["Skok v rytmu", "Beat Jump"],
  cats: [3],
  levels: 12,
  action: true,
  goal: ["Doskákej zahradou až na konec skladby.", "Jump across the garden to the end of the song."],
  hint: [
    "Klepni těsně před hrotem nebo dírou. Další skok můžeš udělat, až dopadneš na zem.",
    "Tap before a spike or gap. Jump from the ground.",
  ],
  easy: ["Hudba má pomalejší tempo.", "Slower tempo."],
  hard: ["Po chybě začneš skladbu od začátku.", "A miss restarts the entire song."],
  init: () => ({ frame: 0, air: 0, buffer: 0, attempts: 0 }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
