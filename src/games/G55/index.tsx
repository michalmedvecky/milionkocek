import { useRef } from "react";
import { Stamp } from "../../shared/ink";
import { z } from "zod";
import type { Game, Options, Run } from "../../core/rules";
import { Pads, usePads, type Control } from "../../shared/pads";
import { useLive } from "../../shared/live";
const runner = z.strictObject({
  x: z.number(),
  distance: z.number(),
  air: z.int(),
  delay: z.int(),
  finish: z.int(),
  checkpoint: z.int(),
  score: z.int(),
  falls: z.int(),
});
const schema = z.strictObject({
  p: z.array(runner).length(8),
  frame: z.int(),
  heat: z.int().min(0).max(3),
  turn: z.int().min(0).max(3),
  ready: z.boolean(),
});
export type Race = z.infer<typeof schema>;
const fresh = (i: number, score = 0) => ({
  x: i * 34 + 31,
  distance: 0,
  finish: 0,
  air: 0,
  delay: 0,
  checkpoint: 0,
  score,
  falls: 0,
});
export function course(level: number, heat: number) {
  const n = (level + 2 * heat - 1) % 6;
  return Array.from({ length: 7 }, (_, i) => ({
    y: 50 + i * 50,
    type: (i + n) % 3,
    x: 54 + ((n * 51 + i * 82) % 192),
  }));
}
export function step(s: Run, d: Race, pads: Control[]) {
  if (!d.ready) return;
  const trial = s.mode === 0 && s.players > 1;
  const blocks = course(s.level, d.heat);
  d.frame++;
  const active = (i: number) => !trial || i === d.turn || (i >= s.players && d.turn === 0);
  d.p.forEach((v, i) => {
    if (!active(i) || v.finish) return;
    const bot = i >= s.players,
      input = pads[trial ? 0 : i];
    if (!bot && input.dash) {
      if (!v.air && !v.delay) v.air = 46;
      input.dash = false;
    }
    if (v.delay) {
      v.delay--;
      return;
    }
    if (v.air) v.air--;
    const obstacle = blocks.find((b) => b.y > v.distance);
    const slalom = s.mode === 2 && obstacle?.type === 1;
    if (
      bot &&
      obstacle &&
      !v.air &&
      obstacle.y - v.distance < 3 &&
      ((i + obstacle.y / 50 + d.heat) % (s.mode === 2 ? 7 : 4) !== 0 || v.falls > 1)
    )
      v.air = 42;
    const move = bot
      ? obstacle
        ? Math.sign(obstacle.x - v.x) * (s.mode === 2 ? 1.12 : 0.59)
        : 0
      : input.x * 2;
    v.x = Math.min(286, Math.max(14, v.x + move));
    const speed = bot ? 0.22 + ((i * 3) % 7) * 0.006 + s.mode * 0.018 : 0.315;
    const last = v.distance;
    v.distance += speed;
    if (obstacle && last < obstacle.y && v.distance >= obstacle.y && (!v.air || slalom)) {
      if (obstacle.type === 0) v.x = Math.max(14, Math.min(286, v.x + (obstacle.x < 145 ? 54 : -54)));
      else if (
        obstacle.type === 1
          ? Math.abs(v.x - obstacle.x) > 35
          : Math.abs(v.x - (150 + 95 * Math.sin(d.frame / 50))) < 56
      ) {
        v.distance = v.checkpoint;
        v.air = 0;
        v.delay = 52;
        v.falls++;
        return;
      }
    }
    if (v.distance >= 365) v.finish = d.frame;
    if (v.distance >= 265) v.checkpoint = 265;
    else if (v.distance >= 115) v.checkpoint = 115;
  });
  if (d.frame < 5400 && d.p.some((v, i) => active(i) && !v.finish)) return;
  d.frame = 0;
  d.ready = false;
  if (trial && d.turn + 1 < s.players) {
    d.turn++;
    return;
  }
  d.turn = 0;
  const order = d.p
    .slice()
    .sort((a, b) => (a.finish || 5500) - (b.finish || 5500) || b.distance - a.distance);
  for (const p of d.p)
    p.score +=
      8 - order.findIndex((v) => (p.finish ? p.finish === v.finish : !v.finish && p.distance === v.distance));
  s.score = d.p[0].score;
  if (++d.heat === 3) {
    const high = Math.max(...d.p.map((p) => p.score));
    const winners = d.p.flatMap((p, i) => (p.score === high ? [i + 1] : []));
    s.end = winners.length > 1 ? "draw" : s.players === 1 ? (winners[0] === 1 ? "win" : "loss") : "done";
    s.winner = `★ ${winners.join(" + ")} · ${high}`;
  } else d.p = d.p.map((p, i) => fresh(i, p.score));
}
function Board(o: Options) {
  const surface = useRef<SVGSVGElement>(null),
    pads = usePads(),
    { d, act } = useLive<Race>(o, (s, d) => {
      if (s.players === 1 && !s.event && !d.frame && !pads[0].x && !pads[0].dash) return;
      step(s, d, pads);
    }),
    trial = o.run.mode === 0;
  const near = (p: Race["p"][number]) =>
    !p.air &&
    !p.delay &&
    course(o.run.level, d.heat).some(
      (b) => (o.run.mode !== 2 || b.type !== 1) && b.y > p.distance && b.y - p.distance <= 13,
    );
  const jump = () => {
    if (!o.paused) pads[0].dash = true;
  };
  return (
    <>
      <b>
        {Math.min(3, d.heat + 1)} / 3 · {Math.ceil(90 - d.frame / 60)} s ·{" "}
        {o.run.players === 1 && !d.frame
          ? o.t("Táhni do stran", "Drag sideways")
          : o.run.players === 1 && near(d.p[0])
            ? o.t("Klepni pro skok!", "Tap to jump!")
            : d.p
                .slice(0, o.run.players)
                .map((p, i) => `${i + 1}▸${p.score}`)
                .join(" · ")}
      </b>
      <svg ref={surface} role="img" aria-label={o.t("Trať", "Track")} className="stage" viewBox="0 0 300 420">
        {[115, 265, 365].map((y) => (
          <path
            key={y}
            d={`M0 ${395 - y}h300`}
            stroke={y === 365 ? "#363961" : "#fff"}
            strokeWidth="7"
            strokeDasharray="9 6"
          />
        ))}
        {course(o.run.level, d.heat).map((b) => (
          <g key={b.y} transform={`translate(0 ${395 - b.y})`}>
            {b.type === 0 ? (
              <text x="150" y="6" textAnchor="middle" fill="#245980">
                {(b.x < 145 ? "▶ " : "◀ ").repeat(12)}
              </text>
            ) : b.type === 1 ? (
              <g>
                {o.run.mode === 2 && (
                  <path d={`M${b.x - 8} 6l8 -12 8 12`} fill="none" stroke="#1b6658" strokeWidth="5" />
                )}
                <path
                  d={`M0 0H${b.x - 35}M300 0H${b.x + 35}`}
                  stroke="#b63422"
                  strokeWidth="13"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <rect
                x={94 + 95 * Math.sin(d.frame / 50)}
                y="-7"
                width="112"
                height="14"
                rx="7"
                fill="#d97531"
              />
            )}
          </g>
        ))}
        {d.p.map((p, i) =>
          trial && i < o.run.players && d.turn !== i ? null : (
            <g key={i} transform={`translate(${p.x} ${395 - p.distance})`}>
              {i < o.run.players && <path d="M-6 -34H6L0 -29Z" fill="#192a29" />}
              <ellipse cy="10" rx="10" ry="4" fill="#17244844" />
              {i < o.run.players && near(p) && <circle r="16" stroke="#ffed75" strokeWidth="4" fill="none" />}
              <Stamp name="runner" x={-2} y={p.air ? -27 : -14} size={27} />
              <circle
                cy={p.air ? -13 : 0}
                r="11"
                stroke={p.delay ? "red" : "white"}
                strokeWidth="2"
                fill={i < o.run.players ? ["#245980", "#b63422", "#79416c", "#815414"][i] : "#535978"}
              />
              <text textAnchor="middle" y={p.air ? -8 : 5} fill="white" fontSize="13">
                {i + 1}
              </text>
            </g>
          ),
        )}
      </svg>
      {d.ready ? (
        <Pads
          surface={surface}
          gesture="tap"
          players={trial ? 1 : o.run.players}
          paused={o.paused}
          pads={pads}
        >
          {o.run.players === 1 && (
            <button
              className="relayJump"
              data-ready={near(d.p[0])}
              disabled={o.paused || !!d.p[0].delay || !!d.p[0].air}
              onPointerDown={jump}
              onClick={(e) => {
                if (!e.detail) jump();
              }}
            >
              {o.t("Skok", "Jump")} ↑
            </button>
          )}
        </Pads>
      ) : (
        <button
          className="primary"
          onClick={() =>
            act((v) => {
              v.ready = true;
            })
          }
        >
          {o.t("Start", "Start")} {trial && d.turn + 1}
        </button>
      )}
    </>
  );
}
export const relay: Game = {
  id: "G55",
  max: 4,
  action: true,
  levels: 6,
  cats: [3, 4],
  title: ["Bláznivá štafeta", "Bouncy Relay"],
  goal: [
    "Získej ve třech závodech dohromady co nejvíc bodů. Čím dřív doběhneš, tím víc bodů bereš.",
    "Lead on points across three races. Human numbers start at one. Take turns in Easy.",
  ],
  hint: [
    "Táhni páčkou do stran. Před překážkou na páčku klepni. Když hraješ sám, můžeš i táhnout po trati a klepnout na Skok.",
    "Drag sideways to steer. Tap the stick to jump.",
  ],
  easy: ["Na trati se střídáte. Soupeři běží pomaleji.", "Take turns racing slower bots."],
  hard: [
    "Červenou brankou musíš proběhnout i při skoku.",
    "Faster bots. Steer between the red posts even when jumping.",
  ],
  init: () => ({ p: Array.from({ length: 8 }, (_, i) => fresh(i)), frame: 0, heat: 0, turn: 0, ready: true }),
  valid: (x, s) => {
    const a = schema.safeParse(x);
    return a.success && a.data.turn < s.players && a.data.heat < 3;
  },
  Board,
};
