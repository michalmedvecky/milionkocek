import { Stamp } from "./ink";
import { useEffect, useRef } from "react";
export function useMotion(paused: boolean, steer = false) {
  const m = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  useEffect(() => {
    const keys = new Set<string>();
    m.current.x = m.current.y = 0;
    if (paused) return;
    const fn = (e: KeyboardEvent) => {
      if (!e.key.startsWith("Arrow")) return;
      e.preventDefault();
      if (e.type === "keydown") keys.add(e.key);
      else keys.delete(e.key);
      m.current.x = +keys.has("ArrowRight") - +keys.has("ArrowLeft");
      m.current.y = +keys.has("ArrowDown") - +keys.has("ArrowUp");
    };
    window.addEventListener("keydown", fn);
    window.addEventListener("keyup", fn);
    return () => {
      window.removeEventListener("keydown", fn);
      window.removeEventListener("keyup", fn);
    };
  }, [paused]);
  function stop(e: React.PointerEvent<SVGSVGElement>) {
    if (e.isPrimary) m.current.x = m.current.y = 0;
  }
  return {
    m,
    handlers: {
      onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
        if (!e.isPrimary) return;
        if (steer) {
          const b = e.currentTarget.getBoundingClientRect();
          const dx = e.clientX - b.left - b.width / 2;
          m.current.x = Math.abs(dx) < b.width * 0.05 ? 0 : Math.sign(dx);
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        m.current.sx = e.clientX;
        m.current.sy = e.clientY;
      },
      onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
        if (!e.buttons || !e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        if (steer) {
          const b = e.currentTarget.getBoundingClientRect();
          const dx = e.clientX - b.left - b.width / 2;
          m.current.x = Math.abs(dx) < b.width * 0.05 ? 0 : Math.sign(dx);
          return;
        }
        const x = e.clientX - m.current.sx,
          y = e.clientY - m.current.sy,
          n = Math.max(Math.min(e.currentTarget.clientWidth * 0.14, 32), Math.hypot(x, y));
        if (n > 36) {
          m.current.sx = e.clientX - (36 * x) / n;
          m.current.sy = e.clientY - (36 * y) / n;
        }
        m.current.x = x / n;
        m.current.y = y / n;
      },
      onPointerUp: stop,
      onPointerCancel: stop,
      onLostPointerCapture: stop,
    },
  };
}
export function Marble({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="9" rx="10" ry="5" fill="#14154555" />
      <Stamp name="leather" size={24} />
    </g>
  );
}
