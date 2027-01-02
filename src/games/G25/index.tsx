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
type Wheel = { l: boolean; r: boolean; brake?: boolean };
type Car = Race["cars"][number];
const finishScale = 1_000_000;
export const raceBest = (score: number) => (score <= 108 ? "—" : seconds(finishScale - score));
const seconds = (frames: number) => `${(frames / 60).toFixed(2)} s`;
const delta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
function gate(road: number[][], i: number) {
  const [x, y] = road[i % size],
    [u, v] = road[(i + size - 1) % size],
    [a, b] = road[(i + 1) % size];
  return { x, y, angle: Math.atan2(b - v, a - u) };
}
export function placeInRace(d: Race, car: Car) {
  return 1 + d.cars.filter((c) => (car.time ? c.time > 0 && c.time < car.time : c.gate > car.gate)).length;
}
export function step(s: Run, d: Race, road: number[][], input: Wheel[]) {
  d.frame++;
  d.cars.forEach((v, i) => {
    if (v.time) return;
    const { x, y, angle } = gate(road, v.gate + 1);
    const off = Math.min(...road.map(([x, y]) => Math.hypot(x - v.x, y - v.y))) > 19;
    const wheel = input[i];
    const bot = i >= s.players;
    const lane = bot ? (i - 2) * 6 : 0;
    const aim = Math.atan2(y + lane * Math.cos(angle) - v.y, x - lane * Math.sin(angle) - v.x);
    const steer = +wheel.r - +wheel.l;
    const braking = wheel.brake || (wheel.l && wheel.r);
    // Do not let repeated automatic recoveries complete a race unattended.
    if (!bot && v.idle >= 150) {
      if (!steer && !braking) return;
      v.idle = 0;
    }
    if (bot) v.angle += Math.max(-0.1, Math.min(0.1, delta(aim - v.angle)));
    else if (steer) v.angle += steer * (braking ? 0.035 : [0.043, 0.055, 0.063][s.mode]);
    else if (s.mode === 0 && !braking) v.angle += Math.max(-0.006, Math.min(0.006, delta(aim - v.angle)));
    const pace = bot
      ? (s.mode === 2 ? 1.39 : 1.04) - i * 0.085 + 0.06 * Math.sin((v.gate + i * 8) * 0.45)
      : [0.86, 1.1, 1.31][s.mode];
    const speed = pace * (off ? 0.5 : 1) * (braking ? 0.18 : 1);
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
      v.idle = bot ? 0 : 150;
    }
  });
  s.score = d.cars[0].gate;
  if (d.cars.slice(0, s.players).every((c) => c.time)) {
    s.end = "done";
    if (s.players === 1) {
      const car = d.cars[0];
      s.score = Math.max(109, finishScale - car.time);
      s.winner =
        (d.cars.length > 1 ? `${placeInRace(d, car)} / ${d.cars.length} · ` : "") + seconds(car.time);
    } else s.winner = d.cars.map((c, i) => `${symbols[i]} ${seconds(c.time)}`).join(" / ");
  }
}
type Key = keyof Wheel;
function Board(o: Options) {
  const input = useRef<Wheel[]>(Array.from({ length: 4 }, () => ({ l: false, r: false })));
  const held = useRef(new Map<string, { player: number; key: Key }>());
  const laps = o.run.event?.quick ? 1 : 3;
  const solo = o.run.players === 1;
  const road = track(o.run.level),
    { d } = useLive<Race>(o, (s, d) => step(s, d, road, input.current));
  const lead = d.cars[0];
  const target = gate(road, lead.gate + 1);
  const err = delta(Math.atan2(target.y - lead.y, target.x - lead.x) - lead.angle);
  const guide = solo && o.run.mode !== 2 && lead.gate < size;

  function press(id: string, player?: number, key?: Key) {
    const map = held.current;
    if (key !== undefined && player !== undefined) map.set(id, { player, key });
    else if (!map.delete(id)) return;
    for (const wheel of input.current) wheel.l = wheel.r = wheel.brake = false;
    for (const { player, key } of map.values()) input.current[player][key] = true;
  }
  useEffect(() => {
    const reset = () => {
      held.current.clear();
      for (const wheel of input.current) wheel.l = wheel.r = wheel.brake = false;
    };
    reset();
    if (o.paused) return;
    const fn = (e: KeyboardEvent) => {
      const k = ["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "KeyF", "KeyG", "KeyJ", "KeyL"].indexOf(e.code);
      if (k < 0 && !(solo && e.code === "Space")) return;
      if (k >= o.run.players * 2) return;
      e.preventDefault();
      if (e.type === "keyup") press(e.code);
      else if (!e.repeat) press(e.code, k < 0 ? 0 : Math.floor(k / 2), k < 0 ? "brake" : k % 2 ? "r" : "l");
    };
    window.addEventListener("keydown", fn);
    window.addEventListener("keyup", fn);
    window.addEventListener("orientationchange", reset);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", fn);
      window.removeEventListener("keyup", fn);
      window.removeEventListener("orientationchange", reset);
      window.removeEventListener("blur", reset);
    };
  }, [o.paused, o.run.players, solo]);
  return (
    <>
      <p>
        {solo ? (
          <>
            {d.cars.length > 1 && `${placeInRace(d, lead)} / ${d.cars.length} · `}
            {o.t("Kolo", "Lap")} {Math.min(laps, 1 + Math.floor(lead.gate / size))}/{laps}
          </>
        ) : (
          d.cars
            .map(
              (c, i) =>
                `${symbols[i]} ${c.time ? "✓" : `${Math.min(laps, 1 + Math.floor(c.gate / size))}/${laps}`}`,
            )
            .join(" · ")
        )}{" "}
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
        <path d={`M${road[0][0] - 18} 120h36`} stroke="#fff4cc" strokeWidth="7" />
        <path
          d={`M${road[0][0] - 18} 118h36m-32 4h32`}
          stroke="#1b2926"
          strokeDasharray="4 4"
          strokeWidth="4"
        />
        {road.map(
          ([x, y], i) =>
            i % 6 === 3 && (
              <path
                key={i}
                d="M-4 -5L2 0L-4 5"
                transform={`translate(${x} ${y}) rotate(${(gate(road, i).angle * 180) / Math.PI})`}
                stroke="#fff8d4"
                fill="none"
                strokeWidth="3"
              />
            ),
        )}
        {d.cars.slice(0, o.run.players).map((c, i) => {
          const g = gate(road, c.gate + 1);
          return (
            !c.time && (
              <g key={i} transform={`translate(${g.x} ${g.y}) rotate(${(g.angle * 180) / Math.PI})`}>
                <path
                  d="M0 -16V16"
                  stroke={solo ? "#ffdb67" : shades[i]}
                  strokeWidth="2"
                  strokeDasharray="3 3"
                />
                <path
                  d="M-5 -18H5L0 -11Z M-5 18H5L0 11Z"
                  fill={solo ? "#ffdb67" : shades[i]}
                  stroke="#fff3cd"
                  strokeWidth="1.5"
                />
              </g>
            )
          );
        })}
        {d.cars
          .map((c, i) => ({ c, i }))
          .reverse()
          .map(
            ({ c, i }) =>
              !c.time && (
                <g key={i} transform={`translate(${c.x} ${c.y})`}>
                  <g transform={`rotate(${(c.angle * 180) / Math.PI})`}>
                    {solo && !i && (
                      <path d="M11 -5L19 0L11 5Z" fill="#ffda59" stroke="#1b2926" strokeWidth="1.3" />
                    )}
                    <Stamp name={`car${i}`} size={solo && !i ? 29 : o.run.players > 2 ? 18 : 22} />
                    {(input.current[i]?.brake || (input.current[i]?.l && input.current[i]?.r)) && (
                      <path d="M-11 -7V7" stroke="#fe6541" strokeWidth={4} />
                    )}
                  </g>
                  {i < o.run.players && (
                    <g transform={o.run.players > 2 && i % 2 ? "translate(0 17)" : "translate(0 -17)"}>
                      <circle r="8" fill={shades[i]} stroke="#fff8de" strokeWidth="1.5" />
                      <text y="3.5" textAnchor="middle" fill="#fff8de" fontSize="10">
                        {symbols[i]}
                      </text>
                    </g>
                  )}
                </g>
              ),
          )}
      </svg>
      <div className="turns steering">
        {d.cars.slice(0, o.run.players).map((car, i) => (
          <div key={i} style={{ color: shades[i] }}>
            {(solo ? (["l", "brake", "r"] as const) : (["l", "r"] as const)).map((key) => (
              <button
                key={key}
                disabled={!!car.time}
                data-guide={guide && (err < -0.16 ? key === "l" : err > 0.16 && key === "r")}
                data-held={!!input.current[i][key]}
                data-control={key}
                onPointerDown={(e) => {
                  if (o.paused) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  press(String(e.pointerId), i, key);
                }}
                onPointerMove={(e) => {
                  const id = String(e.pointerId);
                  if (!held.current.has(id)) return;
                  const buttons = e.currentTarget.parentElement?.querySelectorAll("button");
                  for (const node of buttons ?? []) {
                    const r = node.getBoundingClientRect();
                    if (e.clientX >= r.left && e.clientX <= r.right)
                      press(id, i, node.dataset.control as Key);
                  }
                }}
                onPointerUp={(e) => press(String(e.pointerId))}
                onPointerCancel={(e) => press(String(e.pointerId))}
                onLostPointerCapture={(e) => press(String(e.pointerId))}
              >
                {key === "brake"
                  ? o.t("Brzda", "Brake")
                  : (solo ? "" : `${symbols[i]} `) + (key === "l" ? "←" : "→")}
              </button>
            ))}
          </div>
        ))}
      </div>
      <small>
        {d.cars.slice(0, o.run.players).some((c) => c.idle >= 150)
          ? o.t("Po návratu na trať stiskni šipku.", "Back on track. Press an arrow to go.")
          : solo
            ? lead.idle > 42
              ? o.t("Zpět ke žluté bráně", "Return to the yellow gate")
              : guide
                ? o.t("Žlutá šipka radí, kam zatočit.", "Follow the yellow steering arrow.")
                : o.t("Přejížděj palcem mezi šipkami a brzdou.", "Slide between the arrows and brake.")
            : o.t("Drž směr. Obě tlačítka současně brzdí.", "Hold to turn. Press both to brake.")}
      </small>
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
    "Objeď tři kola. Vždy míř ke žluté bráně, jinak se ti kolo nezapočítá.",
    "Complete three laps through the yellow gates in order. Easy is a time trial.",
  ],
  hint: [
    "Auto jede samo. Drž šipku, dokud nevybereš zatáčku. Před ostrou zatáčkou přibrzdi prostředním tlačítkem.",
    "Hold an arrow to turn. Brake with the middle button in solo or both arrows in multiplayer.",
  ],
  easy: ["Jedeš na čas bez soupeřů.", "Solo without rivals."],
  hard: ["Auta jedou rychleji.", "Faster cars."],
  init: (s) => {
    const { x, y, angle } = gate(track(s.level), 0);
    const n = s.players === 1 && s.mode !== 0 ? 4 : s.players;
    return {
      frame: 0,
      cars: Array.from({ length: n }, (_, i) => ({
        x: x + (s.players > 2 ? (i - (n - 1) / 2) * 11 : n === 1 ? 0 : i % 2 ? 9 : -9),
        y: y - (s.players === 1 && i >= 2 ? 23 : 0),
        gate: 0,
        time: 0,
        idle: 0,
        angle,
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
