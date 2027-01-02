import { Ink } from "../../shared/ink";
import { useRef } from "react";
import { z } from "zod";
import type { Game, Options } from "../../core/rules";
import { palette } from "../../shared/pixels";
const schema = z.strictObject({
  toy: z.int().min(0).max(4),
  bubbles: z.array(z.int()).max(36),
  spin: z.number(),
  switches: z.array(z.int()).max(36),
  stones: z.array(z.tuple([z.number(), z.number()])).length(6),
  waves: z.array(z.tuple([z.number(), z.number()])).max(16),
});
type Toys = z.infer<typeof schema>;
const fresh = (): Toys => ({
  toy: 0,
  bubbles: [],
  spin: 0,
  switches: [],
  stones: Array.from({ length: 6 }, (_, i) => [20 + i * 11, 30 + (i % 3) * 20]),
  waves: [],
});
function Board({ run, t, change, paused }: Options) {
  const d = run.data as Toys,
    n = [4, 5, 6][run.mode],
    held = useRef(new Map<number, number>());
  const swipe = useRef<{ x: number; y: number; at: number } | undefined>(undefined);
  const popped = useRef(new Set<number>());
  const current = useRef(d);
  current.current = d;
  function edit(fn: (v: Toys) => void, i = 0) {
    if (paused) return;
    const v = structuredClone(current.current);
    fn(v);
    current.current = v;
    change({ ...run, data: v, steps: run.steps + 1 }, i + v.toy * 2);
  }
  const names = t("Bubliny,Setrvačník,Přepínače,Kameny,Voda", "Bubbles,Spinner,Switches,Stones,Water").split(
    ",",
  );
  function ripple(e: React.PointerEvent<HTMLDivElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - b.left) * 100) / b.width,
      y = ((e.clientY - b.top) * 100) / b.height;
    if (x < 0 || y < 0 || x > 100 || y > 100) return;
    const last = current.current.waves.at(-1);
    if (e.type === "pointermove" && last && Math.hypot(x - last[0], y - last[1]) < 7) return;
    edit((v) => {
      v.waves.push([x, y]);
      if (v.waves.length > 16) v.waves.shift();
    });
  }
  const mode = d.toy === 0 ? "bubbles" : "switches";
  return (
    <>
      <div className="palette">
        {names.map((name, i) => (
          <button
            key={i}
            aria-pressed={i === d.toy}
            onClick={() =>
              edit((v) => {
                v.toy = i;
              })
            }
          >
            {name}
          </button>
        ))}
      </div>
      <div
        className="toys"
        data-kind={d.toy}
        onPointerMove={(e) => {
          if (d.toy === 4 && e.currentTarget.hasPointerCapture(e.pointerId)) return ripple(e);
          if (d.toy !== 0 || !e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const b = document.elementFromPoint(e.clientX, e.clientY);
          if (!(b instanceof HTMLButtonElement) || !b.dataset.pop || !e.currentTarget.contains(b)) return;
          const i = Number(b.dataset.pop);
          if (popped.current.has(i)) return;
          popped.current.add(i);
          edit((v) => {
            if (!v.bubbles.includes(i)) v.bubbles.push(i);
          }, i % n);
        }}
        key={d.toy}
        style={{ gridTemplateColumns: `repeat(${n},1fr)` }}
        onPointerDown={(e) => {
          if (d.toy === 0 && e.isPrimary) {
            popped.current.clear();
            const b = e.target as HTMLButtonElement;
            if (b.dataset.pop) popped.current.add(Number(b.dataset.pop));
            e.currentTarget.setPointerCapture(e.pointerId);
            return;
          }
          if (d.toy === 4) {
            e.currentTarget.setPointerCapture(e.pointerId);
            ripple(e);
          }
        }}
      >
        {(d.toy === 2 || d.toy === 0) &&
          Array.from({ length: n * n }, (_, i) => (
            <button
              key={i}
              aria-label={String(i + 1)}
              data-pop={i}
              className={d.toy === 0 ? "pop" : "flip"}
              aria-pressed={d[mode].includes(i)}
              style={{ background: palette[2 + Math.floor(i / n)] }}
              onPointerDown={() =>
                edit((v) => {
                  v[mode] = v[mode].includes(i) ? v[mode].filter((k) => k !== i) : [...v[mode], i];
                }, i % n)
              }
              onClick={(e) => {
                if (!e.detail)
                  edit((v) => {
                    v[mode] = v[mode].includes(i) ? v[mode].filter((k) => k !== i) : [...v[mode], i];
                  });
              }}
            />
          ))}
        {d.toy === 1 && (
          <button
            aria-label={names[1]}
            className="spinner"
            style={{ transform: `rotate(${d.spin}deg)` }}
            onPointerDown={(e) => {
              if (!e.isPrimary) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              swipe.current = { x: e.clientX, y: e.clientY, at: e.timeStamp };
            }}
            onLostPointerCapture={() => {
              swipe.current = undefined;
            }}
            onPointerUp={(e) => {
              const a = swipe.current;
              if (!a || !e.isPrimary) return;
              swipe.current = undefined;
              const dx = e.clientX - a.x,
                dy = e.clientY - a.y;
              const speed = Math.hypot(dx, dy) / Math.max(30, e.timeStamp - a.at);
              const turns = Math.hypot(dx, dy) < 10 ? 3 + run.mode : Math.min(8, 1 + Math.round(speed * 3));
              const dir = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy);
              edit((v) => {
                v.spin += 360 * turns * (dir || 1);
              });
            }}
            onClick={(e) => {
              if (!e.detail)
                edit((v) => {
                  v.spin += 1080 + run.mode * 360;
                });
            }}
          >
            <Ink name="gear" />
          </button>
        )}
        {d.toy === 3 &&
          d.stones.map(([x, y], i) => (
            <button
              key={i}
              className="stone"
              aria-label={String(i + 1)}
              style={{ left: `${x}%`, top: `${y}%`, background: palette[3 + i] }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                held.current.set(e.pointerId, i);
              }}
              onPointerMove={(e) => {
                if (!held.current.has(e.pointerId)) return;
                const b = (e.currentTarget.parentElement ?? e.currentTarget).getBoundingClientRect();
                edit((v) => {
                  v.stones[i] = [
                    Math.min(92, Math.max(8, Math.round(((e.clientX - b.left) * 100) / b.width))),
                    Math.min(92, Math.max(8, Math.round(((e.clientY - b.top) * 100) / b.height))),
                  ];
                });
              }}
              onLostPointerCapture={(e) => held.current.delete(e.pointerId)}
            />
          ))}
        {d.toy === 4 &&
          d.waves.map(([x, y], i) => (
            <span key={`${x}-${y}-${i}`} className="ripple" style={{ left: `${x}%`, top: `${y}%` }} />
          ))}
      </div>
      <button
        onClick={() =>
          edit((v) => {
            const init = fresh();
            if (v.toy === 0 || v.toy === 2) v[mode] = [];
            if (v.toy === 1) v.spin = 0;
            if (v.toy === 3) v.stones = init.stones;
            if (v.toy === 4) v.waves = [];
          })
        }
      >
        {d.bubbles.length === n * n && d.toy === 0
          ? t("Otočit", "Turn over")
          : d.toy === 0
            ? `${t("Obnovit", "Reset")} · ${d.bubbles.length}/${n * n}`
            : t("Obnovit hračku", "Reset toy")}
      </button>
      <button onClick={() => change({ ...run, end: "done" })}>{t("Dokončit", "Finish")}</button>
    </>
  );
}
export const toys: Game = {
  id: "G46",
  title: ["Hravá dílna", "Toy Box"],
  cats: [5, 4],
  variants: [
    ["Velké", "Large"],
    ["Střední", "Medium"],
    ["Malé", "Small"],
  ],
  max: 2,
  goal: [
    "Vyzkoušej pět hraček. Tady můžeš jen tak objevovat, co která umí.",
    "Explore five toys at your own pace.",
  ],
  hint: [
    "Klepej na bubliny a přepínače. Zkus prstem posunout kámen, roztočit kolo nebo rozvlnit vodu.",
    "Pop bubbles, flip switches, drag stones, spin and ripple the water.",
  ],
  easy: ["Bubliny jsou větší.", "Larger bubbles."],
  hard: ["Bubliny jsou menší.", "Smaller bubbles."],
  init: fresh,
  valid: (d) => schema.safeParse(d).success,
  Board,
};
