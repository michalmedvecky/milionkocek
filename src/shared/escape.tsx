import { Stamp } from "./ink";
import { useMemo, useState } from "react";
import { z } from "zod";
import { ZoomIn, ZoomOut } from "lucide-react";
import { random, shuffle, type Run, type Options } from "../core/rules";
export type Piece = { path: number[]; dir: number };
type Level = { pieces: Piece[]; n: number; gates: number[] };
type Data = { left: number[]; wrong: number };
function next(i: number, dir: number, n: number) {
  if (i < 0 || i >= n * n || (dir === 1 && i % n === n - 1) || (dir === -1 && i % n === 0)) return -1;
  const v = i + dir;
  return v >= 0 && v < n * n ? v : -1;
}
function ray(start: number, dir: number, n: number) {
  const result: number[] = [];
  for (let i = next(start, dir, n); i !== -1; i = next(i, dir, n)) result.push(i);
  return result;
}
export function generate(id: string, level: number, mode: number): Level {
  const paper = id === "G14",
    rng = { seed: level * 9187 + 351 * mode };
  const n = Math.max(
    6,
    Math.min(paper ? 16 : 10, (paper ? 6 + Math.floor(level / 4) : 6 + Math.floor(level / 8)) + mode - 1),
  );
  const pieces: Piece[] = [],
    taken = new Set<number>(),
    gates: number[] = [];
  const dirs = [1, -1, n, -n];
  if (!paper && level > 10) for (let k = 0; k < Math.floor(n / 3); k++) gates.push(random(rng, n));
  // Place each new piece with an unobstructed ray. Removing in reverse order is a witness.
  for (const head of shuffle(
    rng,
    Array.from({ length: n * n }, (_, i) => i),
  )) {
    if (taken.has(head)) continue;
    for (const dir of shuffle(rng, [...dirs])) {
      const ahead = ray(head, dir, n);
      if (ahead.some((x) => taken.has(x)) || (dir === n && gates.includes(head % n))) continue;
      const path = [head],
        length = paper ? 3 + random(rng, 5) : 2 + random(rng, 2);
      let back = -dir;
      for (let k = 1; k < length; k++) {
        if (paper && k > 1 && random(rng, 3) !== 0)
          back = (Math.abs(back) === 1 ? n : 1) * (random(rng, 2) ? 1 : -1);
        const j = next(path[path.length - 1], back, n);
        if (j === -1 || taken.has(j) || path.includes(j) || ahead.includes(j)) break;
        path.push(j);
      }
      if (path.length < 2) continue;
      pieces.push({ path, dir });
      for (const x of path) taken.add(x);
      break;
    }
  }
  return { pieces, n, gates };
}
export function blocked(map: Level, d: Data, k: number) {
  const piece = map.pieces[k];
  const occupied = new Set(d.left.filter((x) => x !== k).flatMap((x) => map.pieces[x].path));
  return ray(piece.path[0], piece.dir, map.n).find((x) => occupied.has(x));
}
export function leave(s: Run, map: Level, k: number) {
  const d = s.data as Data;
  if (!d.left.includes(k) || s.end) return s;
  const wrong = blocked(map, d, k) !== undefined;
  const left = wrong ? d.left : d.left.filter((x) => x !== k);
  const mistakes = d.wrong + Number(wrong);
  const result: Run = {
    ...s,
    steps: s.steps + 1,
    score: Math.max(0, 10 * (map.pieces.length - left.length) - mistakes),
    data: { left, wrong: mistakes },
  };
  if (!left.length) result.end = "win";
  return result;
}
export function init(s: Run) {
  return { left: generate(s.id, s.level, s.mode).pieces.map((_, k) => k), wrong: 0 };
}
export function valid(d: unknown, s: Run) {
  const len = generate(s.id, s.level, s.mode).pieces.length;
  return z
    .strictObject({
      left: z
        .array(
          z
            .int()
            .min(0)
            .max(len - 1),
        )
        .min(1)
        .max(len),
      wrong: z.int().nonnegative(),
    })
    .safeParse(d).success;
}
const palette = ["#c63824", "#316380", "#247565", "#874c71", "#bf6611", "#344748"];
export function Escape({ run: s, t, change }: Options) {
  const map = useMemo(() => generate(s.id, s.level, s.mode), [s.id, s.level, s.mode]);
  const { n, pieces } = map,
    d = s.data as Data,
    paper = s.id === "G14";
  const [selected, select] = useState(-1),
    [mark, set] = useState<number>(),
    [zoom, scale] = useState(1);
  const point = (i: number) => [(i % n) * 40 + 20, Math.floor(i / n) * 40 + 20];
  function tap(k: number) {
    const obstacle = blocked(map, d, k);
    if ((!paper || n >= 10) && selected !== k) {
      select(k);
      set(s.mode === 0 ? obstacle : undefined);
      return;
    }
    select(-1);
    set(obstacle);
    change(leave(s, map, k), obstacle === undefined ? 5 : -10);
  }
  const example =
    selected < 0 && (s.mode === 0 || (s.mode === 1 && !s.score))
      ? d.left.find((k) => blocked(map, d, k) === undefined)
      : undefined;
  const route = selected < 0 ? [] : ray(pieces[selected].path[0], pieces[selected].dir, n);
  return (
    <>
      <p>
        {t("Zbývá", "Left")} {d.left.length} · {t("Chyby", "Mistakes")} {d.wrong}
        {s.mode === 0 && (
          <>
            {" "}
            · {t("Volné", "Free")} {d.left.filter((k) => blocked(map, d, k) === undefined).length}
          </>
        )}
      </p>
      <div className="escape" data-zoom={zoom}>
        {/* biome-ignore lint/a11y/useSemanticElements: fieldset cannot describe an SVG coordinate system. */}
        <svg
          viewBox={`0 0 ${40 * n} ${40 * n}`}
          style={{ width: `${zoom * 100}%`, display: "block" }}
          role="group"
          aria-label={t("Mapa", "Map")}
        >
          {Array.from({ length: n * n }, (_, i) => (
            <rect
              key={i}
              x={(i % n) * 40 + 1}
              y={Math.floor(i / n) * 40 + 1}
              rx="2"
              width="38"
              height="38"
              opacity={paper ? 0.93 : 1}
              fill={route.includes(i) ? "#fff5aa" : paper ? "#f1e4bc" : "#bddbd4"}
            />
          ))}
          {map.gates.map((x, i) => (
            <text key={i} x={x * 40 + 12} y={40 * n - 2} fontSize={20} fill="#b92343">
              ↑
            </text>
          ))}
          {d.left.map((k) => {
            const { path, dir } = pieces[k],
              color = palette[k % 6],
              [x, y] = point(path[0]),
              angle = dir === 1 ? 0 : dir === -1 ? 180 : dir === n ? 90 : 270;
            return (
              // biome-ignore lint/a11y/useSemanticElements: SVG groups support keyboard actions, native buttons cannot wrap paths here.
              <g
                role="button"
                aria-pressed={selected === k}
                aria-label={t("Díl ", "Piece ") + (k + 1)}
                tabIndex={0}
                key={k}
                onClick={() => tap(k)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    tap(k);
                  }
                }}
              >
                <polyline
                  stroke="transparent"
                  fill="none"
                  strokeWidth="40"
                  strokeLinecap="round"
                  points={path.map(point).join(" ")}
                />
                {paper && (
                  <>
                    <polyline
                      stroke={selected === k ? "#162343" : color}
                      strokeLinejoin="round"
                      strokeWidth={paper ? 17 : 31}
                      strokeLinecap="round"
                      fill="none"
                      points={path.map(point).join(" ")}
                    />
                    <polyline
                      stroke={paper ? "#ffffff65" : "#24325d"}
                      strokeLinecap="round"
                      strokeDasharray={paper ? "5 7" : "9 14"}
                      strokeWidth={paper ? 3 : 20}
                      fill="none"
                      points={path
                        .slice(1)
                        .concat(paper ? [] : [path[0]])
                        .map(point)
                        .join(" ")}
                    />
                  </>
                )}
                {paper && (
                  <Stamp
                    name="blackbird"
                    size={29}
                    x={point(path[path.length - 1])[0]}
                    y={point(path[path.length - 1])[1] - 6}
                  />
                )}
                <g transform={`translate(${x} ${y}) rotate(${angle})`}>
                  {!paper && (
                    <g>
                      {[-1, 1].map((side) => (
                        <g key={side} transform={`scale(1 ${side})`}>
                          <rect
                            x={-path.length * 40 + 24}
                            y={12}
                            width="12"
                            height="6"
                            rx="2"
                            fill="#23263f"
                          />
                          <rect x="-3" y="12" width="12" height="6" rx="2" fill="#23263f" />
                        </g>
                      ))}
                      <rect
                        x={-path.length * 40 + 22}
                        y="-15"
                        width={path.length * 40 - 5}
                        height="30"
                        rx="8"
                        fill={color}
                        stroke={selected === k ? "#172448" : "#ffffff88"}
                        strokeWidth={selected === k ? 3 : 1}
                      />
                      <Stamp name="mourek" size={27} x={-path.length * 40 + 45} />
                      <rect x="-19" y="-12" width="9" height="24" rx="3" fill="#fff1cd" stroke="#192b2a" />
                      <rect x={-path.length * 40 + 26} y="-11" width="7" height="22" rx="3" fill="#202c50" />
                      <path
                        d={`M-23 -10h-${path.length * 40 - 59}M-23 10h-${path.length * 40 - 59}`}
                        stroke="#bce3f8"
                        strokeWidth="3"
                        strokeDasharray="7 5"
                      />
                      <path d="M13 -11v5M13 11v-5" stroke="#fff1a7" strokeWidth="3" />
                    </g>
                  )}
                  {example === k && <circle r="18" fill="#ffdb67" stroke="#1b332f" strokeWidth="2" />}
                  <path
                    d="M-9 -12 14 0 -10 12 -7 0Z"
                    fill={example === k ? "#172448" : paper ? color : "white"}
                    stroke={example === k ? "#172448" : paper ? color : "white"}
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                </g>
                {path.map((cell, j) => (
                  <rect
                    key={cell}
                    x={point(cell)[0] - 20}
                    y={point(cell)[1] - 20}
                    width="40"
                    height="40"
                    fill="transparent"
                    data-head={j === 0}
                    data-example={j === 0 && k === example}
                  />
                ))}
              </g>
            );
          })}
          {mark !== undefined && (
            <rect
              x={point(mark)[0] - 18}
              y={point(mark)[1] - 18}
              width="36"
              height="36"
              fill="none"
              stroke="#fd2949"
              strokeWidth="4"
              pointerEvents="none"
            />
          )}
        </svg>
      </div>
      <div className="choices">
        <button aria-label={t("Oddálit", "Zoom out")} disabled={zoom === 1} onClick={() => scale(zoom - 1)}>
          <ZoomOut />
        </button>
        <button aria-label={t("Přiblížit", "Zoom in")} disabled={zoom === 3} onClick={() => scale(zoom + 1)}>
          <ZoomIn />
        </button>
        {(!paper || n >= 10) && (
          <>
            <button
              aria-label={t("Zrušit výběr", "Clear selection")}
              disabled={selected < 0}
              onClick={() => {
                select(-1);
                set(undefined);
              }}
            >
              ×
            </button>
            <button disabled={selected < 0} onClick={() => tap(selected)}>
              {paper ? t("Vytáhnout", "Pull") : t("Vyjet", "Drive")}
            </button>
          </>
        )}
      </div>
      <small aria-live="polite">
        {mark !== undefined
          ? t("V cestě je červeně označený díl.", "The red outline marks the blockage.")
          : selected >= 0
            ? t("Klepni znovu na stejnou šipku.", "Tap the same arrow again.")
            : example !== undefined
              ? t("Začni šipkou ve žlutém kolečku.", "Start with the arrow in the yellow circle.")
              : paper
                ? n >= 10
                  ? t("Vyber stuhu s volnou cestou.", "Select a ribbon and tap again.")
                  : t("Klepni na volnou stuhu.", "Tap a free ribbon.")
                : t("Vyber auto s volnou cestou.", "Select a car and tap again.")}
      </small>
    </>
  );
}
