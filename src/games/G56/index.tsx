import { Stamp, Ink } from "../../shared/ink";
import { useState } from "react";
import { z } from "zod";
import { Droplets, Sprout, Snowflake, Fence, Shovel } from "lucide-react";
import type { Game, Options, Run } from "../../core/rules";
import { useLive } from "../../shared/live";
import { Grid } from "../../shared/grid";
const plant = z.strictObject({
  kind: z.int().min(0).max(3),
  life: z.int(),
  flash: z.int(),
  target: z.number(),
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
const tools = [Droplets, Sprout, Snowflake, Fence, Shovel];
export const waves = (s: Run) => 3 + Math.floor(((s.level - 1) * 5) / 14);
export function plan(s: Run, w: number) {
  return Array.from({ length: 2 + Math.floor((w + s.level) / 3) }, (_, i) => ({
    lane: (s.level * w + i * 3 + Math.floor(i / 5)) % 5,
    kind: (i + w + s.level) % 3,
  }));
}
export function plantAt(d: Orchard, i: number) {
  if (d.tool === 4) {
    d.plants[i] = null;
    return;
  }
  if (d.plants[i] || costs[d.tool] > d.water) return;
  d.water -= costs[d.tool];
  d.plants[i] = { kind: d.tool, life: d.tool === 3 ? 14 : 3, flash: 0, target: 0 };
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
  const signs = ["○", "»", "◆"];
  return (
    <>
      <b>
        {o.t("Vlna", "Wave")} {d.wave}/{waves(o.run)} · {d.water} ◇ · {3 - d.breaches} ♥
      </b>
      <div className="choices">
        {tools.map((Icon, i) => (
          <button
            key={i}
            aria-label={names[i]}
            aria-pressed={i === d.tool}
            data-costly={costs[i] > d.water}
            onClick={() =>
              act((v) => {
                v.tool = i;
              })
            }
          >
            <Icon size={18} />
            {costs[i] || ""}
          </button>
        ))}
      </div>
      <small>
        {names[d.tool]} ·{" "}
        {costs[d.tool] > d.water
          ? `${o.t("Chybí", "Need")} ${costs[d.tool] - d.water} ◇`
          : hover >= 0 && d.plants[hover]
            ? d.tool === 4
              ? o.t("Pusť pro odebrání", "Release to remove")
              : o.t("Obsazeno", "Occupied")
            : o.t("» rychlý · ◆ silný · číslo = životy", "» fast · ◆ strong · number = health")}
      </small>
      <div className="terrace">
        <Grid
          n={7}
          size={35}
          style="orchard"
          preview={look}
          press={(i) => act((v) => plantAt(v, i))}
          label={(i) => String(i + 1) + (d.plants[i] ? names[d.plants[i].kind] : "")}
          render={(i) => {
            const p = d.plants[i];
            if (!p)
              return i === hover && d.tool < 4 && costs[d.tool] <= d.water ? (
                <span className="seedling">
                  <Ink name={`plant${d.tool}`} />
                </span>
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
            Array.from({ length: 5 }, (_, i) => (
              <text key={i} x="343" y={i * 50 + 31} textAnchor="end" fill="#20354b">
                {plan(o.run, d.wave)
                  .slice(d.sent)
                  .filter((e) => e.lane === i)
                  .map((e) => `←${signs[e.kind]}${cloudStats(o.run, d.wave, e.kind).life}`)
                  .join(" ")}
              </text>
            ))}
        </svg>
      </div>
      <button
        className="primary"
        onClick={() =>
          act((v) => {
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
    "Zastav mraky na pěti cestách. Třetí průnik ukončí hru.",
    "Stop clouds in five lanes. A third breach ends the game.",
  ],
  hint: [
    "Zasaď střelce na levou stranu ohrožených řad. Sběrače dávají kapky každých 5 sekund.",
    "Plant shooters on the left in threatened lanes. Collectors add drops every 5 seconds.",
  ],
  easy: ["Delší rozestupy mezi mraky.", "Longer gaps between clouds."],
  hard: [
    "Rychlejší a odolnější mraky. Kombinuj mráz se střelci.",
    "Faster, tougher clouds. Pair frost with shooters.",
  ],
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
  Board,
};
