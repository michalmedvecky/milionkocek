import { Stamp } from "../../shared/ink";
import { useEffect, useRef } from "react";
import { z } from "zod";
import type { Run, Game, Options } from "../../core/rules";
import { useLive } from "../../shared/live";
import { shades, symbols } from "../../shared/arena";
const racer = z.strictObject({
  x: z.number(),
  y: z.number(),
  angle: z.number(),
  gate: z.int(),
  idle: z.int(),
  time: z.int(),
});
const schema = z.strictObject({
  frame: z.int(),
  cars: z.array(racer).min(1).max(4),
  results: z.array(z.number()).max(4),
});
export type Race = z.infer<typeof schema>;
const size = 36;
export function track(l: number) {
  return Array.from({ length: size }, (_, i) => {
    const a = (2 * Math.PI * i) / size;
    const r = 1 + Math.cos(a * (2 + (l % 3)) + l) * (0.04 + 0.014 * l);
    return [160 + 112 * r * Math.cos(a), 120 + 80 * r * Math.sin(a)];
  });
}
type Wheel = { l: boolean; r: boolean };
export function step(s: Run, d: Race, road: number[][], input: Wheel[]) {
  d.frame++;
  d.cars.forEach((v, i) => {
    if (v.time) return;
    const [x, y] = road[(v.gate + 1) % size],
      a = Math.atan2(y - v.y, x - v.x);
    const off = Math.min(...road.map(([x, y]) => Math.hypot(x - v.x, y - v.y))) > 19;
    const wheel = input[i];
    if (i >= s.players)
      v.angle += Math.max(-0.09, Math.min(0.09, Math.atan2(Math.sin(a - v.angle), Math.cos(a - v.angle))));
    else v.angle += (+wheel.r - +wheel.l) * 0.072;
    const speed =
      (i >= s.players ? 0.93 : [0.86, 1.1, 1.31][s.mode]) * (off ? 0.5 : 1) * (wheel.l && wheel.r ? 0.15 : 1);
    v.x += Math.cos(v.angle) * speed;
    v.y += Math.sin(v.angle) * speed;
    if (Math.hypot(v.x - x, v.y - y) < 17) {
      v.gate++;
      v.idle = 0;
      if (v.gate === size * (s.event?.quick ? 1 : 3)) {
        v.time = d.frame;
        d.results[i] = 100000 - v.time;
      }
    } else if (++v.idle >= 150 || v.x < 0 || v.x > 320 || v.y < 0 || v.y > 240) {
      [v.x, v.y] = road[v.gate % size];
      v.angle = Math.atan2(y - v.y, x - v.x);
      v.idle = 0;
    }
  });
  s.score = d.cars[0].gate;
  if (d.cars.every((c) => c.time)) {
    s.end = "done";
    s.winner = d.cars.map((c) => `${(c.time / 60).toFixed(2)} s`).join(" / ");
  }
}
function Board(o: Options) {
  const input = useRef(Array.from({ length: 4 }, () => ({ l: false, r: false })));
  const laps = o.run.event?.quick ? 1 : 3;
  const road = track(o.run.level),
    { d } = useLive<Race>(o, (s, d) => step(s, d, road, input.current));
  useEffect(() => {
    if (o.paused) {
      input.current.forEach((w) => {
        w.l = w.r = false;
      });
      return;
    }
    const fn = (e: KeyboardEvent) => {
      const k = ["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "KeyF", "KeyG", "KeyJ", "KeyL"].indexOf(e.code);
      if (k >= 0) {
        e.preventDefault();
        input.current[Math.floor(k / 2)][k % 2 ? "r" : "l"] = e.type === "keydown";
      }
    };
    window.addEventListener("keydown", fn);
    window.addEventListener("keyup", fn);
    return () => {
      window.removeEventListener("keydown", fn);
      window.removeEventListener("keyup", fn);
    };
  }, [o.paused]);
  return (
    <>
      <p>
        {d.cars
          .map((c, i) => `${symbols[i]} ${Math.min(laps, 1 + Math.floor(c.gate / size))}/${laps}`)
          .join(" · ")}{" "}
        · {(d.frame / 60).toFixed(1)} s
      </p>
      <svg role="img" aria-label={o.t("Trať", "Track")} className="arena" viewBox="0 0 320 240">
        <polygon
          points={road.join(" ")}
          fill="none"
          stroke="#344442"
          strokeWidth="38"
          strokeLinejoin="round"
        />
        <polygon points={road.join(" ")} fill="none" stroke="white" strokeDasharray="6 6" strokeWidth="1.5" />
        <path d={`M${road[0][0] - 18} 120h36`} stroke="white" strokeWidth="6" />
        {d.cars.map((c, i) => (
          <g key={i}>
            <circle
              cx={road[(c.gate + 1) % size][0]}
              cy={road[(c.gate + 1) % size][1]}
              r="6"
              fill="none"
              stroke="#fdf19c"
            />
            <g transform={`translate(${c.x} ${c.y}) rotate(${(c.angle * 180) / Math.PI})`}>
              <Stamp name={`car${i}`} size={25} />
              {input.current[i]?.l && input.current[i]?.r && (
                <path d="M-11 -7V7" stroke="#fe6541" strokeWidth={4} />
              )}
            </g>
          </g>
        ))}
      </svg>
      <div className="turns">
        {d.cars.slice(0, o.run.players).map((_, i) => (
          <div key={i} style={{ color: shades[i] }}>
            {(["l", "r"] as const).map((key) => (
              <button
                key={key}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  e.currentTarget.dataset.held = "true";
                  input.current[i][key] = true;
                }}
                onLostPointerCapture={(e) => {
                  e.currentTarget.removeAttribute("data-held");
                  input.current[i][key] = false;
                }}
              >
                {symbols[i]} {key === "l" ? "←" : "→"}
              </button>
            ))}
          </div>
        ))}
      </div>
      <small>{o.t("Drž směr. Obě tlačítka současně brzdí.", "Hold to turn. Press both to brake.")}</small>
    </>
  );
}
export const race: Game = {
  id: "G25",
  title: ["Kapesní závody", "Pocket Racing"],
  max: 4,
  levels: 6,
  cats: [3, 4],
  action: true,
  goal: [
    "Projeď tři kola přes žluté brány v pořadí. V Pohodě jedeš časovku.",
    "Complete three laps through the yellow gates in order. Easy is a time trial.",
  ],
  hint: [
    "Drž levou nebo pravou šipku. Po uvíznutí se vrátíš k poslední bráně.",
    "Hold left or right. Stuck cars return to the last gate.",
  ],
  easy: ["Sólo bez soupeřů.", "Solo without rivals."],
  hard: ["Rychlejší autíčka.", "Faster cars."],
  init: (s) => {
    const [x, y] = track(s.level)[0],
      n = s.players === 1 && s.mode !== 0 ? 4 : s.players;
    return {
      frame: 0,
      cars: Array.from({ length: n }, (_, i) => ({
        x: x - 10 + i * 6,
        y,
        gate: 0,
        time: 0,
        idle: 0,
        angle: Math.PI / 2,
      })),
      results: Array(n).fill(0),
    };
  },
  valid: (d, s) => {
    const a = schema.safeParse(d);
    return (
      a.success && a.data.cars.length >= s.players && a.data.cars.every((v) => v.gate >= 0 && v.gate <= 108)
    );
  },
  Board,
};
