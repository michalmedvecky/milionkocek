import { Ink } from "../../shared/ink";
import { useRef, useState, useCallback } from "react";
import { RotateCw, Layers, Trash2 } from "lucide-react";
import { z } from "zod";
import type { Game, Options } from "../../core/rules";
const icons = Array.from({ length: 36 }, (_, i) => `room${i}`);
const combos = [
  [15, 10],
  [15, 11],
  [17, 5],
  [17, 2],
  [23, 3],
  [30, 31],
  [12, 13],
  [25, 26],
  [28, 14],
  [19, 20],
];
const item = z.strictObject({
  kind: z.int().min(0).max(35),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  angle: z.int(),
  active: z.boolean(),
});
const schema = z.strictObject({ items: z.array(item).max(100), player: z.int().min(1).max(2) });
type Scene = z.infer<typeof schema>;
const make = (kind: number, x: number, y: number) => ({ kind, x, y, angle: 0, active: false });
function Board({ run, t, change }: Options) {
  const showRain = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el || run.steps || run.mode !== 1) return;
      const rain = el.children[15];
      el.scrollLeft +=
        rain.getBoundingClientRect().left -
        el.getBoundingClientRect().left -
        (el.clientWidth - rain.clientWidth) / 2;
    },
    [run.mode, run.steps],
  );
  const start = useRef([0, 0]);
  const labels = t(
    "Kočka,Pes,Králík,Pták,Ryba,Želva,Postel,Lampa,Křeslo,Stůl,Slunečnice,Květina,Štětec,Kniha,Slunce,Déšť,Strom,Jablko,Hodiny,Nota,Zvonek,Ovladač,Pití,Třešně,Zmrzlina,Dort,Dárek,Srdce,Hvězda,Foťák,Klíč,Dveře,Tričko,Klobouk,Batoh,Brýle",
    "Cat,Dog,Rabbit,Bird,Fish,Turtle,Bed,Lamp,Chair,Table,Sunflower,Flower,Brush,Book,Sun,Rain,Tree,Apple,Clock,Note,Bell,Gamepad,Drink,Cherries,Ice cream,Cake,Gift,Heart,Star,Camera,Key,Door,Shirt,Hat,Backpack,Glasses",
  ).split(",");
  const d = run.data as Scene,
    [selected, pick] = useState(-1),
    [ghost, preview] = useState<number[]>();
  const chosen = d.items[selected];
  const pair = combos.find(([a, b]) => chosen?.kind === a && d.items.some((v) => v.kind === b));
  const partner =
    ghost &&
    d.items.findIndex(
      (q) =>
        Math.hypot(q.x - ghost[0], q.y - ghost[1]) < 13 &&
        combos.some(([a, b]) => d.items[selected]?.kind === a && q.kind === b),
    );
  function edit(fn: (draft: Scene) => void) {
    const draft = structuredClone(d);
    fn(draft);
    change({ ...run, data: draft, steps: run.steps + 1 });
  }
  function at(e: React.PointerEvent<HTMLButtonElement>) {
    const b = (e.currentTarget.parentElement ?? e.currentTarget).getBoundingClientRect();
    const v = d.items[selected];
    if (!v) return [50, 45];
    return [
      Math.max(
        2600 / b.width,
        Math.min(100 - 2600 / b.width, v.x + (100 * (e.clientX - start.current[0])) / b.width),
      ),
      Math.max(
        2600 / b.height,
        Math.min(100 - 2600 / b.height, v.y + (100 * (e.clientY - start.current[1])) / b.height),
      ),
    ];
  }
  return (
    <>
      <p>
        {partner !== undefined && partner >= 0
          ? `${labels[d.items[selected].kind]} + ${labels[d.items[partner].kind]}`
          : chosen
            ? pair
              ? `${labels[chosen.kind]} → ${labels[pair[1]]}`
              : `${labels[chosen.kind]} · ${t("Přetáhni mě", "Drag me")}`
            : d.items.length === 100
              ? t("Pokoj je plný", "Room full")
              : !run.steps && run.mode === 1
                ? t("Přidej déšť a přetáhni ho na slunečnici.", "Add rain and drag it onto the sunflower.")
                : t("Přidej předmět z nabídky", "Add an item below")}
      </p>
      <div className="house">
        {d.items.map((v, i) => {
          return (
            <button
              key={i}
              aria-label={labels[v.kind]}
              aria-pressed={i === selected}
              data-active={v.active}
              style={{
                left: `${(i === selected && ghost?.[0]) || v.x}%`,
                top: `${(i === selected && ghost?.[1]) || v.y}%`,
                transform: `translate(-50%,-50%) rotate(${v.angle}deg)`,
                zIndex: i === selected && ghost ? 1 : 0,
                outline: i === partner ? "4px dashed #efb73b" : undefined,
              }}
              onPointerDown={(e) => {
                if (!e.isPrimary) return;
                start.current = [e.clientX, e.clientY];
                pick(i);
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (
                  e.isPrimary &&
                  selected === i &&
                  e.buttons &&
                  Math.hypot(e.clientX - start.current[0], e.clientY - start.current[1]) >= 6
                )
                  preview(at(e));
              }}
              onLostPointerCapture={() => preview(undefined)}
              onPointerUp={(e) => {
                if (!e.isPrimary || selected !== i) return;
                const box = e.currentTarget.parentElement?.getBoundingClientRect();
                if (
                  box &&
                  (e.clientX < box.left ||
                    e.clientY < box.top ||
                    e.clientX > box.right ||
                    e.clientY > box.bottom)
                ) {
                  preview(undefined);
                  return;
                }
                const [x, y] = ghost ? at(e) : [v.x, v.y];
                edit((a) => {
                  const target = a.items[i];
                  if (!ghost) target.active = !target.active;
                  else {
                    target.x = x;
                    target.y = y;
                  }
                  for (const q of a.items)
                    if (
                      Math.hypot(q.x - x, q.y - y) < 13 &&
                      combos.some(([a, b]) => v.kind === a && q.kind === b)
                    ) {
                      q.active = true;
                      target.active = true;
                    }
                });
                preview(undefined);
              }}
              onClick={(e) => {
                if (!e.detail) {
                  pick(i);
                  edit((a) => {
                    a.items[i].active = !v.active;
                  });
                }
              }}
            >
              <Ink name={icons[v.kind]} />
            </button>
          );
        })}
      </div>
      <div className="palette" ref={showRain}>
        {icons.map((Icon, i) => (
          <button
            key={i}
            disabled={d.items.length >= 100}
            aria-label={t("Přidat ", "Add ") + labels[i]}
            style={!run.steps && run.mode === 1 && i === 15 ? { background: "#ffdf75" } : undefined}
            onClick={() => {
              pick(d.items.length);
              edit((a) => {
                const spots = [
                  [50, 45],
                  [28, 55],
                  [72, 55],
                  [50, 70],
                  [25, 24],
                  [75, 24],
                ];
                const [x, y] =
                  spots.find(([x, y]) => a.items.every((v) => Math.hypot(v.x - x, v.y - y) > 15)) ??
                  spots[a.items.length % spots.length];
                a.items.push(make(i, x, y));
              });
            }}
          >
            <Ink name={Icon} size={37} />
          </button>
        ))}
      </div>
      <div className="choices">
        <button
          disabled={selected < 0}
          aria-label={t("Otočit", "Rotate")}
          onClick={() =>
            edit((a) => {
              a.items[selected].angle += 30;
            })
          }
        >
          <RotateCw />
        </button>
        <button
          disabled={selected < 0}
          aria-label={t("Dopředu", "Bring forward")}
          onClick={() => {
            edit((a) => {
              a.items.push(...a.items.splice(selected, 1));
            });
            pick(d.items.length - 1);
          }}
        >
          <Layers />
        </button>
        <button
          disabled={selected < 0}
          aria-label={t("Odebrat", "Remove")}
          onClick={() => {
            edit((a) => a.items.splice(selected, 1));
            pick(-1);
          }}
        >
          <Trash2 />
        </button>
        {run.players === 2 && (
          <button
            onClick={() =>
              edit((a) => {
                a.player = 3 - a.player;
              })
            }
          >
            {t("Předat", "Pass")} · {d.player}
          </button>
        )}
      </div>
      <button className="primary" onClick={() => change({ ...run, end: "saved" })}>
        {t("Uložit scénu", "Save scene")}
      </button>
    </>
  );
}
export const house: Game = {
  id: "G43",
  title: ["Dům příběhů", "Story House"],
  cats: [7, 8],
  max: 2,
  creative: true,
  variants: [
    ["Odpoledne", "Afternoon"],
    ["Doma", "Home"],
    ["Prázdný", "Empty"],
  ],
  goal: [
    "Zařiď tři pokoje a vymysli, co se v nich přihodí.",
    "Decorate three rooms and tell your own story.",
  ],
  hint: [
    "Klepni na předmět v nabídce a přetáhni ho k jinému. Zkus, co udělá déšť s květinou.",
    "Tap to add and drag things together. Try a cloud on a flower.",
  ],
  easy: ["Začneš na pikniku s kamarády.", "A picnic with friends."],
  hard: ["Všechny tři pokoje čekají, až je zařídíš.", "Empty rooms."],
  init: (s) => ({
    player: 1,
    items: (s.mode === 2 ? [] : s.mode ? [0, 7, 6, 1, 8, 10] : [2, 17, 5, 25, 26, 14]).map((v, i) =>
      make(v, 13 + (i % 3) * 35, 31 + Math.floor(i / 3) * 51),
    ),
  }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
