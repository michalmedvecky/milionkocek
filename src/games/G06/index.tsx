import { z } from "zod";
import { random, type Game, type Options } from "../../core/rules";
import { Grid } from "../../shared/grid";
export function near(a: number, b: number, n: number) {
  return Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1;
}
export function paths(level: number, mode: number) {
  const n = Math.min(9, Math.max(5, 5 + Math.floor((level - 1) / 8) + mode - 1));
  const s = { seed: level * 5149 + mode };
  let walk = Array.from({ length: n * n }, (_, i) => (Math.floor(i / n) % 2 ? i + n - 1 - 2 * (i % n) : i));
  for (let i = 0; i < n * 30; i++) {
    const choices = walk.flatMap((v, k) => (k > 1 && near(walk[0], v, n) ? [k] : []));
    const k = choices[random(s, choices.length)];
    if (k) walk = walk.slice(0, k).reverse().concat(walk.slice(k));
    if (random(s, 2)) walk.reverse();
  }
  const solution: number[][] = [];
  while (walk.length >= n + 4) solution.push(walk.splice(0, 3 + random(s, n - 1)));
  solution.push(walk);
  return { n, solution };
}
type Sky = { trails: number[][]; active: number };
const hues = [
  "#efb73b",
  "#99c9c1",
  "#ea9a89",
  "#c3ce85",
  "#d6bade",
  "#ff7964",
  "#63b8ff",
  "#fff48a",
  "#f9b9ff",
  "#80efe4",
  "#ffc595",
  "#ffffff",
];
export function complete(d: Sky, solution: number[][], n: number) {
  return (
    d.trails.every(
      (p, i) =>
        p.length > 1 && [p[0], p.at(-1)].every((x) => x === solution[i][0] || x === solution[i].at(-1)),
    ) && new Set(d.trails.flat()).size === n * n
  );
}
function Board({ run, t, change }: Options) {
  const { n, solution } = paths(run.level, run.mode),
    d = run.data as Sky;
  const end = (i: number) => solution.findIndex((p) => p[0] === i || p.at(-1) === i);
  const filled = d.trails.flat().length;
  const connected = d.trails.filter((path, i) => path.length > 1 && end(path.at(-1) ?? -1) === i).length;
  function tap(i: number, drag = false) {
    if (i < 0 || i >= n * n) return;
    const next = structuredClone(run),
      z = next.data as Sky,
      k = end(i),
      a = z.active,
      p = z.trails[a];
    if (!drag && p?.length && p.at(-1) === i && p.length > 1) return;
    if (drag && p?.length) {
      const last = p[p.length - 1];
      if (last === i || (last % n !== i % n && Math.floor(last / n) !== Math.floor(i / n))) return;
      const delta = Math.sign(i - last) * (last % n === i % n ? n : 1);
      for (let j = last + delta; j !== i; j += delta) {
        if (end(j) >= 0 || z.trails.some((q, h) => h !== a && q.includes(j))) return;
        if (p.includes(j)) p.splice(p.indexOf(j) + 1);
        else if (p.length === 1 || end(p[p.length - 1]) < 0) p.push(j);
        else return;
      }
    }
    const used = z.trails.findIndex((q) => q.includes(i));
    if (p?.length && near(p[p.length - 1], i, n) && (k < 0 || k === a) && (used === -1 || used === a)) {
      if (p.includes(i)) p.splice(p.indexOf(i) + 1);
      else if (p.length === 1 || end(p[p.length - 1]) < 0) p.push(i);
    } else if (!drag && k >= 0) {
      if (z.trails[k].length > 1 && !confirm(t("Překreslit stezku?", "Redraw path?"))) return;
      z.trails[k] = [i];
      z.active = k;
    } else if (!drag && used >= 0) {
      z.trails[used].splice(z.trails[used].indexOf(i) + 1);
      z.active = used;
    } else return;
    next.steps++;
    next.score = z.trails.flat().length;
    if (complete(z, solution, n)) next.end = "win";
    change(next);
  }
  return (
    <>
      <p>
        {!filled
          ? t("Začni na písmenu a táhni ke stejnému.", "Drag between matching letters.")
          : connected === solution.length && filled < n * n
            ? t("Zaplň i zbývající pole", "Extend a path")
            : `${t("Spojeno", "Connected")} ${connected}/${solution.length}`}{" "}
        · {filled}/{n * n}
      </p>
      <Grid
        style="sky"
        n={n}
        press={(i) => tap(i)}
        drag={(_, i) => tap(i, true)}
        label={(i) => `${i + 1} · ${end(i) < 0 ? t("Pole", "Cell") : String.fromCharCode(65 + end(i))}`}
        render={(i) => {
          const k = end(i),
            j = d.trails.findIndex((q) => q.includes(i)),
            color = hues[(k < 0 ? j : k) % hues.length],
            path = d.trails[j];
          return (
            <svg viewBox="0 0 40 40" aria-hidden="true">
              {path?.map(
                (q, x) =>
                  Math.abs(x - path.indexOf(i)) === 1 && (
                    <line
                      key={q}
                      x1={20}
                      y1={20}
                      x2={20 + 22 * ((q % n) - (i % n))}
                      y2={20 + 22 * (Math.floor(q / n) - Math.floor(i / n))}
                      stroke={color}
                      strokeWidth={6}
                      strokeDasharray={j % 2 ? "7 2" : undefined}
                      strokeLinecap="round"
                    />
                  ),
              )}
              {j === d.active && path?.at(-1) === i && k < 0 && (
                <circle cx="20" cy="20" r="7" stroke="#fff1cd" strokeWidth="3" fill={color} />
              )}
              {k >= 0 && (
                <>
                  <circle
                    cx="20"
                    cy="20"
                    r="15"
                    fill={color}
                    stroke={d.active === k ? "#fff1cd" : "none"}
                    strokeWidth="3"
                  />
                  <text x="20" y="26" textAnchor="middle" fill="#23204a" fontSize="18">
                    {String.fromCharCode(65 + k)}
                  </text>
                </>
              )}
            </svg>
          );
        }}
      />
      <div className="choices">
        <button
          disabled={!d.trails[d.active]?.length}
          onClick={() => {
            const trails = structuredClone(d.trails);
            trails[d.active].pop();
            change({ ...run, score: trails.flat().length, data: { ...d, trails } });
          }}
        >
          {t("Krok zpět", "Undo")}
        </button>
        <button
          disabled={!d.trails.some((p) => p.length)}
          onClick={() => {
            if (confirm(t("Smazat všechny stezky?", "Clear all paths?")))
              change({ ...run, score: 0, data: { trails: solution.map(() => []), active: -1 } });
          }}
        >
          {t("Smazat stopy", "Clear paths")}
        </button>
      </div>
    </>
  );
}
export const sky: Game = {
  id: "G06",
  title: ["Světelné stezky", "Star Trails"],
  levels: 40,
  cats: [2, 6],
  goal: [
    "Spoj dvojice stejných písmen. Cesty musí zaplnit všechna políčka a nesmějí se křížit.",
    "Connect identical letters without crossing. Fill every square.",
  ],
  hint: [
    "Táhni prstem od jednoho písmene ke druhému. Když se vrátíš po své čáře, kus cesty smažeš.",
    "Drag from a letter or tap each cell. Backtrack to shorten.",
  ],
  easy: ["Začneš na menší mřížce.", "Smaller grid, minimum 5 × 5."],
  hard: ["Na největších mapách tě čeká až 9 × 9 polí.", "Larger grid, maximum 9 × 9."],
  init: (s) => ({ trails: paths(s.level, s.mode).solution.map(() => []), active: -1 }),
  valid: (d, s) => {
    const { n, solution } = paths(s.level, s.mode);
    return z
      .strictObject({
        trails: z
          .array(
            z
              .array(
                z
                  .int()
                  .min(0)
                  .max(n * n - 1),
              )
              .max(n * n),
          )
          .length(solution.length),
        active: z
          .int()
          .min(-1)
          .max(solution.length - 1),
      })
      .safeParse(d).success;
  },
  Board,
};
