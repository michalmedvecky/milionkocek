import { useRef } from "react";
// Fire as soon as the thumb crosses the threshold. Right, down, left, up.
export function useSwipe(turn: (dir: number) => void, tap?: () => void) {
  const start = useRef<{ id: number; x: number; y: number; last?: number } | null>(null);
  function track(e: React.PointerEvent<SVGSVGElement>, end = false) {
    const p = start.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 13) {
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
      if (p.last !== dir) turn(dir);
      p.last = dir;
      p.x = e.clientX;
      p.y = e.clientY;
    } else if (end && p.last === undefined) tap?.();
    if (end) start.current = null;
  }
  return {
    onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
      if (!e.isPrimary || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    },
    onPointerMove: (e: React.PointerEvent<SVGSVGElement>) => track(e),
    onPointerUp: (e: React.PointerEvent<SVGSVGElement>) => track(e, true),
    onPointerCancel(e: React.PointerEvent<SVGSVGElement>) {
      if (start.current?.id === e.pointerId) start.current = null;
    },
    onLostPointerCapture(e: React.PointerEvent<SVGSVGElement>) {
      if (start.current?.id === e.pointerId) start.current = null;
    },
  };
}
