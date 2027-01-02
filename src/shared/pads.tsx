import { useEffect, useRef } from "react";
import { shades, symbols } from "./arena";
export type Control = { x: number; y: number; dash: boolean; impulse?: { x: number; y: number } };
type Stick = {
  x: number;
  y: number;
  start: number;
  moved: boolean;
  button: HTMLButtonElement;
  target: Element;
};
export function usePads() {
  const ref = useRef<Control[]>(Array.from({ length: 4 }, () => ({ x: 0, y: 0, dash: false })));
  return ref.current;
}
export function Pads({
  players,
  event,
  pads,
  paused,
  surface,
  children,
  gesture = "release",
}: {
  children?: React.ReactNode;
  surface?: React.RefObject<SVGSVGElement | null>;
  gesture?: "release" | "tap" | "flick" | "move";
  players: number;
  event?: import("../core/rules").Run["event"];
  pads: Control[];
  paused: boolean;
}) {
  const single = useRef<HTMLButtonElement>(null);
  const active = useRef(new Map<number, Stick>());
  function release(id: number, p: Control, fire = false) {
    const touch = active.current.get(id);
    if (!touch) return;
    const power = Math.hypot(p.x, p.y);
    if (fire && !paused) {
      if (
        gesture === "release" ||
        (gesture === "tap" && !touch.moved && performance.now() - touch.start <= 300)
      )
        p.dash = true;
      if (gesture === "flick" && power >= 0.42) {
        p.dash = true;
        p.impulse = { x: p.x, y: p.y };
      }
    }
    active.current.delete(id);
    touch.button.removeAttribute("data-drag");
    p.x = p.y = 0;
  }
  function begin(e: PointerEvent, button: HTMLButtonElement, target: Element) {
    if (e.button !== 0) return;
    if (paused) return;

    if ([...active.current.values()].some((v) => v.button === button)) return;
    target.setPointerCapture(e.pointerId);
    button.dataset.drag = "true";
    button.style.setProperty("--dx", "0px");
    button.style.setProperty("--dy", "0px");
    active.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      button,
      target,
      start: performance.now(),
      moved: false,
    });
  }
  function drag(e: PointerEvent, p: Control) {
    const origin = active.current.get(e.pointerId);
    if (!origin) return;
    const x = e.clientX - origin.x,
      y = e.clientY - origin.y,
      n = Math.max(22, Math.hypot(x, y));
    if (Math.hypot(x, y) > 7) origin.moved = true;
    if (n > 30) {
      origin.x = e.clientX - (30 * x) / n;
      origin.y = e.clientY - (30 * y) / n;
    }
    const rest = Math.hypot(x, y) < 3;
    p.x = rest ? 0 : x / n;
    p.y = rest ? 0 : y / n;
    origin.button.style.setProperty("--dx", `${p.x * 16}px`);
    origin.button.style.setProperty("--dy", `${p.y * 16}px`);
  }
  useEffect(() => {
    const keys = new Set<string>();
    function clear() {
      keys.clear();
      for (const [id, { button, target }] of active.current) {
        button.removeAttribute("data-drag");
        if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
      }
      active.current.clear();
      for (const p of pads) {
        p.x = p.y = 0;
        p.dash = false;
        p.impulse = undefined;
      }
    }
    clear();
    if (paused) return;
    function update(e: KeyboardEvent) {
      if (e.repeat) return;
      if (e.key.startsWith("Arrow")) e.preventDefault();
      if (e.type === "keydown") keys.add(e.code);
      else keys.delete(e.code);
      for (let i = 0; i < Math.min(players, 2); i++) {
        const [l, r, u, d, a] =
          i === 0
            ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter"]
            : ["KeyA", "KeyD", "KeyW", "KeyS", "KeyF"];
        if ((e.code === a || (players === 1 && e.code === "Space")) && gesture !== "move") {
          if (e.target instanceof HTMLButtonElement && (e.code === "Space" || e.code === "Enter")) continue;
          e.preventDefault();
          if (e.type === "keydown") pads[i].dash = true;
        }
        if (![l, r, u, d].includes(e.code)) continue;
        pads[i].x = +keys.has(r) - +keys.has(l);
        pads[i].y = +keys.has(d) - +keys.has(u);
      }
    }
    // A one-player field and its pad share a single pointer and the same release rules.
    const board = players === 1 ? surface?.current : null;
    const start = (e: PointerEvent) => {
      if (board && single.current) begin(e, single.current, board);
    };
    const steer = (e: PointerEvent) => drag(e, pads[0]);
    const up = (e: PointerEvent) => release(e.pointerId, pads[0], true);
    const cancel = (e: PointerEvent) => release(e.pointerId, pads[0]);
    board?.addEventListener("pointerdown", start);
    board?.addEventListener("pointermove", steer);
    board?.addEventListener("pointerup", up);
    board?.addEventListener("lostpointercapture", cancel);
    board?.addEventListener("pointercancel", cancel);
    window.screen.orientation?.addEventListener("change", clear);
    window.addEventListener("orientationchange", clear);
    window.addEventListener("blur", clear);
    window.addEventListener("keydown", update);
    window.addEventListener("keyup", update);
    return () => {
      board?.removeEventListener("pointerdown", start);
      board?.removeEventListener("pointermove", steer);
      board?.removeEventListener("pointerup", up);
      board?.removeEventListener("lostpointercapture", cancel);
      board?.removeEventListener("pointercancel", cancel);
      window.screen.orientation?.removeEventListener("change", clear);
      window.removeEventListener("orientationchange", clear);
      window.removeEventListener("blur", clear);
      window.removeEventListener("keydown", update);
      window.removeEventListener("keyup", update);
      clear();
    };
  }, [pads, paused, players, gesture, surface]);
  return (
    <div className="pads">
      {pads.slice(0, players).map((p, i) => (
        <button
          key={i}
          style={{ color: shades[i] }}
          ref={players === 1 ? single : undefined}
          onPointerDown={(e) => begin(e.nativeEvent, e.currentTarget, e.currentTarget)}
          onPointerMove={(e) => drag(e.nativeEvent, p)}
          onPointerUp={(e) => release(e.pointerId, p, true)}
          onPointerCancel={(e) => release(e.pointerId, p)}
          onLostPointerCapture={(e) => release(e.pointerId, p)}
          onClick={(e) => {
            if (!e.detail && !paused && gesture !== "move") p.dash = true;
          }}
        >
          <span>
            {symbols[i]} {(event?.seats[event.team ? i % 2 : i] ?? i) + 1}
          </span>
        </button>
      ))}
      {children}
    </div>
  );
}
