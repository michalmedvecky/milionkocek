import names from "./stamps.json";
const sheets = new Map(
  names.map((name, i) => [
    name,
    { href: `/tisk/list${Math.floor(i / 36)}.webp`, x: i % 6, y: Math.floor(i / 6) % 6 },
  ]),
);
// Both HTML and SVG pieces use the exact same ink impressions.
export function Ink({ name, size }: { name: string; size?: number }) {
  const s = sheets.get(name);
  if (!s) return null;
  return (
    <i
      className="imprint"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${s.href})`,
        backgroundPosition: `${s.x * 20}% ${s.y * 20}%`,
      }}
    />
  );
}
export function Stamp({ name, x = 0, y = 0, size }: { name: string; x?: number; y?: number; size: number }) {
  const s = sheets.get(name);
  if (!s) return null;
  return (
    <svg
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      overflow="hidden"
      pointerEvents="none"
      aria-hidden="true"
      viewBox={`${s.x * 100} ${s.y * 100} 100 100`}
    >
      <image href={s.href} width="600" height="600" />
    </svg>
  );
}
