import { useEffect } from "react";
import { ChevronLeft, ChevronRight, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import type { Text } from "../core/rules";
export const shades = ["#245980", "#b63422", "#79416c", "#815414"];
export const symbols = ["●", "▲", "◆", "■"];
export const starts = [4 + 4 * 32, 27 + 19 * 32, 27 + 4 * 32, 4 + 19 * 32];
export const dirs = [1, 32, -1, -32];
export function ahead(i: number, d: number) {
  const v = i + dirs[d];
  if (v < 0 || v >= 768 || Math.abs((i % 32) - (v % 32)) > 1) return -1;
  return v;
}
export function Arrows({
  players,
  turn,
  t,
}: {
  players: number;
  turn: (i: number, side: number, abs?: boolean) => void;
  t: Text;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const dir = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].indexOf(e.key);
      const index = ["KeyA", "KeyF", "ArrowLeft", "ArrowRight", "KeyU", "KeyI", "KeyJ", "KeyL"].indexOf(
        e.code,
      );
      if (dir >= 0) e.preventDefault();
      if (players === 1 && dir >= 0) turn(0, dir, true);
      else if (index >= 0 && index < players * 2) turn(Math.floor(index / 2), index % 2 ? 1 : -1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  if (players === 1)
    return (
      <div className="turns compass">
        {[ArrowLeft, ArrowUp, ArrowDown, ArrowRight].map((Icon, i) => {
          const go = () => turn(0, [2, 3, 1, 0][i], true);
          return (
            <button
              key={i}
              aria-label={
                [t("Doleva", "Left"), t("Nahoru", "Up"), t("Dolů", "Down"), t("Doprava", "Right")][i]
              }
              onPointerDown={go}
              onClick={(e) => {
                if (!e.detail) go();
              }}
            >
              <Icon />
            </button>
          );
        })}
      </div>
    );
  return (
    <div className="turns">
      {Array.from({ length: players }, (_, i) => (
        <div key={i} style={{ color: shades[i] }}>
          <button
            aria-label={t("Vlevo ", "Left ") + (i + 1)}
            onPointerDown={() => turn(i, -1)}
            onClick={(e) => {
              if (!e.detail) turn(i, -1);
            }}
          >
            <ChevronLeft />
          </button>
          <b>{symbols[i]}</b>
          <button
            aria-label={t("Vpravo ", "Right ") + (i + 1)}
            onPointerDown={() => turn(i, 1)}
            onClick={(e) => {
              if (!e.detail) turn(i, 1);
            }}
          >
            <ChevronRight />
          </button>
        </div>
      ))}
    </div>
  );
}
