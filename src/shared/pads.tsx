import { useEffect, useRef } from "react";
import { shades, symbols } from "./arena";
export type Control = { x: number; y: number; dash: boolean };
export function usePads() {
  const ref = useRef<Control[]>(Array.from({ length: 4 }, () => ({ x: 0, y: 0, dash: false })));
  return ref.current;
}
export function Pads({
  players,
  event,
  pads,
  paused,
}: {
  players: number;
  event?: import("../core/rules").Run["event"];
  pads: Control[];
  paused: boolean;
}) {
  const active = useRef(new Map<number, { x: number; y: number; button: HTMLButtonElement }>());
  useEffect(() => {
    for (const { button } of active.current.values()) button.removeAttribute("data-drag");
    active.current.clear();
    for (const p of pads) {
      p.x = 0;
      p.y = 0;
      p.dash = false;
    }
    if (paused) return;
    const keys = new Set<string>();
    function update(e: KeyboardEvent) {
      if (e.key.startsWith("Arrow")) e.preventDefault();
      if (e.type === "keydown") keys.add(e.code);
      else keys.delete(e.code);
      for (let i = 0; i < Math.min(players, 2); i++) {
        const [l, r, u, d, a] = (
          i === 0
            ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter"]
            : ["KeyA", "KeyD", "KeyW", "KeyS", "KeyF"]
        ).map((k) => +keys.has(k));
        Object.assign(pads[i], { x: r - l, y: d - u, dash: !!a });
      }
    }
    window.addEventListener("keydown", update);
    window.addEventListener("keyup", update);
    return () => {
      window.removeEventListener("keydown", update);
      window.removeEventListener("keyup", update);
    };
  }, [pads, paused, players]);
  return (
    <div className="pads">
      {pads.slice(0, players).map((p, i) => (
        <button
          key={i}
          style={{ color: shades[i] }}
          onPointerDown={(e) => {
            const button = e.currentTarget;
            if ([...active.current.values()].some((v) => v.button === button)) return;
            button.setPointerCapture(e.pointerId);
            button.dataset.drag = "true";
            button.style.setProperty("--dx", "0px");
            button.style.setProperty("--dy", "0px");
            active.current.set(e.pointerId, { x: e.clientX, y: e.clientY, button });
          }}
          onPointerMove={(e) => {
            const origin = active.current.get(e.pointerId);
            if (!origin) return;
            const x = e.clientX - origin.x,
              y = e.clientY - origin.y,
              n = Math.max(22, Math.hypot(x, y));
            if (n > 30) {
              origin.x = e.clientX - (30 * x) / n;
              origin.y = e.clientY - (30 * y) / n;
            }
            const rest = Math.hypot(x, y) < 3;
            p.x = rest ? 0 : x / n;
            p.y = rest ? 0 : y / n;
            origin.button.style.setProperty("--dx", `${p.x * 16}px`);
            origin.button.style.setProperty("--dy", `${p.y * 16}px`);
          }}
          onPointerUp={(e) => {
            if (active.current.has(e.pointerId) && !paused) p.dash = true;
          }}
          onLostPointerCapture={(e) => {
            if (!active.current.delete(e.pointerId)) return;
            e.currentTarget.removeAttribute("data-drag");
            p.x = 0;
            p.y = 0;
          }}
        >
          <span>
            {symbols[i]} {(event?.seats[event.team ? i % 2 : i] ?? i) + 1}
          </span>
        </button>
      ))}
    </div>
  );
}
