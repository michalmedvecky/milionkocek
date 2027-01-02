import { Stamp } from "../../shared/ink";
import { useSwipe } from "../../shared/swipe";
import { z } from "zod";
import type { Game, Options, Run } from "../../core/rules";
import { useLive } from "../../shared/live";
import { Arrows, ahead, shades, starts, symbols } from "../../shared/arena";
const pawn = z.strictObject({
  pos: z.int().min(0).max(767),
  dir: z.int().min(0).max(3),
  next: z.int().min(0).max(3).optional(),
  queued: z.int().min(0).max(3).optional(),
  trail: z.array(z.int().min(0).max(767)).max(768),
});
const schema = z.strictObject({
  frame: z.int().nonnegative(),
  map: z.array(z.int().min(-1).max(3)).length(768),
  p: z.array(pawn).min(2).max(4),
});
export type Islands = z.infer<typeof schema>;
export function enclose(map: number[], i: number, trail: number[]) {
  const walls = new Set([...trail, ...map.flatMap((v, k) => (v === i ? [k] : []))]);
  const outside = new Set<number>();
  for (let k = 0; k < 768; k++)
    if ((k < 32 || k >= 736 || k % 32 === 0 || k % 32 === 31) && !walls.has(k)) outside.add(k);
  for (const k of outside)
    for (let dir = 0; dir < 4; dir++) {
      const j = ahead(k, dir);
      if (j >= 0 && !walls.has(j)) outside.add(j);
    }
  return map.flatMap((v, k) => (!outside.has(k) && v !== i ? [k] : []));
}
export function steer(p: Islands["p"][number], n: number, abs = false) {
  const cur = p.next ?? p.dir,
    dir = abs ? n : (cur + n + 4) % 4;
  if (
    dir === cur ||
    p.queued !== undefined ||
    (dir % 2 === cur % 2 && (p.trail.length > 0 || p.next !== undefined))
  )
    return;
  if (p.next === undefined) p.next = dir;
  else p.queued = dir;
}
export function move(s: Run, d: Islands) {
  const resting = (i: number) => i >= s.players && s.mode === 0 && s.steps % 3 === 2;
  for (const [i, p] of d.p.entries()) {
    if (resting(i)) continue;
    if (p.next !== undefined) {
      p.dir = p.next;
      p.next = p.queued;
      delete p.queued;
    }
    if (i >= s.players) {
      if (p.trail.length && p.trail.length % (s.mode === 0 ? 3 : 5) === 0) p.dir = (p.dir + 1) % 4;
      else if (!p.trail.length && p.pos === starts[i]) p.dir = i % 2 ? 2 : 0;
    }
    if (ahead(p.pos, p.dir) < 0) p.dir = (p.dir + 1) % 4;
    if (ahead(p.pos, p.dir) < 0) p.dir = (p.dir + 1) % 4;
    p.pos = ahead(p.pos, p.dir);
  }
  const proposals = new Map<number, number>();
  const cut = d.p.map((p, i) => d.p.some((q, j) => (i !== j || !resting(i)) && p.trail.includes(q.pos)));
  for (const [i, p] of d.p.entries()) {
    if (cut[i]) {
      p.pos = starts[i];
      delete p.next;
      delete p.queued;
      p.trail = [];
      continue;
    }
    if (d.map[p.pos] === i && p.trail.length) {
      for (const k of enclose(d.map, i, p.trail)) proposals.set(k, proposals.has(k) ? -1 : i);
      p.trail = [];
    } else if (!resting(i) && d.map[p.pos] !== i) p.trail.push(p.pos);
  }
  for (const [k, i] of proposals) if (i !== -1 && !starts.includes(k)) d.map[k] = i;
  const scores = d.p.map((_, i) => d.map.filter((k) => k === i).length);
  s.score = scores[0];
  s.steps++;
  if (d.frame >= (s.event?.quick ? 2700 : 5400)) {
    const best = Math.max(...scores);
    s.end = scores.filter((v) => v === best).length > 1 ? "draw" : s.score === best ? "win" : "done";
    s.winner = scores.join(" – ");
  }
}
function Board(o: Options) {
  const live = useLive<Islands>(o, (s, d) => {
    if (++d.frame % [15, 12, 9][s.mode] === 0) move(s, d);
  });
  const a = live.d;
  const swipe = useSwipe((dir) => {
    if (o.run.players === 1)
      live.act((d) => {
        steer(d.p[0], dir, true);
      });
  });
  return (
    <>
      <p>
        {Math.ceil((o.run.event?.quick ? 45 : 90) - a.frame / 60)} s ·{" "}
        {a.p
          .map((_, i) => `${symbols[i] + Math.round(a.map.filter((v) => v === i).length / 7.68)}%`)
          .join(" ")}
      </p>
      <svg
        role="img"
        aria-label={o.t("Ostrovy", "Islands")}
        className="arena flags"
        {...swipe}
        viewBox="0 0 320 240"
      >
        {a.map.map(
          (v, k) =>
            v >= 0 && (
              <rect
                key={k}
                x={(k % 32) * 10}
                y={Math.floor(k / 32) * 10}
                width="10"
                height="10"
                fill={shades[v]}
                opacity=".6"
              />
            ),
        )}
        {a.p.map((p, i) => (
          <g key={i} fill={shades[i]}>
            <Stamp
              name={`flag${i}`}
              x={(starts[i] % 32) * 10 + 5}
              y={Math.floor(starts[i] / 32) * 10 - 7}
              size={27}
            />
            <text
              x={(starts[i] % 32) * 10 + 5}
              y={Math.floor(starts[i] / 32) * 10 + 9}
              fill="white"
              fontSize="10"
              textAnchor="middle"
            >
              {symbols[i]}
            </text>
            {p.trail.map((v) => (
              <rect
                key={v}
                x={(v % 32) * 10 + 2}
                y={Math.floor(v / 32) * 10 + 2}
                width="7"
                height="7"
                rx="3"
                stroke="#fff1cd"
              />
            ))}
            <path
              d="M-8 -8 12 0 -8 8 -4 0Z"
              stroke="#fff"
              strokeWidth="1.5"
              transform={`translate(${(p.pos % 32) * 10 + 5} ${Math.floor(p.pos / 32) * 10 + 5}) rotate(${(p.next ?? p.dir) * 90})`}
            />
          </g>
        ))}
      </svg>
      <Arrows
        players={o.run.players}
        t={o.t}
        turn={(i, n, abs) =>
          live.act((a) => {
            const p = a.p[i];
            steer(p, n, abs);
          })
        }
      />
      <small>
        {o.run.players === 1 && a.frame < 540
          ? o.t(
              "Jsi modrá šipka. Zatoč a vrať se na modrou plochu.",
              "You’re blue. Turn back into your own colour.",
            )
          : o.t("Uzavři cestu návratem na svůj ostrov.", "Return to your color to claim land.")}
      </small>
    </>
  );
}
export const flags: Game = {
  id: "G19",
  title: ["Ostrovy vlajek", "Flag Islands"],
  action: true,
  cats: [3, 4],
  max: 4,
  goal: [
    "Za 90 sekund vyhrává ten, kdo má největší ostrov.",
    "Loop back to your base. The largest island after 90 seconds wins.",
  ],
  hint: [
    "Šipkami vyjeď ze své barvy a obloukem se vrať. Získáš plochu uvnitř. Pozor, soupeř ti může přetnout stopu.",
    "Turn using arrows. Cross a rival trail before it closes.",
  ],
  easy: ["Proti tobě hraje jen jeden pomalejší soupeř.", "One slower rival in solo."],
  hard: ["Všichni se pohybují rychleji.", "Faster movement."],
  init: (s) => {
    const p = starts
      .slice(0, s.players === 1 ? [2, 4, 4][s.mode] : s.players)
      .map((pos, i) => ({ pos, dir: i === 0 || i === 3 ? 0 : 2, trail: [] }));
    return {
      frame: 0,
      p,
      map: Array.from({ length: 768 }, (_, k) =>
        p.findIndex(
          (v) =>
            Math.abs((k % 32) - (v.pos % 32)) <= 1 &&
            Math.abs(Math.floor(k / 32) - Math.floor(v.pos / 32)) <= 1,
        ),
      ),
    };
  },
  valid: (d, s) => {
    const x = schema.safeParse(d);
    return x.success && x.data.p.length >= s.players;
  },
  Board,
};
