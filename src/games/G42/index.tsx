import { useState } from "react";
import { z } from "zod";
import type { Game, Options } from "../../core/rules";
import { palette, Palette, usePaperZoom } from "../../shared/pixels";
export function panel(level: number) {
  const rings = 4 + Math.floor((level - 1) / 2),
    count = 8 + 2 * Math.floor(level / 4);
  const points = (i: number, r: number) => {
    const a = (i * Math.PI * 2) / count + Math.sin(level * r) * 0.09;
    const dist = ((r * 180) / rings) * (1 + 0.07 * Math.sin(a * (3 + (level % 4)) + r));
    return [200 + Math.cos(a) * dist, 200 + Math.sin(a) * dist];
  };
  return Array.from({ length: count * rings }, (_, k) => {
    const j = k % count,
      r = Math.floor(k / count);
    const corners = [points(j, r), points(j + 1, r), points(j + 1, r + 1), points(j, r + 1)];
    // Keep the tap target inside the actual straight-sided pane, even on the outer ring.
    const [x, y] = [0, 1].map((axis) => corners.reduce((sum, c) => sum + c[axis], 0) / 4);
    return { corners, x, y, target: (r + (j % 3) + level) % 7 };
  });
}
type WindowArt = { paint: number[]; free: boolean };
function Board({ run, t, change }: Options) {
  const [again, repeat] = useState(false);
  const [lens, focus] = useState<{ i: number; x: number; y: number }>();
  const { sheet, resize } = usePaperZoom();
  const d = run.data as WindowArt,
    parts = panel(run.level),
    [color, pick] = useState(() => (d.free ? 0 : (parts[d.paint.indexOf(-1)]?.target ?? 0))),
    [zoom, scale] = useState(1);
  function fill(i: number) {
    if (!d.free && parts[i].target !== color) {
      repeat(true);
      pick(parts[i].target);
      return;
    }
    repeat(false);
    if (d.paint[i] === color) return;
    const paint = [...d.paint];
    paint[i] = color;
    if (!d.free && !paint.some((v, j) => v === -1 && parts[j].target === color)) {
      const next = paint.indexOf(-1);
      if (next >= 0) pick(parts[next].target);
    }
    change({ ...run, data: { ...d, paint }, steps: run.steps + 1 });
  }
  const complete = !d.paint.includes(-1);
  return (
    <>
      <div ref={sheet} className="paper glass">
        <svg
          viewBox="0 0 400 400"
          aria-label={t("Vitráž", "Stained glass")}
          role="img"
          style={{ width: `${zoom * 100}%` }}
        >
          {parts.map(({ corners, x, y, target }, i) => (
            // biome-ignore lint/a11y/useSemanticElements: Geometry must remain inside SVG.
            <g
              key={i}
              role="button"
              aria-label={`${i + 1} · ${target + 1}`}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter") fill(i);
              }}
              onPointerDown={(e) => {
                if (e.isPrimary)
                  focus({
                    i,
                    x: Math.min(innerWidth - 40, Math.max(40, e.clientX)),
                    y: e.clientY > 124 ? e.clientY - 80 : e.clientY + 80,
                  });
              }}
              onPointerLeave={() => focus(undefined)}
              onPointerCancel={() => focus(undefined)}
              onPointerUp={() => focus(undefined)}
              onClick={() => fill(i)}
            >
              <polygon
                points={corners.join(" ")}
                stroke="#192a29"
                strokeWidth={color === target && d.paint[i] === -1 ? 4 : 2.5}
                strokeLinejoin="round"
                fill={palette[d.paint[i]] ?? (!d.free && color === target ? "#ffcf61" : "#fff1cd")}
              />
              {!d.free && d.paint[i] === -1 && (
                <text
                  x={x}
                  y={y + 3}
                  textAnchor="middle"
                  fontSize={parts.length < 60 ? 15 : 11}
                  fill="#192443"
                >
                  {target + 1}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      {lens && (
        <span
          aria-hidden="true"
          className="lens"
          style={{ left: lens.x, top: lens.y, display: "block", background: "#fff1cd" }}
        >
          <svg aria-hidden="true" viewBox={`${parts[lens.i].x - 30} ${parts[lens.i].y - 30} 60 60`}>
            {parts.map(({ corners, target }, i) => (
              <polygon
                key={i}
                points={corners.join(" ")}
                stroke="#192a29"
                strokeWidth="1.5"
                fill={i === lens.i ? palette[d.free ? color : target] : (palette[d.paint[i]] ?? "#fff1cd")}
              />
            ))}
            {!d.free && (
              <text
                x={parts[lens.i].x}
                y={parts[lens.i].y + 5}
                stroke="white"
                strokeWidth="3"
                paintOrder="stroke"
                textAnchor="middle"
                fill="#192a29"
              >
                {parts[lens.i].target + 1}
              </text>
            )}
          </svg>
        </span>
      )}
      <Palette
        t={t}
        n={d.free ? 24 : 7}
        color={color}
        pick={(v) => {
          repeat(false);
          pick(v);
        }}
      />
      <div className="choices">
        <small role="status">
          {!complete &&
            !d.free &&
            (again
              ? t("Klepni znovu", "Tap again")
              : t("Vybarvi číslo ", "Paint number ") + (color + 1))}{" "}
        </small>
        <button onClick={() => resize(() => scale(zoom === 1 ? 2 : 1))}>
          {zoom === 1 ? "2×" : "1×"} · {d.paint.filter((v) => v >= 0).length}/{parts.length}
        </button>
      </div>
      {complete && !d.free && (
        <button onClick={() => change({ ...run, data: { ...d, free: true } })}>
          {t("Volná paleta", "Free palette")}
        </button>
      )}
      <button disabled={!complete} onClick={() => change({ ...run, score: 1, end: "win" })}>
        {t("Uložit dílo", "Save art")}
      </button>
    </>
  );
}
export const glass: Game = {
  id: "G42",
  title: ["Ateliér vitráží", "Stained Glass"],
  creative: true,
  cats: [5, 7],
  levels: 12,
  variants: [
    ["Předloha", "Template"],
    ["Podle čísel", "By number"],
    ["Volně", "Free"],
  ],
  goal: [
    "Poskládej z barevných sklíček vlastní vitráž a ulož ji do galerie.",
    "Color a stained-glass rosette and save it.",
  ],
  hint: [
    "Vybarvi sklíčka podle čísel. Klepnutím na jiné číslo vybereš jeho barvu. Klepni znovu a sklíčko vybarvíš.",
    "Pick a color and tap glass pieces.",
  ],
  easy: ["Při výběru barev ti pomůžou čísla.", "Start with numbers."],
  hard: ["Barvy si vybíráš podle sebe.", "Free palette."],
  init: (s) => ({ paint: panel(s.level).map(() => (s.mode === 2 ? 4 : -1)), free: s.mode === 2 }),
  valid: (d, s) =>
    z
      .strictObject({
        paint: z.array(z.int().min(-1).max(23)).length(panel(s.level).length),
        free: z.boolean(),
      })
      .safeParse(d).success,
  Board,
};
