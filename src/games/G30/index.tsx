import { Stamp } from "../../shared/ink";
import { z } from "zod";
import type { Run, Options, Game } from "../../core/rules";
import { useLive } from "../../shared/live";
import { Pads, usePads, type Control } from "../../shared/pads";
import { shades, symbols } from "../../shared/arena";
const schema = z.strictObject({
  p: z.array(z.strictObject({ x: z.number(), y: z.number(), air: z.int(), out: z.boolean() })).max(4),
  frame: z.int(),
  angle: z.number(),
  results: z.array(z.int()).max(4),
});
export type Ring = z.infer<typeof schema>;
const sector = (x: number, y: number) =>
  Math.floor(((Math.atan2(y, x) + 2 * Math.PI) % (Math.PI * 2)) / (Math.PI / 4));
export function move(s: Run, d: Ring, pads: Control[]) {
  d.frame++;
  // Give every seat a readable first sweep before the bar reaches full speed.
  const speed = [0.017, 0.022, 0.028][s.mode] + Math.floor(d.frame / 900) * 0.005;
  d.angle += speed * Math.min(1, 0.2 + Math.max(0, d.frame - 80) / 60);
  d.p.forEach((v, i) => {
    if (v.out) return;
    const c = pads[i];
    if (c.dash && v.air === 0) v.air = 36;
    c.dash = false;
    v.x += c.x * 1.7;
    v.y += c.y * 1.7;
    v.air = Math.max(0, v.air - 1);
    const swept = Math.abs(v.y * Math.cos(d.angle) - v.x * Math.sin(d.angle)) < 13;
    const gap = d.frame % 300 >= 216 && sector(v.x, v.y) === Math.floor(d.frame / 300) % 8;
    if (!v.air && (gap || swept || Math.hypot(v.x, v.y) > 132)) v.out = true;
    else d.results[i]++;
  });
  s.score = Math.floor(d.frame / 60);
  if (
    d.frame >= (s.event?.quick ? 1800 : 3600) ||
    d.p.filter((v) => !v.out).length <= Number(s.players > 1)
  ) {
    s.end = s.players === 1 && !d.p[0].out ? "win" : "done";
    s.winner = d.results.map((n) => `${(n / 60).toFixed(1)} s`).join(" / ");
  }
}
function Board(o: Options) {
  const pads = usePads(),
    { d } = useLive<Ring>(o, (s, d) => move(s, d, pads));
  const a = Math.floor(d.frame / 300) % 8;
  const phase = d.frame % 300;
  const warning = phase >= 144 && phase < 216;
  const missing = phase >= 216;
  return (
    <>
      <p>
        {d.frame < 120
          ? o.t("Klepni pro skok přes rameno", "Tap to jump the bar")
          : warning
            ? o.t("Pozor na pruhovaný díl!", "Avoid the striped section!")
            : `${Math.floor(d.frame / 60)} / ${o.run.event?.quick ? 30 : 60} s`}
      </p>
      <svg role="img" aria-label={o.t("Plošina", "Stage")} className="tankmap" viewBox="-145 -145 290 290">
        <defs>
          <pattern
            id="caution"
            patternUnits="userSpaceOnUse"
            width="14"
            height="14"
            patternTransform="rotate(32)"
          >
            <rect width="14" height="14" fill="#a33220" />
            <rect width="5" height="14" fill="#ffdb83" />
          </pattern>
        </defs>
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            d="M0 0H132A132 132 0 0 1 93.34 93.34Z"
            transform={`rotate(${i * 45})`}
            fill={
              i === a && (missing || warning)
                ? missing
                  ? "#121f2b"
                  : "url(#caution)"
                : i % 2
                  ? "#46877c"
                  : "#243c50"
            }
            stroke="#fff4e8"
            strokeWidth="2"
          />
        ))}
        {(warning || missing) && (
          <g transform={`rotate(${a * 45 + 22.5}) translate(99 0) rotate(${-a * 45 - 22.5})`}>
            <circle r="14" fill="#fff1cd" stroke="#26231d" strokeWidth="2" />
            <text y="7" textAnchor="middle" fill="#301e1a" fontSize="21" fontWeight="900">
              {warning ? "!" : "×"}
            </text>
          </g>
        )}
        <path
          d="M-131 0H131"
          strokeLinecap="round"
          stroke="#efb73b"
          strokeWidth="9"
          transform={`rotate(${(d.angle * 180) / Math.PI})`}
        />
        {d.p.map(
          (p, i) =>
            !p.out && (
              <g key={i} data-airborne={p.air > 0} transform={`translate(${p.x} ${p.y})`}>
                <ellipse rx="12" ry="6" fill="#100b3433" />
                <g transform={`translate(0 ${-24 * Math.sin((p.air * Math.PI) / 36)})`}>
                  <circle r="13" fill="#fff1cd" stroke={shades[i]} strokeWidth="2" />
                  <Stamp name={`jumper${i}`} size={26} />
                  <text textAnchor="middle" y="10" fontSize="8" fill="white">
                    {symbols[i]}
                  </text>
                </g>
              </g>
            ),
        )}
      </svg>
      <Pads gesture="tap" players={o.run.players} event={o.run.event} pads={pads} paused={o.paused} />
      <div className="jumpRow">
        {d.p.map((p, i) => (
          <button
            key={i}
            disabled={p.out}
            style={{ color: shades[i] }}
            data-jumping={p.air > 0}
            onPointerDown={() => {
              if (!o.paused) pads[i].dash = true;
            }}
            onClick={(e) => {
              if (!e.detail && !o.paused) pads[i].dash = true;
            }}
          >
            {d.p.length > 1 && symbols[i]} {o.t("Skok", "Jump")}
          </button>
        ))}
      </div>
    </>
  );
}
export const circus: Game = {
  id: "G30",
  title: ["Uhni překážce", "Dodge the Bar"],
  action: true,
  max: 4,
  cats: [3, 4],
  goal: [
    "Vyhni se ramenu a mizícím dílům až 60 sekund.",
    "Dodge the rotating arm and disappearing floor for 60 seconds.",
  ],
  hint: [
    "Táhni pro pohyb. Skoč klepnutím nebo tlačítkem. Z pruhovaného dílu uteč, než zmizí.",
    "Drag to move. Tap or use the jump button to jump. Leave striped sections before they disappear.",
  ],
  easy: ["Pomalejší rameno.", "Slower bar."],
  hard: ["Rychlejší rameno.", "Faster bar."],
  init: (s) => ({
    p: [
      [69, 69],
      [-69, -69],
      [69, -69],
      [-69, 69],
    ]
      .slice(0, s.players)
      .map(([x, y]) => ({ x, y, air: 0, out: false })),
    frame: 0,
    angle: 0,
    results: Array(s.players).fill(0),
  }),
  valid: (d, s) => {
    const a = schema.safeParse(d);
    return a.success && a.data.p.length === s.players && a.data.results.length === s.players;
  },
  Board,
};
