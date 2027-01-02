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
  const names = t("Tužka,Mušle,Oblázek,Guma", "Pencil,Shell,Pebble,Eraser").split(",");
  const sand = ["#fae3aa", "#f1c382", "#b8a297"][run.mode];
  function draw(e: React.PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || !current.current) return;
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()?.inverse(),
    );
    const points = current.current.points;
    if (tool === 1 || tool === 2) points.length = 0;
    const prev = points.at(-1);
    if (prev && Math.hypot(x - prev[0], y - prev[1]) < 1.3) return;
    if (points.length >= 1024) current.current.points = points.filter((_, i) => i % 2 === 0);
    current.current.points.push([x, y]);
    set({ ...current.current });
  }
  return (
    <>
      <div className="choices">
        {[Pencil, Shell, Circle, Eraser].map((Icon, i) => (
          <button
            key={i}
            aria-label={`${t("Nástroj ", "Tool ")}${i + 1} · ${names[i]}`}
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
          const r = e.currentTarget.getBoundingClientRect();
          const outside =
            e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
          if (current.current && (!(tool === 1 || tool === 2) || !outside))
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
              {points.length === 1 && (
                <circle cx={x} cy={y} r={w / 2} fill={tool === 3 ? "url(#eraseSand)" : "#a96735"} />
              )}
              {tool !== 3 && (
                <polyline points={points.join(" ")} stroke="#fff2c4" transform="translate(0 2)" />
              )}
              <polyline points={points.join(" ")} stroke={tool === 3 ? "url(#eraseSand)" : "#a96735"} />
            </g>
          );
        })}
      </svg>
      <label>
        {names[tool]} · {w}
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
  goal: ["Nakresli do písku obrázek a ozdob ho mušlemi.", "Draw in sand and decorate the beach."],
  hint: [
    "Táhni prstem po písku. Až budeš chtít začít znovu, klepni na Vlnu. Obrázky v galerii ti zůstanou.",
    "Drag to draw. A wave clears the current sketch only.",
  ],
  easy: ["Kreslíš do světlého písku.", "Pale sand."],
  hard: ["Kreslíš do tmavého sopečného písku.", "Volcanic sand."],
  init: () => ({ lines: [] }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
