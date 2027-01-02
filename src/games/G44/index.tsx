import { useState } from "react";
import { RotateCw, Undo2, Hammer, ZoomIn, Grid2X2 } from "lucide-react";
import { z } from "zod";
import { Palette, palette, usePaperZoom } from "../../shared/pixels";
import type { Run, Options, Game } from "../../core/rules";
const voxel = z.tuple([z.int().min(0).max(6911), z.int().min(-1).max(15)]);
const schema = z.strictObject({ blocks: z.array(voxel).max(6912), past: z.array(voxel).max(20) });
type World = z.infer<typeof schema>;
export function model(level: number) {
  const result: World["blocks"] = [];
  for (let x = 0; x < 3 + (level % 4); x++)
    for (let y = 0; y < 2 + (level % 3); y++)
      for (let z = 0; z < 1 + (x === 0 || x === 2 + (level % 4) ? level : 0); z++)
        result.push([x + 9 + (y + 9) * 24 + z * 576, (level + z) % 16]);
  return result;
}
export function edit(run: Run, i: number, color: number, undo = false) {
  const next = structuredClone(run),
    d = next.data as World,
    map = new Map(d.blocks);
  if (undo) {
    const last = d.past.pop();
    if (!last) return run;
    [i, color] = last;
  } else {
    d.past.push([i, map.get(i) ?? -1]);
    d.past = d.past.slice(-20);
  }
  if (color < 0) map.delete(i);
  else map.set(i, color);
  d.blocks = [...map.entries()];
  next.steps++;
  return next;
}
function Board({ run, t, change }: Options) {
  const { sheet, resize } = usePaperZoom();
  const d = run.data as World,
    [color, pick] = useState(run.mode === 1 ? run.level % 16 : 3),
    [layer, set] = useState(0),
    [rot, rotate] = useState(0),
    [plan, flatten] = useState(false),
    [zoom, scale] = useState(false),
    [remove, toggle] = useState(false);
  const target = run.mode === 1 ? model(run.level) : [],
    blocks = new Map(d.blocks);
  // Finish a layer before moving the view to the next floor.
  const next = target.filter(([i, v]) => blocks.get(i) !== v).sort(([a], [b]) => a - b)[0];
  function locate() {
    if (!next) return;
    const [i, v] = next;
    pick(v);
    set(Math.floor(i / 576));
    toggle(false);
    rotate(0);
    flatten(true);
    scale(true);
    requestAnimationFrame(() => {
      const el = sheet.current;
      if (!el) return;
      el.scrollLeft = (((i % 24) + 0.5) / 24) * el.scrollWidth - el.clientWidth / 2;
      el.scrollTop = (((Math.floor(i / 24) % 24) + 0.5) / 24) * el.scrollHeight - el.clientHeight / 2;
    });
  }
  const match = !next;
  function index(x: number, y: number) {
    for (let i = 0; i < rot; i++) [x, y] = [y, 23 - x];
    return y * 24 + x;
  }
  function place(i: number) {
    if ((blocks.get(i) ?? -1) !== (remove ? -1 : color)) change(edit(run, i, remove ? -1 : color));
  }
  return (
    <>
      <label>
        {t("Vrstva", "Layer")} {layer + 1}/12{" "}
        {remove
          ? t("· Bouráš", "· Remove")
          : next
            ? plan && layer === Math.floor(next[0] / 576) && color === next[1]
              ? t("· Klepni na +", "· Tap +")
              : t("· Zkus Najít", "· Try Find")
            : ""}
        <input type="range" min="0" max="11" value={layer} onChange={(e) => set(+e.target.value)} />
      </label>
      <div ref={sheet} className="paper cubes">
        <svg
          viewBox="0 0 500 500"
          style={{ width: zoom ? "300%" : "100%" }}
          role="img"
          aria-label={t("Svět", "World")}
        >
          {Array.from({ length: 576 }, (_, i) => {
            const x = i % 24,
              y = Math.floor(i / 24),
              base = index(x, y),
              k = base + 576 * layer,
              c = blocks.get(k),
              guide = target.find(([i]) => i === k);
            let z = layer;
            while (z > 0 && !blocks.has(base + 576 * z)) z--;
            const v = blocks.get(base + 576 * z);
            return (
              <g
                key={i}
                transform={
                  plan
                    ? `translate(${((x + 0.5) * 500) / 24} ${((y + 0.5) * 500) / 24})`
                    : `translate(${250 + (x - y) * 10} ${140 + (x + y) * 6 - z * 10})`
                }
              >
                {!plan && v !== undefined && (
                  <>
                    <path d="M-10 0V10L0 16 10 10V0Z" fill={palette[v]} stroke="#192a29" />
                    <path d="M10 0V10L0 16V6Z" fill="#192b2a66" pointerEvents="none" />
                  </>
                )}
                {/* biome-ignore lint/a11y/useSemanticElements: SVG tile. */}
                <path
                  role="button"
                  aria-label={String(k + 1)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") place(k);
                  }}
                  onClick={() => place(k)}
                  data-next={next?.[0] === k}
                  d={plan ? "M-10 -10H10V10H-10Z" : "M0 -6 10 0 0 6 -10 0Z"}
                  fill={palette[(plan ? c : v) ?? -1] ?? (guide ? "#fff1cd" : "#8cbaad")}
                  stroke={
                    guide && guide[1] !== c ? palette[guide[1]] : v !== undefined ? "#192b2a" : "#fff1cd"
                  }
                  strokeDasharray={plan && guide && guide[1] !== c ? "4 2" : undefined}
                  strokeWidth={guide ? 2 : 0.6}
                />
                {plan && guide && guide[1] !== c && (
                  <g pointerEvents="none">
                    <rect
                      x={-8}
                      y={-8}
                      width={16}
                      height={16}
                      fill="#fff1cd"
                      stroke="#192a29"
                      strokeWidth={0.75}
                      strokeDasharray="2 2"
                    />
                    {next?.[0] === k ? (
                      <path d="M-5 0H5M0 -5V5" stroke="#b63422" strokeWidth={2.25} />
                    ) : (
                      <circle r={3.5} fill={palette[guide[1]]} stroke="#192a29" strokeWidth={0.7} />
                    )}
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="choices">
        <button aria-pressed={plan} aria-label={t("Půdorys", "Top view")} onClick={() => flatten(!plan)}>
          <Grid2X2 />
        </button>
        <button aria-label={t("Otočit", "Rotate")} onClick={() => rotate((rot + 1) % 4)}>
          <RotateCw />
        </button>
        <button aria-pressed={zoom} aria-label={t("Lupa", "Zoom")} onClick={() => resize(() => scale(!zoom))}>
          <ZoomIn />
        </button>
        <button aria-label={t("Bourat", "Remove")} aria-pressed={remove} onClick={() => toggle(!remove)}>
          <Hammer />
        </button>
        <button
          aria-label={t("Zpět", "Undo")}
          disabled={!d.past.length}
          onClick={() => change(edit(run, 0, 0, true))}
        >
          <Undo2 />
        </button>
      </div>
      <Palette
        t={t}
        color={color}
        n={16}
        pick={(v) => {
          pick(v);
          toggle(false);
        }}
      />
      <div className="choices">
        {target.length > 0 && (
          <button
            style={
              next && (!plan || layer !== Math.floor(next[0] / 576) || color !== next[1])
                ? { background: "#ffdf75", color: "#192b2a" }
                : undefined
            }
            disabled={!next}
            onClick={locate}
            aria-label={t("Najít kostku", "Find block")}
          >
            {t("Najít", "Find")} · {target.filter(([k, v]) => blocks.get(k) === v).length}/{target.length}
          </button>
        )}
        <button
          onClick={() =>
            change({
              ...run,
              score: target.length && match ? 1 : 0,
              end: target.length && match ? "win" : "saved",
            })
          }
        >
          {t("Uložit stavbu", "Save build")}
        </button>
      </div>
    </>
  );
}
export const world: Game = {
  id: "G44",
  title: ["Kostkový svět", "Block World"],
  creative: true,
  cats: [7, 8],
  levels: 8,
  variants: [
    ["Základ", "Starter"],
    ["Předloha", "Template"],
    ["Volně", "Free"],
  ],
  goal: [
    "Postav svět z kostek. Podle předlohy doplňuj kostky na zvýrazněná místa.",
    "Build your world or fill the outlined template blocks.",
  ],
  hint: [
    "Klepni na políčko a položíš kostku. Při stavbě podle předlohy ti tlačítko Najít vybere barvu i vrstvu. Pak klepni na křížek.",
    "Pick a material and layer, then tap a tile.",
  ],
  easy: ["Můžeš přestavět hotový svět.", "Start with a foundation."],
  hard: ["Začínáš na prázdné ploše.", "Free build."],
  init: (s) => ({ blocks: s.mode === 0 ? model(s.level) : [], past: [] }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
