import { useState, useRef } from "react";
export function Grid({
  n,
  render,
  press,
  label,
  swipe,
  style = "",
  size,
  drag,
  drop,
  preview,
  track,
}: {
  n: number;
  size?: number;
  render: (i: number) => React.ReactNode;
  press: (i: number) => void;
  label: (i: number) => string;
  style?: string;
  swipe?: (a: number, b: number) => void;
  track?: (from: number, to: number) => void;
  preview?: (index: number) => void;
  drop?: (a: number, b: number) => void;
  drag?: (a: number, b: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [cursor, focus] = useState(0);
  const pointer = useRef<{ id: number; a: number; x: number; y: number; last: number } | undefined>(
    undefined,
  );
  function point(x: number, y: number) {
    if (!ref.current) return -1;
    const rect = ref.current.getBoundingClientRect();
    if (x < rect.left || y < rect.top || x >= rect.right || y >= rect.bottom) return -1;
    return (
      Math.floor(((x - rect.left) * n) / rect.width) +
      n * Math.floor(((y - rect.top) * Math.ceil((size ?? n * n) / n)) / rect.height)
    );
  }
  return (
    <div ref={ref} className={`board ${style}`} style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>
      {Array.from({ length: size ?? n * n }, (_, i) => (
        <button
          key={i}
          tabIndex={cursor === i ? 0 : -1}
          aria-label={label(i)}
          onKeyDown={(e) => {
            const d = ({ ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[
              e.key
            ];
            if (!d) return;
            e.preventDefault();
            const j = i + d;
            if (
              (Math.abs(d) === 1 && Math.floor(i / n) !== Math.floor(j / n)) ||
              j < 0 ||
              j >= (size ?? n * n)
            )
              return;
            focus(j);
            (ref.current?.children[j] as HTMLElement | undefined)?.focus();
          }}
          onClick={(e) => {
            if (!e.detail) press(i);
          }}
          onPointerDown={(e) => {
            if (pointer.current || e.button !== 0) return;
            focus(i);
            preview?.(i);
            track?.(i, i);
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer.current = { id: e.pointerId, a: i, x: e.clientX, y: e.clientY, last: i };
            if (drag) press(i);
          }}
          onPointerMove={(e) => {
            const p = pointer.current;
            if (p && (drag || preview || track) && e.pointerId === p.id) {
              const j = point(e.clientX, e.clientY);
              if (j !== p.last) track?.(p.a, j);
              if (j !== p.last && preview) preview(j);
              if (j >= 0 && j !== p.last && drag) {
                drag(p.last, j);
              }
              if (preview || track || j >= 0) p.last = j;
            }
          }}
          onLostPointerCapture={(e) => {
            if (pointer.current?.id === e.pointerId) {
              pointer.current = undefined;
              preview?.(-1);
              track?.(-1, -1);
            }
          }}
          onPointerCancel={(e) => {
            if (pointer.current?.id === e.pointerId) {
              pointer.current = undefined;
              preview?.(-1);
              track?.(-1, -1);
            }
          }}
          onPointerUp={(e) => {
            const p = pointer.current;
            if (!p || p.id !== e.pointerId) return;
            pointer.current = undefined;
            track?.(-1, -1);
            if (preview) {
              preview(-1);
              const j = point(e.clientX, e.clientY);
              if (j >= 0) press(j);
              return;
            }
            if (drag) {
              const j = point(e.clientX, e.clientY);
              if (j >= 0 && j !== p.last) drag(p.last, j);
              return;
            }
            const x = e.clientX - p.x,
              y = e.clientY - p.y;
            if (drop && Math.hypot(x, y) > 10) {
              const j = point(e.clientX, e.clientY);
              if (j >= 0 && j !== i) {
                drop(i, j);
                return;
              }
            }
            if (swipe && Math.hypot(x, y) > Math.max(10, e.currentTarget.offsetWidth * 0.28)) {
              const j = i + (Math.abs(x) > Math.abs(y) ? Math.sign(x) : Math.sign(y) * n);
              if (j >= 0 && j < n * n && Math.abs((i % n) - (j % n)) <= 1) swipe(i, j);
            } else if (
              Math.hypot(x, y) < 9 ||
              document.elementFromPoint(e.clientX, e.clientY)?.closest("button") === e.currentTarget
            )
              press(i);
          }}
        >
          {render(i)}
        </button>
      ))}
    </div>
  );
}
