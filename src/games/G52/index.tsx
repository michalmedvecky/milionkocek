import { useRef } from "react";
import { Stamp, Ink } from "../../shared/ink";
import { z } from "zod";
import { random, type Run, type Options, type Game } from "../../core/rules";
import { useLive } from "../../shared/live";
export const units = [
  { symbol: "♟", cost: 2, hp: 6, speed: 32, power: 2, range: 15 },
  { symbol: "♞", cost: 3, hp: 8, speed: 52, power: 3, range: 16 },
  { symbol: "♝", cost: 3, hp: 5, speed: 23, power: 2, range: 64 },
  { symbol: "♜", cost: 4, hp: 19, speed: 16, power: 3, range: 20 },
  { symbol: "♛", cost: 5, hp: 11, speed: 26, power: 4, range: 53 },
  { symbol: "♚", cost: 5, hp: 22, speed: 18, power: 5, range: 15 },
];
const bit = z.literal([0, 1]),
  index = z.int().min(0).max(5);
const schema = z.strictObject({
  frame: z.int(),
  selected: z.array(index).length(2),
  energy: z.array(z.int().min(0).max(10)).length(2),
  hp: z.array(z.int()).length(6),
  army: z
    .array(z.strictObject({ type: index, side: bit, lane: bit, y: z.number(), life: z.int(), wait: z.int() }))
    .max(120),
});
export type War = z.infer<typeof schema>;
type Side = 0 | 1;
export function deploy(d: War, side: Side, lane: Side) {
  const type = d.selected[side],
    u = units[type];
  if (d.energy[side] < u.cost || d.army.length >= 120) return;
  d.energy[side] -= u.cost;
  d.army.push({ side, lane, type, life: u.hp, y: side ? 36 : 264, wait: 0 });
}
const towerY = (s: Run, side: number) => (side ? 35 + s.level * 9 : 265 - s.level * 9);
export function step(s: Run, d: War) {
  d.frame++;
  if (d.frame % 120 === 0) d.energy = d.energy.map((n) => Math.min(10, n + 1));
  if (s.players === 1 && d.frame % [228, 137, 81][s.mode] === 0) {
    d.selected[1] = random(s, 6);
    let lane = s.mode === 2 && d.hp[0] !== d.hp[1] ? Number(d.hp[1] < d.hp[0]) : random(s, 2);
    // Defend the more exposed bridge before the attackers reach a tower.
    const danger = d.army
      .filter((a) => a.side === 0 && a.y < 185 && !d.army.some((b) => b.side === 1 && a.lane === b.lane))
      .sort((a, b) => a.y - b.y)[0];
    if (s.mode === 2 && danger) {
      lane = danger.lane;
      d.selected[1] = danger.type === 2 ? 1 : 2;
    }
    deploy(d, 1, lane ? 1 : 0);
  }
  const losses = d.hp.map(() => 0),
    hits = d.army.map(() => 0);
  for (const a of d.army) {
    const u = units[a.type],
      opp = 1 - a.side;
    const nearest = d.army
      .filter((b) => b.side === opp && b.lane === a.lane)
      .sort((b, c) => Math.abs(a.y - b.y) - Math.abs(a.y - c.y))[0];
    const target = opp * 3 + a.lane,
      tower = d.hp[target] > 0;
    const y = tower ? towerY(s, opp) : opp ? 14 : 286;
    const inRange = nearest && Math.abs(nearest.y - a.y) <= u.range;
    if (a.wait) a.wait--;
    if (!inRange && Math.abs(a.y - y) > u.range) a.y += ((a.side ? 1 : -1) * u.speed) / 60;
    else if (!a.wait) {
      a.wait = 48;
      if (inRange) hits[d.army.indexOf(nearest)] += u.power;
      else losses[tower ? target : opp * 3 + 2] += u.power;
    }
  }
  if (d.frame % 54 === 0)
    for (const side of [0, 1])
      for (const lane of [0, 1]) {
        if (d.hp[side * 3 + lane] <= 0) continue;
        const i = d.army.findIndex(
          (a) => a.side !== side && a.lane === lane && Math.abs(a.y - towerY(s, side)) <= 65,
        );
        if (i >= 0) hits[i] += 2;
      }
  d.army = d.army.filter((v, i) => {
    v.life -= hits[i];
    return v.life > 0;
  });
  d.hp = d.hp.map((n, i) => Math.max(0, n - losses[i]));
  const total = (i: number) => d.hp[i] + d.hp[i + 1] + d.hp[i + 2];
  s.score = 108 - total(3);
  if (!d.hp[2] || !d.hp[5] || d.frame >= 10800) {
    const diff = !d.hp[2] || !d.hp[5] ? d.hp[2] - d.hp[5] : total(0) - total(3);
    s.end = !diff ? "draw" : diff > 0 ? "win" : s.players === 1 ? "loss" : "done";
    s.winner = diff ? `${diff > 0 ? "◆" : "●"} · ${total(0)} – ${total(3)}` : "=";
  }
}
function Board(o: Options) {
  const solo = o.run.players === 1;
  const { d, act } = useLive<War>(o, (s, d) => {
    if (!solo || d.frame || d.army.length) step(s, d);
  });
  const names = o.t("Pěšec,Jezdec,Střelec,Věž,Dáma,Král", "Pawn,Knight,Bishop,Rook,Queen,King").split(",");
  const fingers = useRef(new Map<number, { side: Side; lane: Side | null }>());
  function aim(e: React.PointerEvent<SVGSVGElement>, start = false) {
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()?.inverse(),
    );
    const side = !solo && y < 150 ? 1 : 0;
    if (
      start &&
      e.button === 0 &&
      side < o.run.players &&
      ![...fingers.current.values()].some((p) => p.side === side)
    ) {
      e.currentTarget.setPointerCapture(e.pointerId);
      fingers.current.set(e.pointerId, { side, lane: null });
    }
    const p = fingers.current.get(e.pointerId);
    if (p)
      p.lane =
        side === p.side &&
        y >= 0 &&
        y <= 300 &&
        (solo || Math.abs(y - 150) > 24) &&
        Math.min(Math.abs(x - 80), Math.abs(x - 220)) < 48
          ? x < 150
            ? 0
            : 1
          : null;
    return p;
  }
  function bar(i: Side) {
    const selected = units[d.selected[i]];
    const wait = selected.cost - d.energy[i];
    return (
      <div className="fortbar" style={{ transform: i ? "rotate(180deg)" : "" }}>
        <div>
          {names[d.selected[i]]} · ⚡{d.energy[i]} ·{" "}
          {wait > 0 ? (
            `${o.t("Počkej ", "Wait ") + Math.ceil((wait * 120 - (d.frame % 120)) / 60)} s`
          ) : (
            <>
              {o.t("Dosah", "Range")} {selected.range} · {selected.hp} ♥
            </>
          )}
        </div>
        <div>
          {units.map((u, j) => (
            <button
              key={u.symbol}
              aria-label={`${names[j]} · ${u.cost} ⚡`}
              data-costly={d.energy[i] < u.cost}
              onClick={() =>
                act((v) => {
                  v.selected[i] = j;
                })
              }
              aria-pressed={j === d.selected[i]}
            >
              <Ink name={`w${"pnbrqk"[j]}`} size={21} />
              <small>{u.cost}</small>
            </button>
          ))}
        </div>
        <div>
          {([0, 1] as const).map((l) => (
            <button
              key={l}
              disabled={d.energy[i] < units[d.selected[i]].cost}
              onPointerDown={() => act((v) => deploy(v, i, i ? (l ? 0 : 1) : l))}
              onClick={(e) => {
                if (!e.detail) act((v) => deploy(v, i, i ? (l ? 0 : 1) : l));
              }}
            >
              {l ? "↗" : "↖"} {solo ? (l ? o.t("Vpravo", "Right") : o.t("Vlevo", "Left")) : ""}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <>
      {o.run.players === 2 ? bar(1) : null}
      <b>
        {solo && !d.frame ? (
          o.t("Hraješ za modré. Vyber most.", "Send a piece from below across a bridge.")
        ) : (
          <>
            {Math.ceil(180 - d.frame / 60)} s{" "}
            {solo && d.frame < 360 && o.t("· Číslo u figurky je cena v ⚡", "· Each piece costs ⚡")}
          </>
        )}
      </b>
      <svg
        role="img"
        aria-label={o.t("Pevnosti", "Forts")}
        viewBox="0 0 300 300"
        className="tankmap"
        onPointerDown={(e) => aim(e, true)}
        onPointerMove={(e) => aim(e)}
        onPointerUp={(e) => {
          const p = aim(e);
          fingers.current.delete(e.pointerId);
          if (p && p.lane !== null) {
            const { lane, side } = p;
            act((v) => deploy(v, side, lane));
          }
        }}
        onPointerCancel={(e) => fingers.current.delete(e.pointerId)}
        onLostPointerCapture={(e) => fingers.current.delete(e.pointerId)}
        style={{
          touchAction: "none",
          maxHeight: o.run.players === 2 ? "var(--fort-height,36dvh)" : "48dvh",
        }}
      >
        {[80, 220].map((x) => (
          <path key={x} d={`M${x} 20v260`} stroke="#ead19e" strokeWidth="54" strokeDasharray="8 1" />
        ))}
        {[...fingers.current.values()].map(
          ({ side, lane }) =>
            lane !== null && (
              <rect
                key={side}
                x={lane ? 188 : 48}
                y={solo ? 8 : side ? 8 : 174}
                width={64}
                height={solo ? 284 : 118}
                fill={d.energy[side] >= units[d.selected[side]].cost ? "#1c986377" : "#ec4d3477"}
                stroke="#192a29"
                strokeDasharray="5 4"
              />
            ),
        )}
        {d.hp.map((hp, i) => (
          <g
            key={i}
            style={{ display: hp ? "" : "none" }}
            transform={`translate(${[80, 220, 150][i % 3]} ${i % 3 === 2 ? (i > 2 ? 15 : 285) : towerY(o.run, Number(i > 2))})`}
          >
            <Stamp name={i > 2 ? "keep1" : "keep0"} size={i % 3 === 2 ? 46 : 62} y={-1} />
            <text textAnchor="middle" y="9" fontSize="13" fill="white">
              {hp}
            </text>
          </g>
        ))}
        {d.army.map((a, i) => (
          <g key={i} transform={`translate(${80 + 140 * a.lane + ((i % 3) - 1) * 6} ${a.y})`}>
            <circle r="12" fill={a.side ? "#b63422" : "#245980"} />
            <Stamp name={`w${"pnbrqk"[a.type]}`} size={22} />
            <path d={`M-10 -14h${(20 * a.life) / units[a.type].hp}`} stroke="white" strokeWidth="3" />
          </g>
        ))}
      </svg>
      {bar(0)}
    </>
  );
}
export const castles: Game = {
  id: "G52",
  max: 2,
  levels: 3,
  action: true,
  cats: [3, 4, 6],
  title: ["Mosty a bašty", "Bridges and Bastions"],
  goal: [
    "Zboř soupeřovu baštu. Po třech minutách rozhodne, čí hrad je méně poškozený.",
    "Break the main fort or lead on strength after three minutes.",
  ],
  hint: [
    "Vyber figurku a šipkou ji pošli přes most. Nejdřív znič věž, pak hrad uprostřed. Každé dvě sekundy získáš jeden bod energie.",
    "Pick a piece and tap a lane near your castle or an arrow. Gain energy every two seconds.",
  ],
  easy: ["Soupeř útočí méně často.", "Slower bot."],
  hard: ["Soupeř útočí na slabší věž.", "Bot targets weaker towers."],
  init: () => ({ frame: 0, energy: [5, 5], selected: [0, 0], hp: [30, 30, 48, 30, 30, 48], army: [] }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
