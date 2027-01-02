import { useEffect, useRef } from "react";
import { z } from "zod";
import type { Options, Run, Game } from "../../core/rules";
import { useLive } from "../../shared/live";
const slab = z.strictObject({
  x: z.number(),
  y: z.number(),
  w: z.number().min(0).max(100),
  h: z.number().min(0).max(100),
});
const schema = z.strictObject({
  tower: z.array(slab).min(1).max(14),
  off: z.number().min(-120).max(120),
  sign: z.literal([-1, 1]),
  perfect: z.boolean(),
  streak: z.int().nonnegative().optional(),
});
export type Tower = z.infer<typeof schema>;
export function step(s: Run, d: Tower) {
  d.off += d.sign * Math.min(4, [1, 1.8, 2.4][s.mode] + Math.floor(s.steps / 5) * 0.24);
  if (Math.abs(d.off) >= 112) d.sign = d.off > 0 ? -1 : 1;
}
export function stop(d: Tower, s: Run) {
  const b = { ...d.tower[d.tower.length - 1] },
    size = s.steps % 2 ? "h" : "w",
    axis = s.steps % 2 ? "y" : "x";
  if (Math.abs(d.off) >= b[size]) {
    s.end = "done";
    return;
  }
  d.perfect = Math.abs(d.off) <= Math.max(s.mode === 0 ? 3 : 1, b[size] * [0.06, 0.03, 0.02][s.mode]);
  d.streak = d.perfect ? (d.streak ?? 0) + 1 : 0;
  if (!d.perfect) {
    b[axis] += Math.max(0, d.off);
    b[size] -= Math.abs(d.off);
  }
  s.score += d.perfect ? 2 : 1;
  s.steps++;
  d.tower.push(b);
  if (d.tower.length > 14) d.tower.shift();
  d.off = -110;
  d.sign = 1;
}
function Board(o: Options) {
  const last = useRef(-Infinity);
  const { d, s, act } = useLive<Tower>(o, step);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) act(stop);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const block = { ...d.tower[d.tower.length - 1] };
  block[s.steps % 2 ? "y" : "x"] += d.off;
  const cover = Math.max(0, 1 - Math.abs(d.off) / block[s.steps % 2 ? "h" : "w"]);
  const now = cover >= 0.7 && o.run.mode !== 2;
  return (
    <>
      <p>
        {o.t("Patro", "Floor")} {s.steps} · {s.score} · {Math.round(100 * cover)}%{" "}
        {d.perfect ? `★ ×${d.streak ?? 1}` : ""}
      </p>
      <button
        className="tower"
        aria-label={o.t("Položit", "Drop")}
        onPointerDown={(e) => {
          if (e.isPrimary && e.timeStamp - last.current > 140) {
            last.current = e.timeStamp;
            act(stop);
          }
        }}
        onClick={(e) => {
          if (!e.detail) act(stop);
        }}
      >
        <svg viewBox="0 0 360 420" aria-hidden="true">
          {[...d.tower, block].map((b, i) => {
            const x = 180 + (b.x - b.y) * 0.8,
              y = 208 + (b.x + b.y) * 0.4 + (d.tower.length - i) * 14,
              w = b.w * 0.8,
              h = b.h * 0.8;
            const hue = ["#d94329", "#247565", "#efb73b", "#427e9d"][(s.steps - d.tower.length + i + 7) % 4];
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <path
                  d={`M0 0l${w} ${w / 2} -${h} ${h / 2} -${w} -${w / 2}Z`}
                  fill={i === d.tower.length && (now || Math.abs(d.off) < 4) ? "#f6c347" : "#fff1cd"}
                  stroke="#192a29"
                />
                <path d={`M${w} ${w / 2}l-${h} ${h / 2}v14l${h} -${h / 2}Z`} fill="#243c50" />
                <path d={`M-${h} ${h / 2}l${w} ${w / 2}v14l-${w} -${w / 2}Z`} fill={hue} />
                {w > 16 && (
                  <path
                    d={`M${-h + 4} ${(h + 4) / 2 + 7}l${w - 8} ${(w - 8) / 2}`}
                    stroke="#fff1cd"
                    strokeWidth="7"
                    strokeDasharray="5 6"
                  />
                )}
              </g>
            );
          })}
        </svg>
      </button>
      <small>
        {now
          ? o.t("Teď klepni na věž!", "Tap the tower now!")
          : s.steps
            ? o.t("Za přesné položení získáš dva body.", "Perfect floors score two.")
            : o.t("Čím blíž ke 100 %, tím lépe.", "Tap the tower or press space.")}
      </small>
    </>
  );
}
export const tower: Game = {
  id: "G10",
  title: ["Věž v oblacích", "Sky Stack"],
  action: true,
  cats: [3],
  goal: [
    "Postav co nejvyšší věž. Co přečnívá, spadne a další patro bude užší.",
    "Build as high as possible. Overhang falls away. Perfect placement scores two.",
  ],
  hint: [
    "Klepni, až bude nové patro přesně nad tím posledním. Za přesný zásah máš dva body.",
    "Tap when the two floors overlap.",
  ],
  easy: ["Patra se posouvají pomaleji.", "Slower motion."],
  hard: ["Patra se už od začátku pohybují rychleji.", "Faster start."],
  init: () => ({ tower: [{ x: 0, y: 0, w: 100, h: 100 }], off: -110, sign: 1, perfect: false }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
