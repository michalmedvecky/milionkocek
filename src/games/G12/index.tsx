import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Repeat } from "lucide-react";
import type { Game, Options } from "../../core/rules";
import { canPop, aim, fire, init, schema, point, type Bay } from "./rules";
const colors = ["", "#f28c77", "#89c9e2", "#efb73b", "#a9c662", "#c7aecf"];
function Pearl({ x, y, v }: { x: number; y: number; v: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="19" fill={colors[v]} stroke="#192a29" strokeWidth="1.5" />
      <path
        d="M-15 -4Q-13 -13 -6 -14M10 12L14 8"
        stroke="#fff1cd"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />

      <text textAnchor="middle" fill="#132443" y="6" fontSize="16">
        {v}
      </text>
    </g>
  );
}
const clamp = (x: number) => Math.max(-1.16, Math.min(1.16, x));
function Board({ run, t, paused, change }: Options) {
  const d = run.data as Bay,
    [angle, set] = useState(0);
  const path = aim(d, angle);
  const match = run.mode !== 2 && canPop(d, path.index);
  function shot(a: number) {
    if (!paused) change(fire(run, a), 7);
  }
  function dir(e: React.PointerEvent<SVGSVGElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    return clamp(
      Math.atan2(
        ((e.clientX - b.left) * 320) / b.width - 160,
        Math.max(1, 464 - ((e.clientY - b.top) * 500) / b.height),
      ),
    );
  }
  useEffect(() => {
    if (paused) return;
    const fn = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) shot(angle);
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        set(clamp(angle + (e.key === "ArrowLeft" ? -0.04 : 0.04)));
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  });
  return (
    <>
      <p>
        {t("Bubliny", "Bubbles")} {d.grid.filter(Boolean).length} · {t("Střely naprázdno", "Misses")} {d.miss}
        /{[7, 5, 4][run.mode]}
      </p>
      <svg
        role="img"
        aria-label={t("Míření", "Aim")}
        viewBox="0 0 320 500"
        className="bay"
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          set(dir(e));
        }}
        onPointerMove={(e) => {
          if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId)) set(dir(e));
        }}
        onPointerUp={(e) => {
          if (!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const b = e.currentTarget.getBoundingClientRect();
          if (
            e.clientY < b.top - 8 ||
            e.clientY > b.bottom + 8 ||
            e.clientX < b.left - 12 ||
            e.clientX > b.right + 12
          )
            return;
          shot(dir(e));
        }}
      >
        <polyline
          points={path.pts.map((p) => p.join(",")).join(" ")}
          stroke="white"
          fill="none"
          strokeWidth="3"
          strokeDasharray="4 7"
        />
        {d.grid.map((v, i) =>
          v ? <Pearl key={i} x={point(i, d.odd)[0]} y={point(i, d.odd)[1]} v={v} /> : null,
        )}
        {path.index >= 0 && (
          <g opacity=".74">
            <Pearl x={point(path.index, d.odd)[0]} y={point(path.index, d.odd)[1]} v={d.next} />
            <circle
              cx={point(path.index, d.odd)[0]}
              cy={point(path.index, d.odd)[1]}
              r="18"
              stroke={match ? "#ffdb54" : "white"}
              strokeWidth={match ? 5 : 3}
              strokeDasharray={match ? undefined : "5 4"}
              fill="none"
            />
          </g>
        )}
        <path d="M0 400H320" stroke="#ff9eae" strokeWidth={3} strokeDasharray="9 3" />
        <Pearl x={160} y={464} v={d.next} />
      </svg>
      <div className="choices">
        <button aria-label={t("Vlevo", "Left")} onClick={() => set(clamp(angle - 0.035))}>
          <ArrowLeft />
        </button>
        <button onClick={() => shot(angle)}>{t("Vystřelit", "Fire")}</button>
        <button aria-label={t("Vpravo", "Right")} onClick={() => set(clamp(angle + 0.035))}>
          <ArrowRight />
        </button>
        <button
          aria-label={t("Vyměnit bublinu", "Swap bubble")}
          disabled={d.swapped}
          onClick={() => change({ ...run, data: { ...d, swapped: true, next: d.reserve, reserve: d.next } })}
        >
          <Repeat />
          <span style={{ background: colors[d.reserve], padding: "3px 8px", borderRadius: "50%" }}>
            {d.reserve}
          </span>
        </button>
      </div>
      <small>
        {match
          ? t("Žlutý kroužek značí zásah. Vystřel!", "Gold ring means a match. Fire!")
          : t(
              "Miř na stejnou barvu. Dvojicí šipek vyměníš bublinu.",
              "Aim for the same colour. Swap with the circular arrows.",
            )}
      </small>
    </>
  );
}
export const bay: Game = {
  id: "G12",
  title: ["Zátoka bublin", "Bubble Bay"],
  cats: [2, 3],
  levels: 25,
  goal: [
    "Odstraň všechny bubliny, než se dotknou červené čáry. Po sérii střel naprázdno přibude řada.",
    "Match at least three pearls to clear the ceiling before reaching the red line.",
  ],
  hint: [
    "Táhni prstem a zamiř. Zvednutím prstu vystřelíš. Spoj aspoň tři bubliny stejné barvy, aby praskly.",
    "Drag and release. Bounce off walls or swap the reserve once per turn.",
  ],
  easy: ["Nová řada přibude po sedmi střelách naprázdno.", "A row appears after seven misses."],
  hard: ["Nová řada přibude už po čtyřech střelách naprázdno.", "A row appears after four misses."],
  init,
  valid: (d) => schema.safeParse(d).success,
  Board,
};
