import { Stamp } from "../../shared/ink";
import { useSwipe } from "../../shared/swipe";
import { z } from "zod";
import { random, type Game, type Options, type Run } from "../../core/rules";
import { useLive } from "../../shared/live";
import { Arrows, ahead, starts, shades, symbols } from "../../shared/arena";
const direction = z.int().min(0).max(3);
const snake = z.strictObject({
  dir: direction,
  next: direction,
  queued: direction.optional(),
  alive: z.boolean(),
  body: z.array(z.int().min(0).max(767)).min(1).max(768),
});
const schema = z.strictObject({
  frame: z.int().nonnegative(),
  elapsed: z.int().min(0).max(16).optional(),
  food: z.int().min(0).max(767),
  snakes: z.array(snake).min(1).max(4),
});
export type Field = z.infer<typeof schema>;
export function turn(d: Field, i: number, side: number, abs = false) {
  const v = d.snakes[i],
    dir = abs ? side : (v.next + side + 4) % 4;
  if (v.next % 2 === dir % 2 || v.queued !== undefined) return;
  if (v.next === v.dir) v.next = dir;
  else v.queued = dir;
}
export function advance(s: Run, d: Field) {
  const occupied = new Set(d.snakes.filter((v) => v.alive).flatMap((v) => v.body));
  const target = d.snakes.map((v, i) => {
    if (!v.alive) return -1;
    if (i >= s.players) {
      const cost = (a: number) => {
        const n = ahead(v.body[0], a);
        return n < 0 || occupied.has(n)
          ? 1e5
          : Math.abs((n % 32) - (d.food % 32)) + Math.abs(Math.floor(n / 32) - Math.floor(d.food / 32));
      };
      const dirs = [v.dir, (v.dir + 1) % 4, (v.dir + 3) % 4];
      v.next = dirs.sort((a, b) => cost(a) - cost(b))[0];
    }
    v.dir = v.next;
    v.next = v.queued ?? v.dir;
    delete v.queued;
    return ahead(v.body[0], v.dir);
  });
  const oldFood = d.food;
  d.snakes.forEach((v, i) => {
    const j = target[i];
    if (j < 0 || occupied.has(j) || target.indexOf(j) !== target.lastIndexOf(j)) {
      v.alive = false;
      return;
    }
    v.body.unshift(j);
    if (j !== oldFood) v.body.pop();
    else {
      const free = Array.from({ length: 768 }, (_, i) => i).filter(
        (i) => !occupied.has(i) && !target.includes(i),
      );
      if (!free.length) {
        s.end = "done";
        return;
      }
      d.food = free[random(s, free.length)];
    }
  });
  s.steps++;
  s.score = d.snakes[0].body.length - 3;
  const live = d.snakes.map((v, i) => ({ i, n: v.body.length, alive: v.alive })).filter((v) => v.alive);
  if (d.snakes.length === 1) {
    if (!live.length) s.end = "done";
    return;
  }
  if (live.length <= 1 || d.frame >= (s.event?.quick ? 2700 : 5400)) {
    const best = Math.max(...live.map((v) => v.n)),
      winners = live.filter((v) => v.n === best);
    s.end = winners.length === 1 ? (winners[0].i === 0 ? "win" : s.players === 1 ? "loss" : "done") : "draw";
    s.winner = winners.map((v) => symbols[v.i]).join(" + ") || "—";
  }
}
export function tick(s: Run, d: Field) {
  const speed = Math.max(
    5,
    [16, 12, 10][s.mode] - Math.floor((Math.max(...d.snakes.map((v) => v.body.length)) - 3) / 5),
  );
  d.frame++;
  d.elapsed = (d.elapsed ?? 0) + 1;
  if (d.elapsed >= speed) {
    d.elapsed = 0;
    advance(s, d);
  }
}
function Board(o: Options) {
  const { d, act } = useLive<Field>(o, tick),
    swipe = useSwipe((dir) => {
      if (o.run.players === 1) act((d) => turn(d, 0, dir, true));
    });
  return (
    <>
      <p>
        {d.snakes.map((v, i) => `${symbols[i]} ${v.alive ? v.body.length : "×"}`).join(" · ")}{" "}
        {d.snakes.length > 1 && `${Math.ceil((o.run.event?.quick ? 45 : 90) - d.frame / 60)} s`}
      </p>
      <svg role="img" aria-label={o.t("Louka", "Meadow")} className="arena" viewBox="0 0 320 240" {...swipe}>
        <Stamp name="snack" size={19} x={(d.food % 32) * 10 + 5} y={Math.floor(d.food / 32) * 10 + 5} />
        {d.snakes.map(
          (v, k) =>
            v.alive &&
            v.body.map((i, j) => (
              <g key={i} transform={`translate(${(i % 32) * 10} ${Math.floor(i / 32) * 10})`}>
                <rect width="10" height="10" rx={j ? 2 : 4} fill={shades[k]} />
                {j === 0 ? (
                  <g transform={`rotate(${v.next * 90} 5 5)`}>
                    <ellipse cx="5" cy="5" rx="7" ry="6.8" fill={shades[k]} stroke="#192b2a" />
                    <path d="M11 5H16L18 3M16 5L18 7" stroke="#b63422" strokeWidth={1.7} fill="none" />
                    <circle cx="7" cy="3" r="1.5" fill="white" />
                    <circle cx="7" cy="7" r="1.5" fill="white" />
                  </g>
                ) : (
                  <text x="5" y="7" textAnchor="middle" fill="white" fontSize="5">
                    {symbols[k]}
                  </text>
                )}
              </g>
            )),
        )}
      </svg>
      <Arrows players={o.run.players} t={o.t} turn={(i, n, abs) => act((d) => turn(d, i, n, abs))} />
      <small>
        {o.run.players === 1
          ? o.t("Přejeď prstem nebo klepni na šipku. Couvat nejde.", "Swipe or tap an arrow. No reversing.")
          : o.t("Šipky zatáčejí z pohledu hada.", "Turn relative to the head.")}
      </small>
    </>
  );
}
export const snakes: Game = {
  id: "G18",
  title: ["Hadí louka", "Snake Meadow"],
  cats: [3, 4],
  action: true,
  max: 4,
  levels: 2,
  goal: [
    "S každým soustem had vyroste. Nenarážej do stěn ani do hadů, včetně vlastního ocasu.",
    "Collect food and avoid walls and bodies. Solo 1 has no bots, solo 2 has three bots.",
  ],
  hint: [
    "Přejeď prstem tam, kam chceš zatočit. Když vás hraje víc, každý řídí svého hada dvěma šipkami.",
    "Swipe in solo. Use pairs of turn buttons together.",
  ],
  easy: ["Hadi se plazí pomaleji.", "Slower snakes."],
  hard: ["Hadi se plazí rychleji.", "Faster snakes."],
  init: (s) => ({
    frame: 0,
    food: s.players === 1 && s.level === 1 && s.mode !== 2 ? 32 * 4 + 13 : 32 * 11 + 15,
    snakes: starts.slice(0, s.players === 1 && s.level === 2 ? 4 : s.players).map((i, k) => {
      const dir = k === 0 || k === 3 ? 0 : 2;
      return { dir, next: dir, alive: true, body: [i, i + (dir ? 1 : -1), i + (dir ? 2 : -2)] };
    }),
  }),
  valid: (d, s) => {
    const result = schema.safeParse(d);
    return result.success && result.data.snakes.length >= s.players;
  },
  Board,
};
