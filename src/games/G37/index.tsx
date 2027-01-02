import { Stamp } from "../../shared/ink";
import { useSwipe } from "../../shared/swipe";
import { useEffect, useRef } from "react";
import { z } from "zod";
import type { Run, Game, Options } from "../../core/rules";
import { useLive } from "../../shared/live";
const schema = z.strictObject({
  x: z.number(),
  y: z.int().min(0),
  frame: z.int(),
  jump: z.int(),
  dx: z.int(),
  dy: z.int(),
});
export type Pond = z.infer<typeof schema>;
export function hop(d: Pond, x: number, y: number) {
  if (d.jump || d.y + y < 0 || (x !== 0 && (d.x + x < 0 || d.x + x > 6))) return;
  d.dx = x;
  d.dy = y;
  d.jump = 10;
}
function row(s: Run, r: number, frame: number) {
  const kind = r <= 0 || r % 3 === 0 ? 0 : r % 3;
  const speed = (r % 2 ? 1 : -1) * Math.min(0.027, [0.009, 0.013, 0.017][s.mode] + Math.floor(r / 9) * 0.001);
  const offset = r * 0.79 + speed * frame;
  const xs = Array.from({ length: 4 }, (_, i) => ((((i * 2.7 + offset) % 10.8) + 10.8) % 10.8) - 2);
  return { kind, xs, speed };
}
export function safeForward(s: Run, d: Pond) {
  const { kind, xs } = row(s, d.y + 1, d.frame + 10);
  const dist = Math.min(...xs.map((x) => Math.abs(x - d.x)));
  return !kind || (kind === 1 ? dist >= 0.5 : dist <= 0.9);
}
export function crossing(s: Run, d: Pond) {
  if (!safeForward(s, d)) return false;
  if (d.y % 3 !== 0) return true;
  // The player needs time to make the second tap and land on the moving leaf.
  const next = { ...d, y: d.y + 1 };
  return [12, 18, 24].every((delay) => {
    const traffic = row(s, next.y, d.frame + delay);
    next.frame = d.frame + delay;
    return traffic.xs.every((x) => Math.abs(x - d.x) > 0.52) && safeForward(s, next);
  });
}
export function step(s: Run, d: Pond) {
  d.frame++;
  if (d.jump) {
    d.jump--;
    if (d.jump) return;
    d.x += d.dx;
    d.y += d.dy;
  }
  const { kind, xs, speed } = row(s, d.y, d.frame);
  const dist = Math.min(...xs.map((x) => Math.abs(x - d.x)));
  if (kind === 2) d.x += speed;
  if ((kind === 1 && dist < 0.5) || (kind === 2 && dist > 0.9) || d.x < -0.5 || d.x > 6.5) {
    s.end = "done";
    return;
  }
  s.score = Math.max(s.score, d.y);
}
function Board(o: Options) {
  const pending = useRef<number[] | undefined>(undefined);
  const { d, act, s } = useLive<Pond>(o, (s, d) => {
      step(s, d);
      if (!d.jump && !s.end && pending.current) {
        hop(d, pending.current[0], pending.current[1]);
        pending.current = undefined;
      }
    }),
    request = (x: number, y: number) =>
      act((d) => {
        if (d.jump && d.jump <= 7) pending.current = [x, y];
        else hop(d, x, y);
      }),
    swipe = useSwipe(
      (dir) => request([1, 0, -1, 0][dir], [0, -1, 0, 1][dir]),
      () => request(0, 1),
    );
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (!e.key.startsWith("Arrow")) return;
      e.preventDefault();
      act((d) =>
        hop(
          d,
          +(e.key === "ArrowRight") - +(e.key === "ArrowLeft"),
          +(e.key === "ArrowUp") - +(e.key === "ArrowDown"),
        ),
      );
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  });
  const safe = s.mode === 0 ? crossing(s, d) : safeForward(s, d);
  return (
    <>
      <p>
        {o.t("Nejdál", "Furthest")} · {s.score}
      </p>
      <svg role="img" aria-label={o.t("Rybník", "Pond")} className="stage" viewBox="0 0 280 400" {...swipe}>
        {Array.from({ length: 10 }, (_, i) => {
          const r = d.y + 7 - i,
            { kind, xs, speed } = row(o.run, r, d.frame);
          return (
            <g key={i} transform={`translate(0 ${40 * i})`}>
              <rect width="280" height="40" fill={["#c3ce85", "#e0b372", "#427e9d"][kind]} />
              {!kind && <Stamp name="twig" size={37} x={r % 2 ? 40 : 251} y={30} />}
              {!!kind &&
                xs.map((x, j) =>
                  kind === 1 ? (
                    <g key={j} transform={`translate(${x * 40 + 20} 20)`}>
                      <g transform={speed < 0 ? "scale(-1 1)" : undefined}>
                        <Stamp name="beetle" size={41} />
                      </g>
                    </g>
                  ) : (
                    <Stamp key={j} name="lily" size={79} x={x * 40 + 20} y={20} />
                  ),
                )}
              {!!kind && (
                <text x="3" y="24" fill="white">
                  {speed > 0 ? "→" : "←"}
                </text>
              )}
            </g>
          );
        })}
        {!d.jump && s.mode !== 2 && (
          <path
            transform={`translate(${20 + 40 * d.x} 260)`}
            d={safe ? "M-9 5L0 -5L9 5" : "M-7 -7L7 7M-7 7L7 -7"}
            fill="none"
            stroke={safe ? "#173f32" : "#972d20"}
            strokeWidth={4}
            strokeLinecap="round"
          />
        )}
        <g
          transform={`translate(${20 + 40 * (d.x + (d.jump ? d.dx * (1 - d.jump / 10) : 0))} ${300 - (d.jump ? d.dy * (10 - d.jump) * 4 : 0)})`}
        >
          <Stamp name="frog" size={d.jump ? 46 : 37} />
        </g>
      </svg>
      <small>
        {s.mode !== 2 && d.y < 3
          ? safe
            ? o.t("Šipka! Klepni a skoč dopředu.", "Arrow! Tap to hop forward.")
            : o.t("Křížek? Počkej na šipku.", "Cross? Wait for the arrow.")
          : o.t("Klepni pro skok vpřed. Do stran přejeď prstem.", "Tap to hop, swipe to turn.")}
      </small>
    </>
  );
}
export const pond: Game = {
  id: "G37",
  action: true,
  cats: [3],
  title: ["Cesta k rybníku", "Pond Crossing"],
  goal: [
    "Doskákej s žábou co nejdál. Vyhýbej se broukům a na vodě přistávej na listech.",
    "Travel as far as you can on grass, trails and floating leaves.",
  ],
  hint: [
    "Klepnutím skočíš dopředu. Chceš skočit stranou nebo zpátky? Přejeď prstem tím směrem.",
    "Tap to go forward. Swipe for other directions.",
  ],
  easy: [
    "Šipka ti ukáže, kdy je bezpečné vyrazit k listu.",
    "The arrow waits for an opening all the way to a leaf.",
  ],
  hard: ["Překážky se pohybují rychleji.", "Faster obstacles."],
  init: () => ({ x: 3, y: 0, frame: 0, jump: 0, dx: 0, dy: 0 }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
