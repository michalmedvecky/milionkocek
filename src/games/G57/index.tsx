import { Ink } from "../../shared/ink";
import { useEffect, useRef, useState } from "react";
import {
  Undo2,
  Eraser,
  Flag,
  KeyRound,
  BrickWall,
  DoorClosed,
  MoveHorizontal,
  Play,
  ZoomIn,
} from "lucide-react";
import { z } from "zod";
import type { Game, Options, Run } from "../../core/rules";
import { Grid } from "../../shared/grid";
const tile = z.int().min(0).max(6),
  index = z.int().min(0).max(575);
const schema = z.strictObject({
  n: z.int().min(8).max(24),
  map: z.array(tile).max(576),
  tool: tile,
  testing: z.boolean(),
  elapsed: z.number().nonnegative().optional(),
  best: z.int().nonnegative().optional(),
  at: index,
  keys: z.array(index).max(576),
  moves: z.int().nonnegative(),
  proof: z.array(index).max(4096),
  path: z.array(index).max(4096),
  times: z.array(z.int().nonnegative()).max(4),
});
export type Workshop = z.infer<typeof schema>;
const icons = [Eraser, Play, Flag, BrickWall, KeyRound, DoorClosed, MoveHorizontal];
export function design(n: number): Workshop {
  const map = Array(n * n).fill(0);
  map[0] = 1;
  map[n * n - 1] = 2;
  return {
    n,
    map,
    best: undefined,
    testing: false,
    tool: 3,
    at: 0,
    keys: [],
    moves: 0,
    proof: [],
    path: [],
    times: [],
  };
}
export function edit(d: Workshop, i: number) {
  if (d.testing || i < 0 || i >= d.map.length || d.tool === d.map[i]) return;
  if (d.tool === 1 || d.tool === 2) {
    const old = d.map.indexOf(d.tool);
    if (old >= 0) d.map[old] = 0;
  }
  d.map[i] = d.tool;
  d.times = [];
  delete d.best;
  d.proof = [];
  d.path = [];
  d.moves = 0;
  d.keys = [];
}
function reset(d: Workshop) {
  d.elapsed = 0;
  d.at = d.map.indexOf(1);
  d.keys = [];
  d.path = [];
  d.moves = 0;
}
function danger(d: Workshop, i: number, move: number) {
  const neighbor = i % d.n === 0 ? i + 1 : i - 1;
  return (
    (d.map[i] === 6 && (move % 2 === 0 || d.map[i + 1] !== 0 || i % d.n === d.n - 1)) ||
    (move % 2 === 1 && i % d.n > 0 && d.map[neighbor] === 6 && d.map[i] === 0)
  );
}
export function walk(d: Workshop, i: number) {
  const v = d.map[i],
    keys = d.map.filter((x) => x === 4).length;
  if (!d.testing || i < 0 || i >= d.map.length || v === 3 || ((v === 5 || v === 2) && keys > d.keys.length))
    return false;
  if (Math.abs((i % d.n) - (d.at % d.n)) + Math.abs(Math.floor(i / d.n) - Math.floor(d.at / d.n)) > 1)
    return false;
  if (danger(d, i, d.moves + 1) || d.moves >= 4096) {
    reset(d);
    return false;
  }
  if (v === 4 && !d.keys.includes(i)) d.keys.push(i);
  d.at = i;
  d.path.push(i);
  d.moves++;
  if (v === 2) {
    d.proof = d.path.slice();
    d.testing = false;
    return true;
  }
  return false;
}
export function verified(d: Workshop) {
  if (!d.map.includes(1) || !d.map.includes(2) || !d.proof.length) return false;
  const v = { ...d, testing: true };
  reset(v);
  for (const i of d.proof) walk(v, i);
  return !v.testing && v.moves === d.proof.length;
}
function Board({ run, t, change, paused }: Options) {
  const data = run.data as Workshop;
  const history = useRef<Workshop[]>([]);
  const paper = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(false);
  const start = useRef(0),
    time = useRef(data.elapsed ?? 0);
  useEffect(() => {
    if (!data.testing) {
      time.current = 0;
      return;
    }
    if (paused) return;
    start.current = performance.now();
    return () => {
      time.current += performance.now() - start.current;
    };
  }, [data.testing, paused]);
  function update(fn: (d: Workshop, s: Run) => void) {
    const s = structuredClone(run);
    fn(s.data as Workshop, s);
    if (data.testing && (s.data as Workshop).testing)
      (s.data as Workshop).elapsed = time.current + performance.now() - start.current;
    change(s);
  }
  function remember() {
    history.current.push(structuredClone(data));
    if (history.current.length > 24) history.current.shift();
  }
  const [notice, report] = useState("");
  function input(i: number) {
    if (data.testing) {
      const { n, at, map, keys } = data;
      const near =
        i >= 0 &&
        i < map.length &&
        Math.abs((i % n) - (at % n)) + Math.abs(Math.floor(i / n) - Math.floor(at / n)) <= 1;
      report(
        !near
          ? t("Klepni na sousední pole.", "Tap a neighboring tile.")
          : map[i] === 3
            ? t("Tudy cesta nevede. Je tu zeď.", "A wall blocks the way.")
            : [2, 5].includes(map[i]) && keys.length < map.filter((v) => v === 4).length
              ? t("Nejdřív posbírej všechny klíče.", "Collect all keys first.")
              : danger(data, i, data.moves + 1)
                ? t("Hlídka tě chytila. Zpátky na start!", "Caught! Back to the start.")
                : "",
      );
    }
    update((d) => {
      if (!d.testing) edit(d, i);
      else if (walk(d, i)) {
        const previous = Math.min(d.best ?? Infinity, ...d.times);
        if (d.times.length === run.players) d.times = [];
        d.times.push(Math.round(time.current + performance.now() - start.current));
        d.best = Math.min(previous, ...d.times);
      }
    });
  }
  const { n, testing, map, tool, at, times } = data;
  const playable = map.includes(1) && map.includes(2);
  const names = [
    t("Guma", "Erase"),
    t("Start", "Start"),
    t("Cíl", "Goal"),
    t("Stěna", "Wall"),
    t("Klíč", "Key"),
    t("Brána", "Gate"),
    t("Hlídka", "Patrol"),
  ];
  return (
    <>
      {!testing ? (
        <>
          <div className="palette">
            {icons.map((Icon, i) => (
              <button
                key={i}
                aria-pressed={i === tool}
                aria-label={names[i]}
                onClick={() =>
                  update((d) => {
                    d.tool = i;
                  })
                }
              >
                <Icon />
              </button>
            ))}
          </div>
          <label>
            {names[tool]} ·{" "}
            <select
              value={n}
              onChange={(e) => {
                const size = +e.target.value;
                if (confirm(t("Nahradit mřížku novou?", "Replace grid?"))) {
                  remember();
                  update((d) => Object.assign(d, design(size)));
                }
              }}
            >
              {Array.from({ length: 17 }, (_, i) => (
                <option key={i} value={i + 8}>
                  {i + 8} × {i + 8}
                </option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <b>
          {t("Hráč", "Player")} {(times.length % run.players) + 1} · {t("Klíče", "Keys")} {data.keys.length}/
          {map.filter((v) => v === 4).length} · {t("Kroky", "Steps")} {data.moves}
        </b>
      )}
      <div ref={paper} className={`lineWrap${zoom ? " zoom" : ""}`}>
        <Grid
          n={n}
          style="draft"
          press={(i) => {
            if (!testing) remember();
            input(i);
          }}
          drag={
            testing || zoom
              ? undefined
              : (a, i) => {
                  if (i < 0) return;
                  if (a < 0 || (tool !== 3 && tool !== 0)) {
                    input(i);
                    return;
                  }
                  const dx = (i % n) - (a % n),
                    dy = Math.floor(i / n) - Math.floor(a / n),
                    len = Math.max(Math.abs(dx), Math.abs(dy));
                  update((d) => {
                    for (let k = 1; k <= len; k++)
                      edit(d, a + Math.round((k * dx) / len) + n * Math.round((k * dy) / len));
                  });
                }
          }
          label={(i) => `${String(i + 1)} ${map[i] ? names[map[i]] : ""}`}
          render={(i) => {
            const v = map[i];
            const piece =
              testing && at === i
                ? "mourek"
                : danger(data, i, data.moves)
                  ? "watch"
                  : v === 6 || (testing && data.keys.includes(i))
                    ? null
                    : ["", "perch", "flag1", "wall", "room30", "gate"][v];
            return piece ? (
              <Ink name={piece} />
            ) : testing && danger(data, i, data.moves + 1) ? (
              <b style={{ color: "#a52e22" }}>!</b>
            ) : null;
          }}
        />
      </div>
      {testing && (
        <div className="choices">
          {[-1, -n, 0, n, 1].map((x, i) => (
            <button key={i} onClick={() => input(at + x)}>
              {["←", "↑", "·", "↓", "→"][i]}
            </button>
          ))}
        </div>
      )}
      <div className="choices">
        {!testing && (
          <button
            aria-label={t("Vrátit úpravu", "Undo edit")}
            disabled={!history.current.length}
            onClick={() => {
              const prev = history.current.pop();
              if (prev) change({ ...run, data: { ...prev, tool } });
            }}
          >
            <Undo2 />
          </button>
        )}
        <button
          aria-pressed={zoom}
          aria-label={t("Přiblížit", "Zoom")}
          onClick={() => {
            setZoom(!zoom);
            requestAnimationFrame(() => {
              const el = paper.current;
              if (el && !zoom) {
                el.scrollLeft = el.scrollWidth * (testing ? ((at % n) + 0.5) / n : 0.5) - el.clientWidth / 2;
                el.scrollTop =
                  el.scrollHeight * (testing ? (Math.floor(at / n) + 0.5) / n : 0.5) - el.clientHeight / 2;
              }
            });
          }}
        >
          <ZoomIn />
        </button>
        <button
          disabled={!playable}
          onClick={() =>
            update((d) => {
              reset(d);
              report("");
              d.testing = !testing;
            })
          }
        >
          {testing ? t("Stavět", "Build") : t("Vyzkoušet", "Test")}
        </button>
        {!testing && (
          <button
            disabled={!data.proof.length}
            onClick={() =>
              update((d, s) => {
                if (verified(d)) {
                  reset(d);
                  s.end = "saved";
                }
              })
            }
          >
            {t("Do galerie", "Publish")}
          </button>
        )}
      </div>
      {!playable && <p>{t("Doplň start a cíl.", "Place start and finish.")}</p>}
      {!testing && times.length > 0 && (
        <b>
          {data.best !== undefined && data.best < Math.min(...times) && (
            <>
              {t("Rekord", "Best")} {(data.best / 1000).toFixed(2)} s ·{" "}
            </>
          )}
          {times
            .map(
              (ms, i) => `${(Math.min(...times) === ms ? "★ " : "") + (i + 1)} · ${(ms / 1000).toFixed(2)} s`,
            )
            .join(" / ")}
        </b>
      )}
      <small>
        {!testing
          ? data.proof.length
            ? t("Trasa je průchozí. Můžeš ji uložit.", "Route complete. You can save it.")
            : t(
                [
                  "Přejeď po tom, co chceš smazat.",
                  "Klepni tam, kde máš začít.",
                  "Klepni tam, kde má být cíl.",
                  "Táhni prstem a postav zeď. Pak zkus trať projít.",
                  "Před cílem musíš sebrat každý klíč.",
                  "Brána se otevře, až máš všechny klíče.",
                  "Hlídka chodí na políčko vpravo a zpět.",
                ][tool],
                [
                  "Drag to erase.",
                  "Tap to place the start.",
                  "Tap to place the goal.",
                  "Drag to build a wall, then test the track.",
                  "Collect every key before finishing.",
                  "All keys open the gate.",
                  "Patrols step right and back.",
                ][tool],
              )
          : notice ||
            (!map.includes(6)
              ? t("Klepej na sousední políčka až k vlajce.", "Tap adjacent squares to reach the flag.")
              : t(
                  "Vykřičník značí příští krok hlídky. Tečkou počkáš.",
                  "An exclamation mark shows the next patrol step. Tap the dot to wait.",
                ))}
      </small>
    </>
  );
}
export const editor: Game = {
  id: "G57",
  cats: [4, 7, 2],
  max: 4,
  creative: true,
  title: ["Stavitel tratí", "Trail Studio"],
  goal: [
    "Postav vlastní trať a dojdi od startu k vlajce. Pak ji můžeš uložit do galerie.",
    "Build and complete a trail. Save a verified copy to the gallery and race the clock.",
  ],
  variants: [
    ["8 × 8", "8 × 8"],
    ["12 × 12", "12 × 12"],
    ["24 × 24", "24 × 24"],
  ],
  hint: [
    "Vyber stěnu a kresli prstem. Vlož start a cíl. Klepni na Vyzkoušet a projdi trať se všemi klíči.",
    "Drag to build. Collect keys and reach the flag in test mode.",
  ],
  easy: ["Stavíš na malé ploše.", "Small studio."],
  hard: ["Máš víc místa na delší trať.", "Large studio."],
  init: (s) => design([8, 12, 24][s.mode]),
  valid: (x, s) => {
    const a = schema.safeParse(x);
    if (!a.success) return false;
    const d = a.data;
    return (
      d.map.length === d.n * d.n &&
      d.at < d.map.length &&
      d.times.length <= s.players &&
      d.map.filter((i) => i === 1).length <= 1 &&
      d.map.filter((i) => i === 2).length <= 1 &&
      (!d.testing || (d.map.includes(1) && d.map.includes(2))) &&
      (!d.proof.length || verified(d))
    );
  },
  Board,
};
