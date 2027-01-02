import { Ink } from "../../shared/ink";
import { useState } from "react";
import { z } from "zod";
import { Target, Sun, Telescope, Lightbulb } from "lucide-react";
import type { Game, Options } from "../../core/rules";
import { Grid } from "../../shared/grid";
const schema = z.strictObject({
  island: z.int().min(0).max(2),
  at: z.int().min(0).max(48),
  quest: z.array(z.int().min(0).max(2)).length(6),
  lens: z.array(z.boolean()).length(3),
  box: z.int().min(0).max(48),
  mirror: z.array(z.boolean()).length(2),
  bridge: z.array(z.boolean()).length(3),
});
export type Journey = z.infer<typeof schema>;
const places = [
  ["Přílivové jeskyně", "Tidal caves"],
  ["Větrná louka", "Windy meadow"],
  ["Hvězdárna", "Observatory"],
] as const;
const names = ["Míca", "Pírko", "Bublina", "Fík", "Zrzek", "Žofka"];
const request = [
  ["Vlny mi odnesly mušli. Pomůžeš mi?", "A wave took my shell. Can you help?"],
  ["Bez kotvy mi uplave loď!", "My boat needs its anchor!"],
  ["Schází mi pírko na větrník.", "My windmill needs a feather."],
  ["Najdeš mi růžovou květinu?", "Can you find a pink flower?"],
  ["Bez kompasu nenajdu sever.", "I need a compass to find north."],
  ["Vidíš tu spadlou hvězdu?", "Can you see the fallen star?"],
] as const;
const puzzles = [
  ["Dotlač bednu na terč.", "Push the crate onto the target."],
  ["Odraz paprsek k dalekohledu.", "Reflect sunlight to the telescope."],
  ["Spoj oba konce mostu.", "Connect both ends of the bridge."],
] as const;
const tips = [
  ["Stoupni si vlevo od bedny a dvakrát do ní strč.", "Stand left of the crate and push it twice."],
  ["Začni u slunce. První zrcadlo nasměruj dolů, druhé doprava.", "From the sun, aim down then right."],
  [
    "Krajní díly ovlivňují i prostředek. Nastav je vodorovně.",
    "Outer pieces also turn the middle. Set them horizontally.",
  ],
] as const;
const people = ["mourek", "perch", "room4", "room2", "squirrel", "room5"],
  goods = ["shell", "anchor", "twig", "room11", "compass", "shine"];
const items = [
  ["mušli", "shell"],
  ["kotvu", "anchor"],
  ["pírko", "feather"],
  ["květinu", "flower"],
  ["kompas", "compass"],
  ["hvězdu", "star"],
] as const;
const npc = [8, 12],
  treasure = [40, 36];
const coast = [0, 1, 5, 6, 7, 13, 35, 41, 42, 43, 47, 48];
const adjacent = (a: number, b: number) =>
  Math.abs((a % 7) - (b % 7)) + Math.abs(Math.floor(a / 7) - Math.floor(b / 7)) === 1;
// The player can walk to any land tile. Find the first push for the current crate,
// including the empty tile the player needs to stand on.
export function crateHint(box: number, at: number) {
  const queue = [{ box, first: 0 }],
    seen = new Set([box]);
  for (const node of queue) {
    if (node.box === 25) return node.first ? (at === box - node.first ? box : box - node.first) : -1;
    for (const dir of [-7, -1, 1, 7]) {
      const dest = node.box + dir,
        stand = node.box - dir;
      if (
        seen.has(dest) ||
        [dest, stand].some((i) => i < 0 || i > 48 || coast.includes(i) || !adjacent(node.box, i)) ||
        npc.includes(dest) ||
        treasure.includes(dest)
      )
        continue;
      seen.add(dest);
      queue.push({ box: dest, first: node.first || dir });
    }
  }
  return -1;
}
export function interact(d: Journey, i: number) {
  const l = d.island;
  if (i < 0 || i > 48 || coast.includes(i)) return;
  if (l === 0 && i === d.box && !d.lens[0]) {
    const next = i + i - d.at;
    if (
      adjacent(i, d.at) &&
      next >= 0 &&
      next < 49 &&
      adjacent(i, next) &&
      ![...coast, ...npc, ...treasure].includes(next)
    ) {
      d.at = i;
      d.box = next;
    }
    return;
  }
  d.at = i;
  const item = treasure.indexOf(i);
  if (item >= 0 && d.quest[l * 2 + item] === 0) d.quest[l * 2 + item] = 1;
  if (l === 1 && !d.lens[1] && [17, 31].includes(i)) {
    const k = i === 17 ? 0 : 1;
    d.mirror[k] = !d.mirror[k];
  }
  if (l === 2 && !d.lens[2] && i >= 23 && i <= 25) {
    d.bridge[i - 23] = !d.bridge[i - 23];
    if (i !== 24) d.bridge[1] = !d.bridge[1];
  }
}
export function earn(d: Journey) {
  const l = d.island;
  if (d.lens[l] || d.quest[2 * l] !== 2 || d.quest[2 * l + 1] !== 2) return false;
  if ([d.box === 25, d.mirror.every(Boolean), d.bridge.every(Boolean)][l]) {
    d.lens[l] = true;
    return true;
  }
  return false;
}
function Board({ run, t, change }: Options) {
  const d = run.data as Journey,
    l = d.island,
    k = l * 2,
    person = npc.indexOf(d.at),
    who = person + k;
  const [tip, hint] = useState(run.mode === 0);
  const done = d.lens.every(Boolean);
  function update(f: (a: Journey) => void) {
    const s = structuredClone(run),
      v = s.data as Journey;
    f(v);
    if (earn(v)) {
      s.score = v.lens.filter(Boolean).length;
      if (s.score === 3) s.end = "win";
    }
    change(s);
  }
  function render(i: number) {
    const j = npc.indexOf(i),
      m = treasure.indexOf(i);
    const Resident = people[k + j],
      Item = goods[k + m];
    const at = i === d.at;
    const guide =
      (tip || (!helped && run.mode === 1 && k === 0 && d.quest[0] === 0)) && !d.lens[l] && i === destination;
    const scene =
      j >= 0 ? (
        <>
          <Ink name={Resident} />
          {d.quest[k + j] === 2 && <b>✓</b>}
        </>
      ) : m >= 0 && d.quest[k + m] === 0 ? (
        <Ink name={Item} />
      ) : l === 0 ? (
        i === d.box ? (
          <Ink name="crate" />
        ) : i === 25 ? (
          <Target />
        ) : null
      ) : l === 1 ? (
        i === 15 ? (
          <Sun fill="#ffcf44" />
        ) : i === 33 ? (
          <Telescope />
        ) : i === 17 ? (
          d.mirror[0] ? (
            "↴"
          ) : (
            "↱"
          )
        ) : i === 31 ? (
          d.mirror[1] ? (
            "↳"
          ) : (
            "↲"
          )
        ) : d.mirror[0] && i === 24 ? (
          "↓"
        ) : i === 16 || (d.mirror.every(Boolean) && i === 32) ? (
          "→"
        ) : null
      ) : i >= 23 && i <= 25 ? (
        d.bridge[i - 23] ? (
          "═"
        ) : (
          "║"
        )
      ) : i === 22 || i === 26 ? (
        "═"
      ) : null;
    return (
      <span data-guide={guide} className={coast.includes(i) ? "waterTile" : at ? "standing" : ""}>
        {scene ??
          (at ? (
            <Ink name="runner" />
          ) : coast.includes(i) ? null : i % 11 === 2 ? (
            <Ink name="room16" size={20} />
          ) : null)}
      </span>
    );
  }
  const task =
      person >= 0 && d.quest[who] !== 2
        ? person
        : d.quest[k] === 2 || (d.quest[k + 1] === 1 && d.quest[k] === 0)
          ? 1
          : 0,
    helped = d.quest[k] === 2 && d.quest[k + 1] === 2;
  const destination = !helped
    ? (d.quest[k + task] === 1 ? npc : treasure)[task]
    : !tip || d.lens[l]
      ? -1
      : l === 0
        ? crateHint(d.box, d.at)
        : l === 1
          ? !d.mirror[0]
            ? 17
            : 31
          : !d.bridge[0]
            ? 23
            : !d.bridge[2]
              ? 25
              : 24;
  return (
    <>
      <div className="choices">
        {places.map(([cs, en], i) => (
          <button
            key={i}
            aria-label={t(cs, en)}
            aria-pressed={i === l}
            onClick={() =>
              update((v) => {
                v.island = i;
                v.at = 38;
              })
            }
          >
            <Ink name={d.lens[i] ? "lighthouse" : "steamer"} size={28} />
            {i + 1}
          </button>
        ))}
      </div>
      <b>
        {t(places[l][0], places[l][1])} · {run.score}/3
      </b>
      <Grid
        n={7}
        style={`voyage island${l}`}
        press={(i) => {
          if (!coast.includes(i)) update((v) => interact(v, i));
        }}
        drop={(a, b) => {
          if (l === 0 && a === d.box && adjacent(a, b) && b === a + a - d.at) update((v) => interact(v, a));
        }}
        label={(i) => (npc.includes(i) ? names[k + npc.indexOf(i)] : String(i + 1))}
        render={render}
      />
      {person >= 0 ? (
        <>
          <b>
            {names[who]} ·{" "}
            {d.quest[who] === 2
              ? t("Díky za pomoc!", "Thanks for helping!")
              : t(request[who][0], request[who][1])}
          </b>
          {d.quest[who] === 1 && (
            <button
              className="primary"
              onClick={() =>
                update((v) => {
                  v.quest[who] = 2;
                })
              }
            >
              {t("Předat předmět", "Give item")}
            </button>
          )}
        </>
      ) : null}
      <b>
        {done
          ? t("Maják svítí! Pluj, kam chceš.", "The beacon shines! Explore freely.")
          : d.lens[l]
            ? t("Čočka je tvoje. Vyber jiný ostrov.", "Lens found. Pick another island.")
            : !helped
              ? d.quest[k + task] === 1
                ? person === task
                  ? null
                  : `${t("Klepni na postavu", "Tap the resident")} · ${names[k + task]}`
                : `${names[k + task]} · ${t("Najdi ", "Find the ")}${t(items[k + task][0], items[k + task][1])}`
              : t(puzzles[l][0], puzzles[l][1])}
      </b>
      {!d.lens[l] && (
        <>
          <div className="choices">
            <button aria-pressed={tip} onClick={() => hint(!tip)}>
              <Lightbulb />
              {t("Rada", "Hint")}
            </button>
            <button
              onClick={() =>
                update((v) => {
                  v.at = 38;
                  if (l === 0) v.box = run.mode === 2 ? 16 : 23;
                  if (l === 1) v.mirror.fill(false);
                  if (l === 2) v.bridge.fill(false);
                })
              }
            >
              {t("Obnovit místnost", "Reset room")}
            </button>
          </div>
          {tip && (
            <small>
              {helped
                ? l !== 0
                  ? t(tips[l][0], tips[l][1])
                  : destination < 0
                    ? t("Bedna uvízla. Obnov místnost.", "Crate stuck. Reset the room.")
                    : destination === d.box
                      ? t("Klepnutím posuň bednu.", "Tap to push the crate.")
                      : t(
                          "Stoupni si na označené pole u bedny.",
                          "Stand on the marked tile beside the crate.",
                        )
                : t(
                    "Klepni na označený předmět, potom na majitele a předej mu ho.",
                    "Tap the marked item, then its owner, and hand it over.",
                  )}
            </small>
          )}
        </>
      )}
    </>
  );
}
export const beacon: Game = {
  id: "G58",
  cats: [2, 8, 5],
  title: ["Cesta za majákem", "Journey to the Beacon"],
  goal: [
    "Pomoz šesti obyvatelům ostrovů a vyřeš tři hádanky. Za každou získáš čočku do majáku.",
    "Help six residents, solve three puzzles and light the beacon.",
  ],
  hint: [
    "Klepni na obyvatele a zjisti, co potřebuje. Najdi předmět a vrať se s ním. Lodí přepluješ na další ostrov.",
    "Tap a resident or item. Switch islands by boat. Resume after the ending to revisit.",
  ],
  variants: [
    ["S radou", "Guided"],
    ["Objevování", "Explore"],
    ["Delší cesta", "Longer journey"],
  ],
  easy: ["Rada se ti ukáže sama.", "Hints open automatically."],
  hard: [
    "Bednu musíš dostat za roh. Když uvízneš, klepni na Radu.",
    "Push the crate around a corner. Hints are always available.",
  ],
  init: (s) => ({
    island: 0,
    at: 38,
    quest: Array(6).fill(0),
    lens: Array(3).fill(false),
    box: s.mode === 2 ? 16 : 23,
    mirror: [false, false],
    bridge: [false, false, false],
  }),
  valid: (x) => schema.safeParse(x).success,
  Board,
};
