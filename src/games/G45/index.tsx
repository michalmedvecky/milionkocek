import { useRef, useState } from "react";
import { Ink } from "../../shared/ink";
import { Apple, Bath, Shirt, Sun } from "lucide-react";
import { z } from "zod";
import type { Game, Options } from "../../core/rules";
const schema = z.strictObject({
  hat: z.int().min(0).max(7),
  acts: z.array(z.int().min(0).max(3)).max(4),
  stars: z.int().min(0).max(5),
  face: z.int().min(0).max(5),
  night: z.boolean(),
});
type Cloud = z.infer<typeof schema>;
function Board({ run, t, change }: Options) {
  const d = run.data as Cloud;
  const cloud = useRef<HTMLDivElement>(null),
    wash = useRef({ angle: 0, total: 0 });
  const [item, show] = useState<{ i: number; x: number; y: number }>();
  const tools = [Shirt, Apple, Bath],
    IconInHand = item && tools[item.i];
  const task = [0, 1, 2, 3].find((i) => !d.acts.includes(i)) ?? 4;
  function doIt(i: number) {
    const next = structuredClone(run),
      v = next.data as Cloud;
    if (i === 0) v.hat = (v.hat + 1) % 8;
    if (i === 3) v.stars = Math.min(5, v.stars + 1);
    if ((i !== 3 || v.stars === 5) && !v.acts.includes(i)) v.acts.push(i);
    v.face = i === 3 && v.stars === 5 ? 5 : i + 1;
    next.steps++;
    change(next, i + 3);
  }
  return (
    <>
      <p>
        {t(
          ["Klepni na tričko", "Dej mi jablko", "Klepni na vanu", "Chyť hvězdy", "Hotovo!"][task],
          ["Dress me", "Feed me", "Tap the bath", "Catch the stars", "All done!"][task],
        )}{" "}
        · {d.acts.length}/4 · {d.stars}/5 ★
      </p>
      {item && IconInHand && (
        <span
          className="lens"
          style={{
            left: item.x,
            top: item.y - 34,
            display: "grid",
            gridTemplateColumns: "1fr",
            gridTemplateRows: "1fr",
            placeItems: "center",
            color: "white",
            borderRadius: "50%",
          }}
        >
          <IconInHand size={32} />
        </span>
      )}
      <div ref={cloud} className={`cloud ${d.night ? "night" : ""}`}>
        <svg
          viewBox="0 0 300 300"
          aria-hidden="true"
          style={{ touchAction: "none" }}
          onPointerDown={(e) => {
            if (!e.isPrimary) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const r = e.currentTarget.getBoundingClientRect();
            wash.current = {
              total: 0,
              angle: Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2),
            };
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId) || !e.isPrimary) return;
            const r = e.currentTarget.getBoundingClientRect(),
              x = e.clientX - r.left - r.width / 2,
              y = e.clientY - r.top - r.height / 2;
            if (Math.hypot(x, y) < 12 || Math.hypot(x, y) > r.width * 0.48) return;
            const w = wash.current,
              angle = Math.atan2(y, x),
              delta = angle - w.angle;
            w.angle = angle;
            w.total += Math.atan2(Math.sin(delta), Math.cos(delta));
            if (Math.abs(w.total) > Math.PI * 1.65) {
              e.currentTarget.releasePointerCapture(e.pointerId);
              doIt(2);
            }
          }}
        >
          <path
            d="M80 225C13 226 13 135 72 135C66 30 227 24 231 137C297 137 286 225 226 225Z"
            fill="#fff1cd"
            stroke="#192a29"
            strokeWidth="5"
          />
          {[104, 196].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="163" rx="9" ry={d.face === 3 ? 2 : 11} fill="#192a29" />
              <circle cx={x} cy="186" r="10" fill="#ea9a89" />
            </g>
          ))}
          <path
            d={`M130 182Q150 ${190 + d.face * 5} 170 182`}
            fill={d.face === 2 ? "#f27991" : "none"}
            stroke="#192a29"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
        <span className="hat">
          <Ink name={`hat${d.hat}`} />
        </span>
        <button
          disabled={d.stars === 5}
          aria-label={t("Chytit hvězdu", "Catch star")}
          style={{ top: `${[6, 75, 12, 72, 5][d.stars % 5]}%`, left: `${[7, 50, 73, 4, 43][d.stars % 5]}%` }}
          onClick={() => doIt(3)}
        >
          <Ink size={40} name="toy11" />
        </button>
      </div>
      <div className="choices">
        {tools.map((Icon, i) => (
          <button
            key={i}
            aria-label={t(["Obléct", "Nakrmit", "Vykoupat"][i], ["Dress", "Feed", "Bathe"][i])}
            aria-pressed={d.acts.includes(i)}
            style={{ touchAction: "none", outline: task === i ? "3px solid #bc6629" : undefined }}
            onPointerDown={(e) => {
              if (!e.isPrimary) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              show({ i, x: e.clientX, y: e.clientY });
            }}
            onPointerMove={(e) => {
              if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId))
                show({ i, x: e.clientX, y: e.clientY });
            }}
            onLostPointerCapture={() => show(undefined)}
            onPointerUp={(e) => {
              if (!e.isPrimary) return;
              show(undefined);
              const r = cloud.current?.getBoundingClientRect();
              if (
                [r, e.currentTarget.getBoundingClientRect()].some(
                  (b) =>
                    b &&
                    e.clientX >= b.left &&
                    e.clientX <= b.right &&
                    e.clientY >= b.top &&
                    e.clientY <= b.bottom,
                )
              )
                doIt(i);
            }}
            onClick={(e) => {
              if (!e.detail) doIt(i);
            }}
          >
            <Icon />
          </button>
        ))}
        <button
          aria-label={t("Pozadí", "Background")}
          onClick={() => change({ ...run, data: { ...d, night: !d.night } })}
        >
          <Sun />
        </button>
      </div>
      <button
        onClick={() => change({ ...run, score: d.acts.length, end: d.acts.length === 4 ? "win" : "saved" })}
      >
        {t("Uložit obláček", "Save cloud")}
      </button>
    </>
  );
}
export const cloud: Game = {
  id: "G45",
  cats: [5, 8],
  creative: true,
  title: ["Můj obláček", "My Cloud"],
  variants: [
    ["Ráno", "Morning"],
    ["Den", "Day"],
    ["Noc", "Night"],
  ],
  goal: [
    "Postarej se o obláček a zkus s ním chytit pět hvězd.",
    "Dress, feed and wash your cloud. Catch five stars.",
  ],
  hint: [
    "Klepni na tričko, jablko a vanu. Tyhle tři věci můžeš na obláček i přetáhnout. Pak klepej na hvězdy.",
    "Tap accessories, apple, bath and star.",
  ],
  easy: ["Obláček si hraje za světla.", "Light background."],
  hard: ["Obláček si hraje na noční obloze.", "Night sky."],
  init: (s) => ({ hat: s.mode, acts: [], stars: 0, face: 0, night: s.mode === 2 }),
  valid: (d) => schema.safeParse(d).success,
  Board,
};
