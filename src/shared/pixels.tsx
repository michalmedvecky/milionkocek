import { template } from "../games/G41/pictures";
import { useEffect, useRef, useState } from "react";
import {
  Eraser,
  Pencil,
  PaintBucket,
  FlipHorizontal2,
  Pipette,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Save,
  Hand,
} from "lucide-react";
import { z } from "zod";
import type { Options, Run, Text } from "../core/rules";
export const palette = [
  "#192a29",
  "#fff3cf",
  "#efb73b",
  "#d94329",
  "#fffdf8",
  "#247565",
  "#427e9d",
  "#ea9a89",
  "#94729a",
  "#408045",
  "#f5dc56",
  "#c84170",
  "#765346",
  "#83d5ed",
  "#aae4a5",
  "#c99677",
  "#d6dbea",
  "#202126",
  "#c8bdf8",
  "#e7ed83",
  "#22738c",
  "#8c475c",
  "#ead2a9",
  "#636996",
];
export function Palette({
  color,
  pick,
  t,
  n = 24,
}: {
  color: number;
  pick: (v: number) => void;
  t: Text;
  n?: number;
}) {
  return (
    <div className="palette">
      {palette.slice(0, n).map((c, i) => (
        <button
          key={c}
          aria-label={t("Barva ", "Color ") + (i + 1)}
          style={{ background: c }}
          aria-pressed={i === color}
          onClick={() => pick(i)}
        >
          <b>{i + 1}</b>
        </button>
      ))}
    </div>
  );
}
export function dimension(s: Run) {
  return (s.id === "G41" ? 12 : 16) * 2 ** s.mode;
}
const bytes = z.array(z.int().min(-1).max(23)).max(4096);
export const pixelSchema = z.strictObject({
  image: bytes,
  past: z.array(bytes).max(30),
  future: z.array(bytes).max(30),
});
export type Pixels = z.infer<typeof pixelSchema>;
export function fill(cells: number[], n: number, k: number, color: number) {
  const prev = cells[k],
    q = new Set([k]);
  if (prev === color) return;
  for (const i of q) {
    cells[i] = color;
    for (const j of [i - 1, i + 1, i - n, i + n])
      if (cells[j] === prev && Math.abs((i % n) - (j % n)) <= 1) q.add(j);
  }
}
export function init(s: Run) {
  return { image: Array(dimension(s) ** 2).fill(-1), past: [], future: [] };
}
export function valid(d: unknown, s: Run) {
  const parsed = pixelSchema.safeParse(d);
  return (
    parsed.success &&
    [parsed.data.image, ...parsed.data.past, ...parsed.data.future].every(
      (a) => a.length === dimension(s) ** 2,
    )
  );
}
export function usePaperZoom() {
  const sheet = useRef<HTMLDivElement>(null);
  function resize(update: () => void) {
    const el = sheet.current;
    if (!el) return;
    const x = (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth,
      y = (el.scrollTop + el.clientHeight / 2) / el.scrollHeight;
    update();
    requestAnimationFrame(() => {
      el.scrollLeft = x * el.scrollWidth - el.clientWidth / 2;
      el.scrollTop = y * el.scrollHeight - el.clientHeight / 2;
    });
  }
  return { sheet, resize };
}
export function PixelBoard({ run, t, change }: Options) {
  const d = run.data as Pixels,
    n = dimension(run),
    numbered = run.id === "G41";
  const [color, pick] = useState(() => {
      const first = d.image.indexOf(-1);
      return numbered && first >= 0 ? template(first, n, run.level) : 0;
    }),
    [tool, set] = useState(0),
    [mirror, flip] = useState(false),
    [zoom, scale] = useState(1),
    [cursor, select] = useState(-1);
  const [miss, report] = useState(false);
  const [pan, scrollMode] = useState(false);
  const [scratch, preview] = useState<number[]>();
  const canvas = useRef<HTMLCanvasElement>(null),
    drawing = useRef<{ id: number; image: number[]; last: number } | undefined>(undefined);
  const visible = scratch ?? d.image;
  const { sheet, resize } = usePaperZoom();
  const [tip, point] = useState<{ i: number; x: number; y: number }>();
  const previewCell = scratch && tip;
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d"),
      w = 1024 / n;
    if (!ctx) return;
    ctx.clearRect(0, 0, 1024, 1024);
    ctx.font = `bold ${w * 0.61}px sans-serif`;
    ctx.textAlign = "center";
    visible.forEach((v, i) => {
      const x = (i % n) * w,
        y = Math.floor(i / n) * w;
      ctx.fillStyle =
        v >= 0 ? palette[v] : numbered && template(i, n, run.level) === color ? "#ffdc74" : "#fff8de";
      ctx.fillRect(x, y, w + 0.5, w + 0.5);
      if (numbered && v === -1) {
        ctx.fillStyle = "#192d46";
        ctx.fillText(String(template(i, n, run.level) + 1), x + w / 2, y + w * 0.69);
      }
      ctx.strokeStyle = i === cursor ? "#b63422" : "#53493436";
      ctx.lineWidth = i === cursor ? 4 : 1;
      ctx.strokeRect(x, y, w, w);
    });
  }, [n, numbered, run.level, visible, color, cursor]);
  function commit(image: number[]) {
    if (image.every((v, i) => d.image[i] === v)) return;
    const next: Run = {
      ...run,
      data: { image, past: [...d.past.slice(-29), d.image], future: [] },
      steps: run.steps + 1,
    };
    if (numbered && image.every((v, i) => v >= 0 || template(i, n, run.level) !== color)) {
      const next = image.indexOf(-1);
      if (next >= 0) pick(template(next, n, run.level));
    }
    if (numbered && !image.includes(-1)) {
      next.end = "win";
      next.score = n * n;
    }
    change(next);
  }
  function ink(image: number[], i: number) {
    if (i < 0 || i >= n * n) return;
    if (numbered) {
      if (template(i, n, run.level) === color) image[i] = color;
      return;
    }
    if (tool === 3) {
      if (image[i] >= 0) {
        pick(image[i]);
        set(0);
      }
      return;
    }
    if (tool === 2) fill(image, n, i, color);
    else {
      image[i] = tool === 1 ? -1 : color;
      if (mirror) image[i + n - 1 - 2 * (i % n)] = image[i];
    }
  }
  function draw(e: React.PointerEvent<HTMLCanvasElement>) {
    const active = drawing.current;
    if (!active || active.id !== e.pointerId) return;
    const b = e.currentTarget.getBoundingClientRect(),
      x = Math.floor((n * (e.clientX - b.left)) / b.width),
      y = Math.floor((n * (e.clientY - b.top)) / b.height);
    if (x < 0 || x >= n || y < 0 || y >= n) {
      point(undefined);
      active.last = -1;
      return;
    }
    point({
      i: x + y * n,
      x: Math.min(window.innerWidth - 38, Math.max(38, e.clientX)),
      y: e.clientY > 124 ? e.clientY - 80 : e.clientY + 80,
    });
    // Sample a single cell for bucket and eyedropper, even when the finger slides.
    if (!numbered && tool >= 2) {
      active.last = x + y * n;
      return;
    }
    const start = active.last < 0 ? x + y * n : active.last,
      dx = x - (start % n),
      dy = y - Math.floor(start / n),
      length = Math.max(1, Math.abs(dx), Math.abs(dy));
    for (let i = 1; i <= length; i++)
      ink(active.image, start + Math.round((i * dx) / length) + n * Math.round((i * dy) / length));
    active.last = x + y * n;
    preview([...active.image]);
  }
  return (
    <>
      <div className="choices">
        <button
          aria-label={t("Oddálit", "Zoom out")}
          disabled={zoom === 1}
          onClick={() => resize(() => scale(zoom - 1))}
        >
          <ZoomOut />
        </button>
        <button
          aria-label={t("Přiblížit", "Zoom in")}
          disabled={zoom === 5}
          onClick={() => resize(() => scale(zoom + 1))}
        >
          <ZoomIn />
        </button>
        {zoom > 1 && (
          <button
            aria-label={t("Posouvat plátno", "Pan canvas")}
            aria-pressed={pan}
            onClick={() => scrollMode(!pan)}
          >
            <Hand />
          </button>
        )}
        <button
          aria-label={t("Zpět", "Undo")}
          disabled={!d.past.length}
          onClick={() =>
            change({
              ...run,
              data: { image: d.past.at(-1), past: d.past.slice(0, -1), future: [d.image, ...d.future] },
            })
          }
        >
          <Undo2 />
        </button>
        <button
          aria-label={t("Znovu", "Redo")}
          disabled={!d.future.length}
          onClick={() =>
            change({
              ...run,
              data: { image: d.future[0], past: [...d.past, d.image], future: d.future.slice(1) },
            })
          }
        >
          <Redo2 />
        </button>
      </div>
      {previewCell && (
        <span className="lens" aria-hidden="true" style={{ left: previewCell.x, top: previewCell.y }}>
          {Array.from({ length: 9 }, (_, j) => {
            const row = Math.floor(previewCell.i / n) + Math.floor(j / 3) - 1,
              col = (previewCell.i % n) + (j % 3) - 1,
              k = row * n + col;
            const inside = col >= 0 && col < n && row >= 0 && row < n;
            return (
              <b key={j} style={{ background: inside ? (palette[visible[k]] ?? "#fff1cd") : "#b1a789" }}>
                {inside && numbered && visible[k] < 0 ? template(k, n, run.level) + 1 : ""}
              </b>
            );
          })}
        </span>
      )}
      <div className="paper sketch" ref={sheet}>
        <canvas
          width="1024"
          height="1024"
          aria-label={t("Plátno", "Canvas")}
          ref={canvas}
          tabIndex={0}
          style={{
            width: `${zoom * 100}%`,
            touchAction: zoom > 1 && pan ? "pan-x pan-y pinch-zoom" : "pinch-zoom",
          }}
          onPointerDown={(e) => {
            if (zoom > 1 && pan) return;
            if (drawing.current) {
              drawing.current = undefined;
              preview(undefined);
              return;
            }
            e.currentTarget.setPointerCapture(e.pointerId);
            report(false);
            drawing.current = { id: e.pointerId, image: [...d.image], last: -1 };
            draw(e);
          }}
          onPointerMove={draw}
          onPointerUp={(e) => {
            const a = drawing.current;
            if (a?.id === e.pointerId) {
              draw(e);
              if (!numbered && tool >= 2 && a.last >= 0) {
                ink(a.image, a.last);
              }
              drawing.current = undefined;
              preview(undefined);
              if (numbered && a.last >= 0 && a.image.every((v, i) => v === d.image[i])) report(true);
              commit(a.image);
            }
          }}
          onLostPointerCapture={() => {
            drawing.current = undefined;
            preview(undefined);
          }}
          onKeyDown={(e) => {
            const k = Math.max(0, cursor),
              dir = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n } as Record<string, number>)[
                e.key
              ];
            if (dir) {
              e.preventDefault();
              select(Math.max(0, Math.min(n * n - 1, k + dir)));
            }
            if (e.code === "Space") {
              e.preventDefault();
              const image = [...d.image];
              ink(image, k);
              commit(image);
            }
          }}
        />
      </div>
      {!numbered && (
        <div className="choices">
          {[Pencil, Eraser, PaintBucket, Pipette].map((Icon, i) => (
            <button
              key={i}
              aria-label={t(
                ...(
                  [
                    ["Tužka", "Pen"],
                    ["Guma", "Erase"],
                    ["Výplň", "Fill"],
                    ["Kapátko", "Picker"],
                  ] as [string, string][]
                )[i],
              )}
              aria-pressed={tool === i}
              onClick={() => set(i)}
            >
              <Icon />
            </button>
          ))}
          <button aria-label={t("Zrcadlit", "Mirror")} aria-pressed={mirror} onClick={() => flip(!mirror)}>
            <FlipHorizontal2 />
          </button>
        </div>
      )}
      <Palette
        color={color}
        pick={(v) => {
          report(false);
          pick(v);
          if (tool === 1 || tool === 3) set(0);
        }}
        t={t}
        n={numbered ? 9 : 24}
      />
      {numbered ? (
        <button
          onClick={() => {
            report(false);
            const same = d.image.findIndex((v, i) => v < 0 && template(i, n, run.level) === color);
            const i = same >= 0 ? same : d.image.indexOf(-1);
            if (i >= 0) {
              pick(template(i, n, run.level));
              select(i);
              scrollMode(false);
              scale(n > 24 ? 4 : 2);
              requestAnimationFrame(() => {
                const box = canvas.current?.parentElement;
                if (box) {
                  box.scrollLeft = (((i % n) + 0.5) * box.scrollWidth) / n - box.clientWidth / 2;
                  box.scrollTop = ((Math.floor(i / n) + 0.5) * box.scrollHeight) / n - box.clientHeight / 2;
                }
              });
            }
          }}
        >
          {miss ? `${t("Hledej číslo ", "Find number ") + (color + 1)} · ` : ""}
          {t("Najít políčko", "Find a cell")} · {d.image.filter((i) => i < 0).length}
        </button>
      ) : (
        <div className="choices">
          {tool !== 0 && (
            <small role="status">
              {t(["", "Guma", "Výplň", "Kapátko"][tool], ["", "Eraser", "Fill", "Picker"][tool])}
            </small>
          )}
          <button className="primary" onClick={() => change({ ...run, end: "saved" })}>
            <Save />
            {t("Uložit dílo", "Save art")}
          </button>
        </div>
      )}
    </>
  );
}
