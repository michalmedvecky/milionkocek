import { Ink } from "../../shared/ink";
import { useEffect, useState } from "react";
import { z } from "zod";
import { playerNumber, random, type Game, type Run, type Options } from "../../core/rules";
import { Grid } from "../../shared/grid";
const ship = z.array(z.int().min(0).max(63)).min(2).max(4);
const side = z.strictObject({ ships: z.array(ship).max(4), shots: z.array(z.int().min(0).max(63)).max(64) });
const schema = z.strictObject({
  p: z.array(side).length(2),
  turn: z.literal([0, 1]),
  deploy: z.boolean(),
  results: z.array(z.int()).length(2),
});
export type Sea = z.infer<typeof schema>;
const lengths = [4, 3, 3, 2];
export function lay(ships: number[][], i: number, vertical: boolean) {
  const n = lengths[ships.length];
  if (!n || (!vertical && (i % 8) + n > 8)) return [];
  const path = Array.from({ length: n }, (_, k) => i + (vertical ? 8 : 1) * k);
  return path.some((v) => v >= 64 || ships.flat().includes(v)) ? [] : path;
}
function auto(s: Run) {
  const ships: number[][] = [];
  for (const _ of lengths) {
    const choices = Array.from({ length: 128 }, (_, i) => lay(ships, i % 64, i >= 64)).filter(
      (p) => p.length,
    );
    ships.push(choices[random(s, choices.length)]);
  }
  return ships;
}
export function shot(s: Run, i: number) {
  const next = structuredClone(s),
    d = next.data as Sea,
    p = d.p[d.turn];
  if (!Number.isInteger(i) || i < 0 || i >= 64 || s.end || d.deploy || p.shots.includes(i)) return s;
  p.shots.push(i);
  next.steps++;
  if (d.p[1 - d.turn].ships.flat().includes(i)) d.results[d.turn]++;
  next.score = d.results[0];
  if (d.results[d.turn] === 12) {
    next.end = d.turn === 1 && s.players === 1 ? "loss" : "win";
    next.winner = d.results.join(" – ");
  } else d.turn = d.turn === 1 ? 0 : 1;
  return next;
}
// The bot receives only the outcomes visible on the firing grid.
export function aim(s: Run, shots: number[], hits: number[], sunk: number[][]) {
  const remaining = lengths.slice();
  for (const ship of sunk) {
    const j = remaining.indexOf(ship.length);
    if (j >= 0) remaining.splice(j, 1);
  }
  const marked = new Set(shots),
    destroyed = new Set(sunk.flat());
  const active = new Set(hits.filter((i) => !destroyed.has(i)));
  const cells = Array.from({ length: 64 }, (_, i) => i);
  const free = cells.filter((i) => !marked.has(i));
  if (s.mode === 0) return free[random(s, free.length)];
  if (s.mode === 1) {
    const adjacent = free.filter((i) =>
      [...active].some(
        (j) => Math.abs((i % 8) - (j % 8)) + Math.abs(Math.floor(i / 8) - Math.floor(j / 8)) === 1,
      ),
    );
    const options = adjacent.length ? adjacent : free;
    return options[random(s, options.length)];
  }
  // Count placements still consistent with misses and revealed hulls.
  // Prioritise finishing a line of hits over searching empty water.
  const heat = cells.map(() => 0);
  for (const length of remaining)
    for (const start of cells)
      for (const delta of [1, 8]) {
        if (delta === 1 && (start % 8) + length > 8) continue;
        const path = Array.from({ length }, (_, i) => start + i * delta);
        if (path.some((i) => i > 63 || (marked.has(i) && !active.has(i)))) continue;
        const weight = 40 ** path.filter((i) => active.has(i)).length;
        for (const i of path) heat[i] += weight;
      }
  const best = Math.max(...free.map((i) => heat[i]));
  const pool = free.filter((i) => heat[i] === best);
  return pool[random(s, pool.length)];
}

function Board({ run, t, paused, change }: Options) {
  const [warning, warn] = useState("");
  const [hover, look] = useState(-1);
  const [defending, defend] = useState(false);
  const d = run.data as Sea,
    k = d.turn,
    p = d.p[k],
    enemy = d.p[1 - k],
    bot = k >= run.players;
  const [hidden, hide] = useState(run.players > 1),
    [vertical, rotate] = useState(false),
    [selected, pick] = useState(-1);
  useEffect(() => {
    if (paused) {
      defend(false);
      hide(run.players > 1);
      pick(-1);
      return;
    }
    if (!bot || run.end) return;
    const timer = setTimeout(() => {
      const hits = p.shots.filter((i) => enemy.ships.some((ship) => ship.includes(i)));
      const sunk = enemy.ships.filter((ship) => ship.every((i) => p.shots.includes(i)));
      const next = structuredClone(run);
      change(shot(next, aim(next, p.shots, hits, sunk)));
    }, 600);
    return () => clearTimeout(timer);
  }, [bot, paused, change, run, enemy, p]);
  if (hidden)
    return (
      <>
        <h2>
          {t("Předej hráči ", "Pass to player ")}
          {playerNumber(run, k)}
        </h2>
        <button className="primary" onClick={() => hide(false)}>
          {t("Odkrýt", "Reveal")}
        </button>
      </>
    );
  if (bot) return <p>{t("Soupeř míří…", "Opponent aiming…")}</p>;
  function pass(next: Run) {
    warn("");
    pick(-1);
    hide(run.players > 1);
    change(next);
  }
  function place(i: number) {
    if (defending) return;
    warn("");
    if (!d.deploy) {
      if (p.shots.includes(i)) warn(t("Sem už jsi střílel.", "Already fired here."));
      pick(p.shots.includes(i) ? -1 : i);
      return;
    }
    const path = lay(p.ships, i, vertical);
    if (!path.length)
      return warn(
        p.ships.length === 4
          ? t("Potvrď flotilu.", "Confirm your fleet.")
          : t("Sem se loď nevejde. Zkus ji otočit.", "No room. Try rotating."),
      );
    const next = structuredClone(run);
    (next.data as Sea).p[k].ships.push(path);
    change(next);
  }
  const target = hover >= 0 ? hover : selected;
  return (
    <>
      <p aria-live="polite">
        {warning || (
          <>
            {" "}
            {t("Hráč ", "Player ")}
            {playerNumber(run, k)} ·{" "}
            {d.deploy ? (
              `${t("Délka ", "Length ") + (lengths[p.ships.length] ?? "✓")} · ${p.ships.length}/4`
            ) : (
              <>
                {d.results.join(" – ")} · {t("Potopeno", "Sunk")}{" "}
                {enemy.ships.filter((ship) => ship.every((i) => p.shots.includes(i))).length}/4
              </>
            )}
            {!d.deploy &&
              !defending &&
              target >= 0 &&
              ` · ${String.fromCharCode(65 + (target % 8))}${1 + Math.floor(target / 8)}`}{" "}
          </>
        )}
      </p>
      <Grid
        n={8}
        style="sea"
        label={(i) => {
          const fleet = defending ? p.ships : enemy.ships;
          const fired = (defending ? enemy : p).shots;
          const hit = fleet.some((ship) => ship.includes(i));
          if (d.deploy) return String(i + 1);
          const result = fired.includes(i)
            ? hit
              ? t("Zásah", "Hit")
              : t("Voda", "Miss")
            : defending && hit
              ? t("Loď", "Ship")
              : t("Neznámé", "Unknown");
          return `${String.fromCharCode(65 + (i % 8))}${1 + Math.floor(i / 8)} · ${result}`;
        }}
        press={place}
        preview={look}
        render={(i) => {
          if (d.deploy) {
            if (p.ships.flat().includes(i)) return <Ink name="steamer" />;
            if (hover >= 0 && lay(p.ships, hover, vertical).includes(i)) return <b className="fleetHint" />;
            return i === hover ? "×" : "";
          }
          if (defending) {
            const ship = p.ships.some((path) => path.includes(i));
            if (enemy.shots.includes(i)) return ship ? <Ink name="cross" /> : "·";
            return ship ? <Ink name="steamer" /> : "";
          }
          if (target === i && !p.shots.includes(i)) return <b className="crosshair">⊕</b>;
          if (!p.shots.includes(i)) return "";
          const ship = enemy.ships.find((a) => a.includes(i));
          return ship ? (
            ship.every((v) => p.shots.includes(v)) ? (
              <Ink name="steamer" />
            ) : (
              <Ink name="cross" />
            )
          ) : (
            "·"
          );
        }}
      />
      {d.deploy ? (
        <>
          <div className="choices">
            <button
              aria-label={t("Otočit loď", "Rotate ship")}
              onClick={() => {
                warn("");
                rotate(!vertical);
              }}
            >
              {vertical ? "↕" : "↔"}
            </button>
            <button
              onClick={() => {
                warn("");
                const s = structuredClone(run);
                (s.data as Sea).p[k].ships = auto(s);
                change(s);
              }}
            >
              {t("Rozmístit", "Auto")}
            </button>
            <button
              onClick={() => {
                warn("");
                const s = structuredClone(run);
                (s.data as Sea).p[k].ships = [];
                change(s);
              }}
            >
              {t("Vymazat", "Clear")}
            </button>
            <button
              disabled={!p.ships.length}
              aria-label={t("Vrátit loď", "Undo ship")}
              onClick={() => {
                warn("");
                const s = structuredClone(run);
                (s.data as Sea).p[k].ships.pop();
                change(s);
              }}
            >
              ↶
            </button>
          </div>
          <button
            className={p.ships.length === 4 ? "primary" : ""}
            disabled={p.ships.length !== 4}
            onClick={() => {
              const next = structuredClone(run),
                z = next.data as Sea;
              if (k === 0 && run.players === 2) z.turn = 1;
              else {
                z.turn = 0;
                z.deploy = false;
              }
              pass(next);
            }}
          >
            {t("Potvrdit flotilu", "Confirm fleet")}
          </button>
        </>
      ) : (
        <div className="choices">
          <button
            aria-pressed={defending}
            onClick={() => {
              warn("");
              defend(!defending);
            }}
          >
            {defending ? t("Zpět k cíli", "Back to target") : t("Moje lodě", "My ships")}
          </button>
          <button
            className="primary"
            disabled={defending || selected < 0}
            onClick={() => pass(shot(run, selected))}
          >
            {t("Vystřelit", "Fire")}
          </button>
        </div>
      )}
    </>
  );
}
export const ships: Game = {
  id: "G28",
  title: ["Tichá flotila", "Quiet Fleet"],
  cats: [4, 6],
  max: 2,
  goal: [
    "Potop všechny čtyři soupeřovy lodě dřív, než on potopí tvoje.",
    "Sink four enemy ships. Alternate after each shot.",
  ],
  hint: [
    "Klepni na Rozmístit a potvrď flotilu. Pak vyber políčko na soupeřově moři a klepni na Vystřelit.",
    "Choose orientation and bow. Select and confirm each shot.",
  ],
  easy: ["Soupeř střílí naslepo.", "Random bot shots."],
  hard: [
    "Soupeř počítá, kam se tvoje lodě ještě vejdou.",
    "The bot checks where the remaining ships can still fit.",
  ],
  init: (s) => ({
    p: [
      { ships: [], shots: [] },
      { ships: s.players === 1 ? auto(s) : [], shots: [] },
    ],
    turn: 0,
    deploy: true,
    results: [0, 0],
  }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
