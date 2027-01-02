import { Stamp, Ink } from "../../shared/ink";
import { useState } from "react";
import { z } from "zod";
import { Droplets, Shovel } from "lucide-react";
import type { Game, Options, Run } from "../../core/rules";
import { useLive } from "../../shared/live";
import { Grid } from "../../shared/grid";
const plant = z.strictObject({
  kind: z.int().min(0).max(3),
  life: z.int(),
  flash: z.int(),
  target: z.number(),
  pending: z.boolean().optional(),
});
const cloud = z.strictObject({
  lane: z.int().min(0).max(4),
  x: z.number(),
  kind: z.int().min(0).max(2),
  slow: z.int(),
  life: z.int(),
});
const schema = z.strictObject({
  plants: z.array(plant.nullable()).length(35),
  clouds: z.array(cloud).max(60),
  water: z.int().nonnegative(),
  wave: z.int().min(1).max(8),
  frame: z.int(),
  sent: z.int(),
  tool: z.int().min(0).max(4),
  breaches: z.int(),
  planning: z.boolean(),
});
export type Orchard = z.infer<typeof schema>;
export const costs = [25, 50, 75, 100, 0];

export const waves = (s: Run) => 3 + Math.floor(((s.level - 1) * 5) / 14);
export function plan(s: Run, w: number) {
  return Array.from({ length: 2 + Math.floor((w + s.level) / 3) }, (_, i) => ({
    lane: (s.level * w + i * 3 + Math.floor(i / 5)) % 5,
    kind: (i + w + s.level) % 3,
  }));
}
export function plantAt(d: Orchard, i: number) {
  if (d.tool === 4) {
    const p = d.plants[i];
    if (d.planning && p?.pending) d.water += costs[p.kind];
    d.plants[i] = null;
    return;
  }
  if (d.plants[i] || costs[d.tool] > d.water) return;
  d.water -= costs[d.tool];
  d.plants[i] = { kind: d.tool, pending: d.planning, life: d.tool === 3 ? 14 : 3, flash: 0, target: 0 };
}
export function cloudStats(s: Run, wave: number, kind: number) {
  const pressure =
    s.mode === 0
      ? 0
      : Math.min(4, wave, Math.max(0, wave - 2) + Math.floor((s.level - 1) / 6) + (s.mode === 2 ? 1 : 0));
  const life = kind === 2 ? 9 + pressure * 5 : 5 + pressure * 2;
  const speed = kind === 1 ? 0.009 + pressure * 0.003 : 0.005 + pressure * 0.0015;
  return { life, speed };
}
// Suggest the first free cell to the left of each unguarded incoming cloud.
export function targets(s: Run, d: Orchard) {
  const lanes = new Map<number, number>();
  for (const c of plan(s, d.wave).slice(d.sent)) lanes.set(c.lane, 7);
  for (const c of d.clouds) lanes.set(c.lane, Math.min(lanes.get(c.lane) ?? 7, c.x));
  const result: number[] = [];
  for (const [lane, end] of lanes) {
    const base = lane * 7;
    const row = d.plants.slice(base, base + Math.ceil(end));
    if (row.some((p) => p?.kind === 1)) continue;
    const x = row.indexOf(null);
    if (x >= 0) result.push(base + x);
  }
  return result;
}
export function step(s: Run, d: Orchard) {
  if (d.planning) return;
  d.frame++;
  const next = plan(s, d.wave);
  if (d.frame % 300 === 0) d.water += 25 * (1 + d.plants.filter((p) => p?.kind === 0).length);
  if (d.sent < next.length && (d.frame - 1) % [270, 220, 170][s.mode] === 0) {
    const e = next[d.sent++];
    d.clouds.push({ ...e, x: 7, life: cloudStats(s, d.wave, e.kind).life, slow: 0 });
  }
  d.plants.forEach((p, i) => {
    if (!p) return;
    if (p.pending) delete p.pending;
    if (p.flash) p.flash--;
    if ((p.kind !== 1 && p.kind !== 2) || d.frame % 55 !== 0) return;
    const x = i % 7;
    const target = d.clouds
      .filter((c) => c.lane === Math.floor(i / 7) && c.x >= x && c.life > 0)
      .sort((a, b) => a.x - b.x)[0];
    if (!target) return;
    target.life -= p.kind === 1 ? 2 : 1;
    if (p.kind === 2) target.slow = 150;
    p.flash = 14;
    p.target = target.x;
  });
  d.clouds = d.clouds.filter((c) => {
    if (c.life <= 0) {
      s.score += 10;
      d.water += 10;
      return false;
    }
    if (c.slow) c.slow--;
    const i = c.lane * 7 + Math.floor(c.x),
      p = c.x < 7 ? d.plants[i] : null;
    if (p) {
      if (d.frame % 60 === 0 && --p.life <= 0) d.plants[i] = null;
    } else c.x -= cloudStats(s, d.wave, c.kind).speed * (c.slow ? 0.38 : 1);
    if (c.x < 0) {
      d.breaches++;
      return false;
    }
    return true;
  });
  if (d.breaches >= 3) s.end = "loss";
  else if (!d.clouds.length && d.sent === next.length) {
    if (waves(s) === d.wave) s.end = "win";
    else {
      d.wave++;
      d.sent = 0;
      d.frame = 0;
      d.planning = true;
      // The first orchard teaches placements. Give enough water to try each new lane.
      if (s.level === 1) d.water = Math.max(d.water, targets(s, d).length * costs[1]);
    }
  }
}
function Board(o: Options) {
  const [hover, look] = useState(-1);
  const { d, act } = useLive<Orchard>(o, step);
  const names = [
    o.t("Sběrač", "Collector"),
    o.t("Střelec", "Shooter"),
    o.t("Mráz", "Frost"),
    o.t("Plot", "Fence"),
    o.t("Lopatka", "Shovel"),
  ];
  const signs = ["", "»", "◆"];
  const upcoming = plan(o.run, d.wave).slice(d.sent);
  const cells = targets(o.run, d);
  const plus = d.tool === 1 && d.water >= costs[1];
  const [notice, tell] = useState("");
  const first = d.wave === 1 && o.run.level === 1 && !d.frame;
  const help = [
    o.t(
      "Sběrač přidá 25 kapek každých 5 sekund. Zasaď ho do volné řady.",
      "A collector adds 25 drops every 5 seconds. Place it in a free row.",
    ),
    o.t(
      "Střelec střílí doprava. Zasaď ho vlevo od mraku.",
      "Shooters fire right. Plant one to the left of a cloud.",
    ),
    o.t(
      "Mráz zpomalí mraky ve své řadě. Dej ho vedle střelce.",
      "Frost slows clouds in its row. Plant it beside a shooter.",
    ),
    o.t(
      "Plot zdrží mrak. Postav ho napravo od střelce.",
      "A fence holds clouds back. Put it to the right of a shooter.",
    ),
    d.plants.some((p) => p?.pending)
      ? o.t(
          "Klepnutím rostlinu vykopeš. Za novou dostaneš vodu zpět.",
          "Tap to dig up a plant. New plants refund their cost.",
        )
      : o.t("Klepnutím odstraníš rostlinu bez náhrady.", "Tap to remove a plant without a refund."),
  ];
  function guide() {
    if (notice) return notice;
    if (hover >= 0 && d.plants[hover])
      return d.tool === 4
        ? o.t("Zvedni prst a rostlinu vykopeš.", "Lift your finger to dig it up.")
        : o.t("Tady už něco roste.", "This spot is taken.");
    if (d.tool === 4) return help[4];
    if (d.planning && !cells.length && d.tool === 1 && !d.frame)
      return o.t(
        "V každé ohrožené řadě je střelec. Spusť vlnu!",
        "Every threatened row has a shooter. Start the wave!",
      );
    if (!d.planning && d.tool === 1 && !cells.length)
      return o.t(
        "Střelci pálí sami. Každých 5 sekund přibude voda.",
        "Shooters fire automatically. Water refills every 5 seconds.",
      );
    if (costs[d.tool] > d.water) {
      if (d.planning && d.plants.some((p) => p?.pending))
        return o.t(
          "Chybí ti voda. Vykopej novou rostlinu lopatkou a kapky se ti vrátí.",
          "Short on water? Dig up a new plant for a refund.",
        );
      return d.planning
        ? o.t("Spusť vlnu. Každých 5 sekund dostaneš vodu.", "Start the wave to get water every 5 seconds.")
        : o.t("Voda přibývá každých 5 sekund.", "Water refills every 5 seconds.");
    }
    if (d.tool !== 1) return help[d.tool];
    if (cells.length)
      return first
        ? cells.length === 2
          ? o.t(
              "Klepni na + naproti mraku. Zasadíš střelce za 50 kapek.",
              "Tap a + opposite a cloud to plant a shooter for 50 drops.",
            )
          : o.t(
              "Teď klepni na druhé +. Každý střelec hlídá jednu řadu.",
              "Tap the other +. Each shooter guards one row.",
            )
        : o.t(
            "Klepni na + a zasaď střelce do nechráněné řady.",
            "Tap a + to guard an open row with a shooter.",
          );
    return d.planning
      ? help[1]
      : o.t("Střelci pálí sami. I teď můžeš sázet.", "Shooters fire on their own. You can keep planting.");
  }
  return (
    <>
      <b className="orchardStatus">
        {o.t("Vlna", "Wave")} {d.wave}/{waves(o.run)} · <Droplets size={18} />
        {d.water} {o.t("kapek", "drops")} · {3 - d.breaches} ♥
      </b>
      <div className="seeds">
        {names.map((name, i) => (
          <button
            key={name}
            aria-label={name}
            aria-pressed={i === d.tool}
            data-costly={costs[i] > d.water}
            onClick={() =>
              act((v) => {
                tell("");
                v.tool = i;
              })
            }
          >
            {i === 4 ? <Shovel size={27} /> : <Ink name={`plant${i}`} size={30} />}
            <span>{name}</span>
            <b>{costs[i] || "–"}</b>
          </button>
        ))}
      </div>
      <small className="orchardGuide" aria-live="polite">
        {guide()}
      </small>
      <div className="terrace">
        <Grid
          n={7}
          size={35}
          style="orchard"
          preview={look}
          press={(i) =>
            act((v) => {
              const p = v.plants[i];
              tell(
                v.tool === 4 && !p
                  ? o.t("Lopatkou klepni na rostlinu.", "Tap a plant to dig it up.")
                  : v.tool !== 4 && p
                    ? o.t("Tady už něco roste. Vyber volné políčko.", "Choose an empty spot.")
                    : "",
              );
              plantAt(v, i);
              if (v.tool === 4 && p) v.tool = 1;
            })
          }
          label={(i) =>
            o.t("Řada", "Row") +
            " " +
            (1 + Math.floor(i / 7)) +
            ", " +
            o.t("sloupec", "column") +
            " " +
            (1 + (i % 7)) +
            (d.plants[i]
              ? ` ${names[d.plants[i].kind]}`
              : plus && cells.includes(i)
                ? o.t(" Zasadit střelce", " Plant shooter")
                : "")
          }
          render={(i) => {
            const p = d.plants[i];
            if (!p)
              return i === hover && d.tool < 4 && costs[d.tool] <= d.water ? (
                <span className="seedling">
                  <Ink name={`plant${d.tool}`} />
                </span>
              ) : plus && cells.includes(i) ? (
                <span className="plantHere">+</span>
              ) : null;
            return (
              <>
                {hover === i && d.tool === 4 ? <Shovel color="#b63422" /> : <Ink name={`plant${p.kind}`} />}
                <i className="health" style={{ width: `${(80 * p.life) / (p.kind === 3 ? 14 : 3)}%` }} />
              </>
            );
          }}
        />
        <svg role="img" aria-label={o.t("Mraky", "Clouds")} viewBox="0 0 350 250">
          {d.plants.map(
            (p, i) =>
              p &&
              p.flash > 0 && (
                <path
                  key={i}
                  d={`M${25 + 50 * (i % 7)} ${25 + 50 * Math.floor(i / 7)}H${p.target * 50}`}
                  stroke={p.kind === 2 ? "#7b54cc" : "#ffe05a"}
                  strokeWidth="6"
                />
              ),
          )}
          {d.clouds.map((c, i) => (
            <g key={i} transform={`translate(${Math.min(329, c.x * 50)} ${25 + 50 * c.lane})`}>
              <Stamp name="rain" size={56} y={-3} />
              <text textAnchor="middle" y="2" fontSize="13" fill={c.slow ? "#acecf3" : "#fff1cd"}>
                {signs[c.kind]}
                {c.life}
              </text>
            </g>
          ))}
          {d.planning &&
            Array.from({ length: 5 }, (_, i) => {
              const group = upcoming.filter((e) => e.lane === i);
              if (!group.length) return null;
              const y = i * 50 + 25;
              return (
                <g key={i}>
                  <path
                    d={`M${300 - group.length * 36} ${y}H56m11 -9l-11 9 11 9`}
                    fill="none"
                    stroke="#304031"
                    strokeWidth="3"
                    strokeDasharray="7 4"
                    opacity=".8"
                  />
                  {group.map((e, j) => (
                    <g key={j} transform={`translate(${324 - j * 36} ${y})`}>
                      <Stamp name="rain" size={49} y={-2} />
                      <text textAnchor="middle" y="2" fontSize="13" fill="#fff1cd">
                        {signs[e.kind]}
                        {cloudStats(o.run, d.wave, e.kind).life}
                      </text>
                    </g>
                  ))}
                </g>
              );
            })}
        </svg>
      </div>
      <button
        className="primary"
        onClick={() =>
          act((v) => {
            tell("");
            v.planning = !v.planning;
          })
        }
      >
        {d.planning ? o.t("Spustit vlnu", "Start wave") : o.t("Plánovat", "Plan")}
      </button>
    </>
  );
}
export const orchard: Game = {
  id: "G56",
  levels: 15,
  cats: [6, 3],
  title: ["Obrana sadů", "Orchard Defense"],
  goal: [
    "Mraky letí zprava. Když tři doletí až k levému okraji sadu, prohraješ.",
    "Stop clouds in five lanes. A third breach ends the game.",
  ],
  hint: [
    "Klepnutím na + zasaď střelce. Pak spusť vlnu. Každý střelec sám hlídá svou řadu.",
    "Tap a + to plant a shooter, then start the wave. Shooters fire automatically along their rows.",
  ],
  easy: ["Mraky přilétají s delšími přestávkami.", "Longer gaps between clouds."],
  hard: ["Mraky vydrží víc zásahů. Zpomal je mrazem.", "Faster, tougher clouds. Pair frost with shooters."],
  init: () => ({
    plants: Array(35).fill(null),
    clouds: [],
    water: 100,
    wave: 1,
    frame: 0,
    sent: 0,
    tool: 1,
    breaches: 0,
    planning: true,
  }),
  valid: (x, s) => {
    const v = schema.safeParse(x);
    return v.success && v.data.wave <= waves(s);
  },
  advice: (s, t) =>
    s.end === "loss"
      ? t(
          "Tři mraky proletěly sadem. Postav střelce vlevo a před něj dej plot. Zdrží mrak, než ho střelec zasáhne.",
          "Three clouds got through. Place a fence in front of a shooter to buy time.",
        )
      : t(
          "Sad je v bezpečí! V dalším sadu zkus sběrač. Získáš víc vody na sázení.",
          "The orchard is safe! Try a collector for more water.",
        ),
  Board,
};
