import { Ink } from "../../shared/ink";
import { useEffect, useState } from "react";
import { z } from "zod";
import { random, type Game, type Run, type Options } from "../../core/rules";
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
  if (s.end || d.deploy || p.shots.includes(i)) return s;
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
function Board({ run, t, paused, change }: Options) {
  const [hover, look] = useState(-1);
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
      hide(run.players > 1);
      pick(-1);
      return;
    }
    if (!bot) return;
    const timer = setTimeout(() => {
      const choices = Array.from({ length: 64 }, (_, i) => i).filter((i) => !p.shots.includes(i));
      const known = p.shots.filter((i) => enemy.ships.flat().includes(i));
      const near = choices.filter((i) =>
        known.some(
          (h) => Math.abs((i % 8) - (h % 8)) + Math.abs(Math.floor(i / 8) - Math.floor(h / 8)) === 1,
        ),
      );
      const pool = run.mode !== 0 && near.length ? near : choices;
      const next = structuredClone(run);
      change(shot(next, pool[random(next, pool.length)]));
    }, 600);
    return () => clearTimeout(timer);
  }, [bot, paused, change, run, enemy, p]);
  if (hidden)
    return (
      <>
        <h2>
          {t("Předej hráči ", "Pass to player ")}
          {k + 1}
        </h2>
        <button className="primary" onClick={() => hide(false)}>
          {t("Odkrýt", "Reveal")}
        </button>
      </>
    );
  if (bot) return <p>{t("Soupeř míří…", "Opponent aiming…")}</p>;
  function pass(next: Run) {
    pick(-1);
    hide(run.players > 1);
    change(next);
  }
  function place(i: number) {
    if (!d.deploy) {
      if (!p.shots.includes(i)) pick(i);
      return;
    }
    const path = lay(p.ships, i, vertical);
    if (!path.length) return;
    const next = structuredClone(run);
    (next.data as Sea).p[k].ships.push(path);
    change(next);
  }
  return (
    <>
      <p>
        {t("Hráč ", "Player ")}
        {k + 1} ·{" "}
        {d.deploy ? t("Délka ", "Length ") + (lengths[p.ships.length] ?? "✓") : d.results.join(" – ")}
      </p>
      <Grid
        n={8}
        style="sea"
        label={(i) => String(i + 1)}
        press={place}
        preview={look}
        render={(i) => {
          if (d.deploy) {
            if (p.ships.flat().includes(i)) return <Ink name="steamer" />;
            if (hover >= 0 && lay(p.ships, hover, vertical).includes(i)) return <b className="fleetHint" />;
            return i === hover ? "×" : "";
          }
          if (selected === i) return <b className="crosshair">⊕</b>;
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
            <button aria-label={t("Otočit loď", "Rotate ship")} onClick={() => rotate(!vertical)}>
              {vertical ? "↕" : "↔"}
            </button>
            <button
              onClick={() => {
                const s = structuredClone(run);
                (s.data as Sea).p[k].ships = auto(s);
                change(s);
              }}
            >
              {t("Rozmístit", "Auto")}
            </button>
            <button
              onClick={() => {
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
                const s = structuredClone(run);
                (s.data as Sea).p[k].ships.pop();
                change(s);
              }}
            >
              ↶
            </button>
          </div>
          <button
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
        <button className="primary" disabled={selected < 0} onClick={() => pass(shot(run, selected))}>
          {t("Vystřelit", "Fire")}
        </button>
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
    "Potop čtyři lodě protivníka. Po každé střele se střídáte.",
    "Sink four enemy ships. Alternate after each shot.",
  ],
  hint: [
    "Zvol směr a první pole lodi. Při střelbě vyber cíl a potvrď.",
    "Choose orientation and bow. Select and confirm each shot.",
  ],
  easy: ["Bot střílí náhodně.", "Random bot shots."],
  hard: ["Bot hledá sousední části lodi.", "Bot follows up on hits."],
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
