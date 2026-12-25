import { Stamp } from "../../shared/ink";
import { useRef, useState } from "react";
import { Undo2, Shell, Waves, Eraser, Pencil, Circle } from "lucide-react";
import { z } from "zod";
import type { Game, Options } from "../../core/rules";
const line = z.strictObject({
  tool: z.int().min(0).max(3),
  w: z.int().min(2).max(22),
  points: z
    .array(z.tuple([z.number(), z.number()]))
    .min(1)
    .max(1024),
});
const schema = z.strictObject({ lines: z.array(line).max(600) });
type Line = z.infer<typeof line>;
function Board({ run, t, change }: Options) {
  const { lines } = run.data as { lines: Line[] },
    [tool, pick] = useState(0),
    [w, size] = useState(6);
  const current = useRef<Line | undefined>(undefined),
    [stroke, set] = useState<Line>();
  const sand = ["#fae3aa", "#f1c382", "#b8a297"][run.mode];
  function draw(e: React.PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || !current.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (tool === 1 || tool === 2) current.current.points = [];
    if (current.current.points.length < 1024)
      current.current.points.push([
        ((e.clientX - r.left) * 320) / r.width,
        ((e.clientY - r.top) * 400) / r.height,
      ]);
    set({ ...current.current });
  }
  return (
    <>
      <div className="choices">
        {[Pencil, Shell, Circle, Eraser].map((Icon, i) => (
          <button
            key={i}
            aria-label={t("Nástroj ", "Tool ") + (i + 1)}
            aria-pressed={tool === i}
            onClick={() => pick(i)}
          >
            <Icon />
          </button>
        ))}
      </div>
      <svg
        role="img"
        aria-label={t("Písek", "Sand")}
        className="stage"
        viewBox="0 0 320 400"
        style={{ backgroundColor: sand }}
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          current.current = { tool, w, points: [] };
          draw(e);
        }}
        onPointerMove={draw}
        onPointerUp={(e) => {
          if (!e.isPrimary) return;
          draw(e);
          if (current.current)
            change({
              ...run,
              steps: run.steps + 1,
              data: { lines: [...lines.slice(-599), current.current] },
            });
          current.current = undefined;
          set(undefined);
        }}
        onLostPointerCapture={(e) => {
          if (!e.isPrimary) return;
          current.current = undefined;
          set(undefined);
        }}
      >
        <defs>
          <pattern id="eraseSand" width="320" height="400" patternUnits="userSpaceOnUse">
            <rect width="320" height="400" fill={sand} />
            <image href="/tisk/tide.webp" width="320" height="400" preserveAspectRatio="none" />
          </pattern>
        </defs>
        {[...lines, ...(stroke ? [stroke] : [])].map(({ tool, w, points }, i) => {
          const [x, y] = points.at(-1) ?? points[0];
          if (tool === 1) return <Stamp key={i} name="shell" size={w + 26} x={x} y={y} />;
          if (tool === 2)
            return (
              <ellipse
                key={i}
                cx={x}
                cy={y}
                rx={w + 3}
                ry={w}
                fill="#716464"
                stroke="#958476"
                strokeWidth="3"
              />
            );
          return (
            <g key={i} fill="none" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
              {tool !== 3 && (
                <polyline points={points.join(" ")} stroke="#fff2c4" transform="translate(0 2)" />
              )}
              <polyline points={points.join(" ")} stroke={tool === 3 ? "url(#eraseSand)" : "#a96735"} />
            </g>
          );
        })}
      </svg>
      <label>
        {t("Šířka", "Width")}
        <input type="range" min={2} max={22} value={w} onChange={(e) => size(+e.target.value)} />
      </label>
      <div className="choices">
        <button
          disabled={!lines.length}
          aria-label={t("Vrátit tah", "Undo")}
          onClick={() => change({ ...run, data: { lines: lines.slice(0, -1) } })}
        >
          <Undo2 />
        </button>
        <button
          onClick={() => {
            if (confirm(t("Smýt kresbu?", "Wash away drawing?"))) change({ ...run, data: { lines: [] } });
          }}
        >
          <Waves />
          {t("Vlna", "Wave")}
        </button>
        <button onClick={() => change({ ...run, end: "saved" })}>{t("Uložit", "Save")}</button>
      </div>
    </>
  );
}
export const beach: Game = {
  id: "G48",
  title: ["Písečná pláž", "Sand Beach"],
  cats: [5, 7],
  creative: true,
  variants: [
    ["Světlý", "Pale"],
    ["Zlatý", "Gold"],
    ["Sopečný", "Volcanic"],
  ],
  goal: ["Kresli do písku a ozdob pláž mušlemi.", "Draw in sand and decorate the beach."],
  hint: [
    "Táhni pro stopu. Vlna smaže jen aktuální kresbu.",
    "Drag to draw. A wave clears the current sketch only.",
  ],
  easy: ["Světlý písek.", "Pale sand."],
  hard: ["Sopečný písek.", "Volcanic sand."],
  init: () => ({ lines: [] }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
