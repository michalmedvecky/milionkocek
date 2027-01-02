import { useEffect } from "react";
import { Stamp } from "../../shared/ink";
import { z } from "zod";
import type { Run, Options, Game } from "../../core/rules";
import { useLive } from "../../shared/live";
import { Pads, usePads, type Control } from "../../shared/pads";
import { shades, symbols } from "../../shared/arena";
const schema = z.strictObject({
  p: z.array(z.strictObject({ x: z.number(), y: z.number(), air: z.int(), out: z.boolean() })).max(4),
  danger: z.int().min(0).max(7).optional(),
  turn: z.union([z.literal(-1), z.literal(1)]).optional(),
  frame: z.int(),
  angle: z.number(),
  results: z.array(z.int()).max(4),
});
export type Ring = z.infer<typeof schema>;
const sector = (x: number, y: number) =>
  Math.floor(((Math.atan2(y, x) + 2 * Math.PI) % (Math.PI * 2)) / (Math.PI / 4));
const wedge = Math.PI / 4;
const flight = 46;
const speedAt = (s: Run, frame: number) => [0.017, 0.022, 0.028][s.mode] + Math.floor(frame / 900) * 0.005;
const distance = (angle: number) => ((angle % Math.PI) + Math.PI) % Math.PI;
const danger = (d: Ring) => d.danger ?? Math.floor(d.frame / 300) % 8;
function striped(d: Ring) {
  const p = d.p[0];
  return d.frame % 300 >= 144 && sector(p.x, p.y) === danger(d);
}
export function cue(s: Run, d: Ring) {
  const p = d.p[0];
  if (p.air) return "air";
  if (striped(d)) return "floor";
  const delta = distance(Math.atan2(p.y, p.x) - d.angle);
  return delta < speedAt(s, d.frame) * (flight - 3) - 0.15 ? "bar" : "wait";
}
// Land on the neighbouring piece with more time before the next sweep.
function direction(s: Run, d: Ring): 1 | -1 {
  let landing = d.angle;
  for (let f = 1; f < flight; f++) landing += speedAt(s, d.frame + f);
  function room(dir: number) {
    const gap = distance((danger(d) + 0.5 + dir) * wedge - landing);
    return gap > Math.PI - 0.16 ? -1 : gap;
  }
  return room(1) > room(-1) ? 1 : -1;
}
export function move(s: Run, d: Ring, pads: Control[]) {
  const solo = s.players === 1;
  // Leave the first jump and the first crumbling tile on screen until the player acts.
  if (
    solo &&
    !s.event &&
    !pads[0].dash &&
    (d.frame === 0 || (s.mode !== 2 && d.frame >= 144 && d.frame < 216 && !d.p[0].air && striped(d)))
  )
    return;
  d.frame++;
  // Give every seat a readable first sweep before the bar reaches full speed.
  const speed = speedAt(s, d.frame);
  d.angle += speed * (solo ? 1 : Math.min(1, 0.2 + Math.max(0, d.frame - 80) / 60));
  if (solo && d.frame % 300 === 144) d.danger = sector(d.p[0].x, d.p[0].y);
  d.p.forEach((v, i) => {
    if (v.out) return;
    const c = pads[i];
    if (c.dash && v.air === 0) {
      v.air = solo ? flight : 36;
      if (solo && striped(d)) d.turn = direction(s, d);
    }
    c.dash = false;
    if (!solo) {
      v.x += c.x * 1.7;
      v.y += c.y * 1.7;
    } else if (d.turn) {
      const theta = (danger(d) + 0.5 + d.turn * (1 - (v.air - 1) / flight)) * wedge;
      v.x = 96 * Math.cos(theta);
      v.y = 96 * Math.sin(theta);
      if (v.air === 1) delete d.turn;
    }
    v.air = Math.max(0, v.air - 1);
    const swept = Math.abs(v.y * Math.cos(d.angle) - v.x * Math.sin(d.angle)) < 13;
    const gap = d.frame % 300 >= 216 && sector(v.x, v.y) === danger(d);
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
  const solo = o.run.players === 1;
  const a = danger(d);
  const prompt = cue(o.run, d);
  useEffect(() => {
    if (!solo || o.paused) return;
    function jump(e: KeyboardEvent) {
      if (e.repeat || e.target instanceof HTMLButtonElement || !["Space", "Enter"].includes(e.code)) return;
      e.preventDefault();
      pads[0].dash = true;
    }
    window.addEventListener("keydown", jump);
    return () => {
      window.removeEventListener("keydown", jump);
      pads[0].dash = false;
    };
  }, [solo, o.paused, pads]);
  const phase = d.frame % 300;
  const warning = phase >= 144 && phase < 216;
  const missing = phase >= 216;
  return (
    <>
      {solo ? (
        <b className="ringCue" data-cue={prompt}>
          {prompt === "floor"
            ? o.t("Díl mizí! Klepni a skoč vedle.", "Tap to jump off the stripes!")
            : prompt === "bar"
              ? o.t("Klepni na kolo a přeskoč žlutou tyč!", "Tap now to jump the yellow bar!")
              : prompt === "air"
                ? o.t("Skok!", "Jump!")
                : o.t("Počkej, až se tyč přiblíží.", "Wait for the bar to get close.")}
        </b>
      ) : (
        <p>
          {d.frame < 120
            ? o.t("Pohyb páčkou, skok tlačítkem.", "Drag to move. Tap Jump.")
            : warning
              ? o.t("Pozor na pruhovaný díl!", "Avoid the striped section!")
              : `${Math.floor(d.frame / 60)} / ${o.run.event?.quick ? 30 : 60} s`}
        </p>
      )}
      <svg
        role={solo ? "button" : "img"}
        onKeyDown={
          solo
            ? (e) => {
                if (!o.paused && ["Space", "Enter"].includes(e.code)) {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!e.repeat) pads[0].dash = true;
                }
              }
            : undefined
        }
        tabIndex={solo ? 0 : undefined}
        onPointerDown={
          solo
            ? (e) => {
                if (!o.paused && e.button === 0) pads[0].dash = true;
              }
            : undefined
        }
        aria-label={
          solo ? o.t("Klepnutím na plošinu skočíš", "Tap the stage to jump") : o.t("Plošina", "Stage")
        }
        className="tankmap"
        onClick={
          solo
            ? (e) => {
                if (!o.paused && !e.detail) pads[0].dash = true;
              }
            : undefined
        }
        viewBox="-145 -145 290 290"
      >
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
        {(warning || missing) && !(solo && warning && striped(d)) && (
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
        <circle r="8" fill="#fff1cd" stroke="#26231d" strokeWidth="3" />
        {d.p.map(
          (p, i) =>
            !p.out && (
              <g key={i} data-airborne={p.air > 0} transform={`translate(${p.x} ${p.y})`}>
                <ellipse rx="12" ry="6" fill="#100b3433" />
                <g transform={`translate(0 ${-24 * Math.sin((p.air * Math.PI) / (solo ? flight : 36))})`}>
                  {solo && !d.frame && (
                    <g transform="translate(-8 -40)">
                      <path
                        d="M-23 -15H23V10H6L0 18L-6 10H-23Z"
                        fill="#fff1cd"
                        stroke="#192a29"
                        strokeWidth="2"
                      />
                      <text textAnchor="middle" y="3" fontSize="16" fontWeight="900" fill="#192a29">
                        {o.t("Ty", "You")}
                      </text>
                    </g>
                  )}
                  <circle r={solo ? 18 : 13} fill="#fff1cd" stroke={shades[i]} strokeWidth="2" />
                  <Stamp name={`jumper${i}`} size={solo ? 36 : 26} />
                  {!solo && (
                    <text textAnchor="middle" y="10" fontSize="8" fill="white">
                      {symbols[i]}
                    </text>
                  )}
                </g>
              </g>
            ),
        )}
      </svg>
      {solo ? (
        <b>
          {Math.floor(d.frame / 60)} / {o.run.event?.quick ? 30 : 60} s
        </b>
      ) : (
        <Pads gesture="tap" players={o.run.players} event={o.run.event} pads={pads} paused={o.paused} />
      )}
      <div className="jumpRow">
        {d.p.map((p, i) => (
          <button
            key={i}
            disabled={p.out}
            className={solo ? "primary" : undefined}
            style={solo ? undefined : { color: shades[i] }}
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
    "Vydrž minutu na plošině. Přeskakuj žlutou tyč a mizící díly.",
    "Dodge the rotating arm and disappearing floor for 60 seconds.",
  ],
  hint: [
    "Když se blíží tyč, klepni na kolo. Jakmile se pod tebou objeví pruhy, dalším skokem se dostaneš vedle.",
    "Tap the wheel to jump the bar. When stripes appear under you, tap to hop to the next section.",
  ],
  easy: ["Tyč se otáčí pomaleji.", "Slower bar."],
  hard: ["Tyč je rychlejší. Na pruzích už hra nepočká.", "Faster bar."],
  init: (s) => ({
    p: [s.players === 1 ? [89, 37] : [46, 86], [-46, -86], [86, -46], [-86, 46]]
      .slice(0, s.players)
      .map(([x, y]) => ({ x, y, air: 0, out: false })),
    frame: 0,
    angle: s.players === 1 ? -0.08 : 0,
    results: Array(s.players).fill(0),
  }),
  valid: (d, s) => {
    const a = schema.safeParse(d);
    return a.success && a.data.p.length === s.players && a.data.results.length === s.players;
  },
  advice: (s, t) => {
    if (s.players > 1)
      return t(
        "Páčkou uteč z pruhů. Tlačítkem Skok přeskoč tyč.",
        "Move off stripes with your pad. Press Jump to clear the bar.",
      );
    if (s.end === "win") return t("Celá minuta bez pádu!", "A full minute without falling!");
    const d = s.data as Ring;
    return striped(d) && d.frame % 300 >= 216
      ? t(
          "Díl pod tebou zmizel. Až uvidíš pruhy, hned klepni na kolo.",
          "The floor gave way. Tap the wheel when stripes appear.",
        )
      : t(
          "Dostihla tě tyč. Příště klepni na kolo, jakmile se nahoře objeví žlutá výzva.",
          "The bar caught you. Tap as soon as the yellow prompt appears.",
        );
  },
  Board,
};
