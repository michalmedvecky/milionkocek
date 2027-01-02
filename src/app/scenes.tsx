import type { ReactNode } from "react";
import { Stamp } from "../shared/ink";

// The strip is a miniature stage, independent of the current level and saved position.
// The finger touches, moves, then lifts. The last third shows the result.
type Point = [number, number];
type Gesture = "tap" | "pair" | "drag" | "hold" | "twice";
const ink = "#192a29",
  red = "#bc412d",
  teal = "#156862",
  sky = "#a8d1c9",
  gold = "#f4bd46",
  paper = "#fff8e2";
function portion(t: number, start: number, end: number) {
  return Math.max(0, Math.min(1, (t - start) / (end - start)));
}
function move(t: number) {
  const x = portion(t, 0.22, 0.59);
  return x * x * (3 - 2 * x);
}
const finish = (t: number) => portion(t, 0.66, 0.91);
const arch = (p: number) => 4 * p * (1 - p);
const stamp = (name: string, x: number, y: number, size = 40) => (
  <Stamp name={name} x={x} y={y} size={size} />
);
const line = (d: string, color = ink, width = 2, dash?: string) => (
  <path d={d} stroke={color} fill="none" strokeWidth={width} strokeDasharray={dash} />
);
const dot = (x: number, y: number, r: number, color = paper) => (
  <circle cx={x} cy={y} r={r} fill={color} stroke={ink} strokeWidth={1.6} />
);
const box = (x: number, y: number, w: number, h: number, color = paper) => (
  <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={4} fill={color} stroke={ink} strokeWidth={1.5} />
);
const label = (s: string, x: number, y: number, color = ink) => (
  <text x={x} y={y + 6} fontSize={18} textAnchor="middle" fill={color} fontWeight={900}>
    {s}
  </text>
);
const row = (count: number, f: (i: number) => ReactNode) =>
  Array.from({ length: count }, (_, i) => <g key={i}>{f(i)}</g>);
const flash = (x: number, y: number) => (
  <g transform={`translate(${x} ${y})`}>{line("M-12 -17l-5 -7M0 -21l1 -9M13 -17l7 -6", red, 3)}</g>
);

function hand(t: number, gesture: Gesture, [x, y]: Point, [u, v]: Point = [x, y]) {
  const p = move(t);
  const a = x + (u - x) * p,
    b = y + (v - y) * p;
  const two = gesture === "pair" || gesture === "twice";
  const down = two
    ? (t > 0.12 && t < 0.22) || (t > 0.53 && t < 0.66)
    : gesture === "tap"
      ? t > 0.46 && t < 0.63
      : t > 0.12 && t < 0.66;
  const trail = gesture === "drag" && (x !== u || y !== v);
  return (
    <g opacity={1 - portion(t, 0.74, 0.9)}>
      {trail && line(`M${x} ${y}L${u} ${v}`, red, 2.4, "2 6")}
      <g transform={`translate(${a} ${b})`}>
        {down && <circle r="10" stroke={red} strokeWidth="2.4" fill="none" />}
        {gesture === "hold" && (
          <circle
            r="15"
            stroke={teal}
            strokeWidth="3"
            fill="none"
            strokeDasharray={`${94 * portion(t, 0.12, 0.66)} 96`}
            transform="rotate(-90)"
          />
        )}
        <g
          transform={`translate(0 ${down ? 0 : 4}) rotate(-26) scale(${down ? 0.91 : 1})`}
          stroke={ink}
          strokeWidth="1.8"
        >
          <path
            d="M-3 19V3Q0 -3 3 3L4 13Q7 10 10 14Q14 12 16 16Q22 15 21 22L17 34H1L-10 21Q-12 16 -7 17Z"
            fill={paper}
          />
          <path d="M0 32L19 33L20 40L-1 39Z" fill={red} />
        </g>
      </g>
    </g>
  );
}

function mosaic(t: number, wood: boolean) {
  const m = move(t),
    tile = wood ? "wood" : "tile";
  return (
    <>
      {row(10, (i) => {
        const x = 133 + (i % 5) * 27,
          y = i < 5 ? 28 : 55;
        return (
          <>
            {box(x, y, 26, 26, "#e8d7af")}
            {![2, 6, 7, 8].includes(i) && stamp(tile + (1 + (i % 3)), x, y, 27)}
          </>
        );
      })}
      <g transform={`translate(${55 + 132 * m} ${57 - 2 * m})`}>
        {[-1, 0, 1].map((i) => (
          <Stamp key={i} name={`${tile}4`} x={i * 27} size={27} />
        ))}
        {stamp(`${tile}4`, 0, -27, 27)}
      </g>
      {t > 0.75 && flash(187, 37)}
      {hand(t, "drag", [55, 57], [187, 55])}
    </>
  );
}
function gems(t: number, garden: boolean) {
  const p = move(t);
  return (
    <>
      {row(10, (i) => {
        const x = 68 + (i % 5) * 38,
          y = i < 5 ? 27 : 65;
        return (
          <>
            {box(x, y, 37, 37, "#f1deb3")}
            <g opacity={[1, 3, 7].includes(i) ? 1 - finish(t) : 1}>
              {stamp(
                garden && i === 0 ? "thorn" : `gem${[1, 2, 4, 2, 0, 3, 5, 2, 1, 3][i]}`,
                x,
                y + (i === 2 ? 38 : i === 7 ? -38 : 0) * p,
                34,
              )}
            </g>
          </>
        );
      })}
      {t > 0.69 && flash(144, 37)}
      {hand(t, "drag", [144, 65], [144, 27])}
    </>
  );
}
function tubes(t: number, marbles: boolean) {
  const f = finish(t);
  return (
    <>
      {row(3, (i) => {
        const x = 65 + 79 * i;
        return (
          <g transform={`translate(${x} ${!i && t > 0.12 && t < 0.65 ? -6 : 0})`}>
            {line("M-15 17V65 Q-15 79 0 79T15 65V17 M-19 17H19", ink, 3)}
            {row(2, (j) =>
              marbles
                ? dot(0, 68 - 19 * j, 9, [teal, teal, red][i])
                : box(0, 68 - 19 * j, 25, 18, [teal, teal, red][i]),
            )}
          </g>
        );
      })}
      {marbles
        ? dot(65 + 158 * f, 30 - 19 * arch(f), 9, red)
        : box(65 + 158 * f, 30 - 19 * arch(f), 25, 18, red)}
      {hand(t, "pair", [65, 43], [223, 43])}
    </>
  );
}

export const scenes: Record<string, (t: number) => ReactNode> = {
  G01: (t) => mosaic(t, false),
  G02: (t) => gems(t, false),
  G03: (t) => tubes(t, false),
  G04: (t) => (
    <>
      {row(4, (i) => box(69 + 50 * i, 45, 46, 46, "#d4c098"))}
      {box(219, 45, 44, 44, gold)}
      {label(t > 0.6 ? "4" : "2", 219, 45)}
      {t <= 0.6 && (
        <>
          {box(69 + 150 * move(t), 45, 44, 44, gold)}
          {label("2", 69 + 150 * move(t), 45)}
        </>
      )}
      {t > 0.65 && flash(219, 36)}
      {hand(t, "drag", [69, 45], [216, 45])}
    </>
  ),
  G05: (t) => (
    <>
      {line("M27 21L31 79H255L259 21", teal, 4)}
      {stamp("fruit4", 69, 57, 51)}
      {stamp("fruit2", 106, 63, 35)}
      {stamp("fruit5", 225, 55, 53)}
      {line(`M${79 + 85 * move(t)} 26v52`, red, 2, "1 5")}
      {stamp("fruit3", 79 + 85 * move(t), 24 + 34 * finish(t) ** 2, 40)}
      {hand(t, "drag", [79, 24], [164, 24])}
    </>
  ),
  G06: (t) => (
    <>
      {row(6, (i) => box(44 + i * 40, 44, 39, 39))}
      {line(`M44 44H${44 + 200 * move(t)}`, teal, 9)}
      {[44, 244].map((x) => (
        <g key={x}>
          {dot(x, 44, 16, teal)}
          {label("A", x, 44, paper)}
        </g>
      ))}
      {hand(t, "drag", [44, 44], [244, 44])}
    </>
  ),
  G07: (t) => (
    <>
      {box(144, 46, 254, 78, "#b8dcd9")}
      {line("M144 8V84", red, 2, "4 6")}
      {line("M270 28V62", ink, 6)}
      {stamp("paddle0", 54 + 66 * move(t), 48, 48)}
      {dot(152 + 106 * finish(t), 48, 10, ink)}
      {hand(t, "drag", [54, 48], [120, 48])}
    </>
  ),
  G08: (t) => (
    <>
      {box(144, 47, 146, 78, t > 0.46 ? sky : paper)}
      {stamp(t > 0.4 ? "bloom" : "bud", 144, 45, 74)}
      {t > 0.61 && flash(182, 46)}
      {hand(t, "tap", [144, 45])}
    </>
  ),
  G09: (t) => (
    <>
      {row(4, (i) => {
        const x = 60 + i * 56;
        const open = (i === 0 && t > 0.12) || (i === 2 && t > 0.53);
        return (
          <>
            {box(x, 45, 49, 65, open ? paper : sky)}
            {stamp(open ? "fox" : "card", x, 45, 46)}
          </>
        );
      })}
      {hand(t, "pair", [60, 45], [172, 45])}
    </>
  ),
  G10: (t) => (
    <>
      {box(144, 71, 134, 19, teal)}
      {box(144, 52, 111, 19, gold)}
      {box(54 + 90 * portion(t, 0, 0.46), 29 + 4 * finish(t), 110, 19, red)}
      {t > 0.64 && flash(144, 32)}
      {hand(t, "tap", [144, 35])}
    </>
  ),
  G11: (t) => (
    <>
      {line("M15 17H270M15 73H270", ink, 2, "9 6")}
      {t > 0.12 && line("M87 45H251L239 36M251 45L239 54", teal, 4)}
      {stamp("car0", 67 + 179 * finish(t), 45, 57)}
      {hand(t, "twice", [67, 45])}
    </>
  ),
  G12: (t) => (
    <>
      {row(5, (i) => dot(125 + i * 31, 19, 15, i === 3 ? gold : teal))}
      {line(`M70 72 L${70 + 126 * move(t)} ${72 - 33 * move(t)}`, ink, 2, "2 5")}
      {dot(70 + 126 * finish(t), 72 - 33 * finish(t), 14, teal)}
      {hand(t, "drag", [70, 72], [196, 39])}
    </>
  ),
  G13: (t) => (
    <>
      {box(115, 45, 178, 38, "#deb477")}
      {box(242, 45, 46, 54, sky)}
      {row(3, (i) => {
        const x = 52 + 61 * i + (i === 1 ? 129 * finish(t) : 0);
        return (
          <>
            {dot(x, 45, 14, i === 1 ? teal : red)}
            {line(`M${x - 6} 51l12 -12`, paper, 3)}
          </>
        );
      })}
      {hand(t, "tap", [113, 45])}
    </>
  ),
  G14: (t) => (
    <>
      {line("M29 70H104V49H53V27H174", red, 9)}
      {line("M163 15L177 27L163 39", red, 7)}
      <g transform={`translate(${127 * finish(t)} 0)`}>
        {line("M135 51V69H212", teal, 9)}
        {line("M199 57L213 69L199 81", teal, 7)}
      </g>
      {hand(t, "tap", [167, 67])}
    </>
  ),
  G15: (t) => (
    <>
      {row(4, (i) => box(69 + 50 * i, 46, 48, 88, i === 1 && t > 0.46 ? sky : paper))}
      {line("M45 59H243", red, 4)}
      {stamp("quaver", 119, 10 + 49 * portion(t, 0, 0.46), 41)}
      {t > 0.6 && flash(119, 56)}
      {hand(t, "tap", [119, 59])}
    </>
  ),
  G16: (t) => (
    <>
      {line("M20 78H268", teal, 3)}
      {box(148, 73, 56, 10, sky)}
      {stamp("mail", 230, 50, 45)}
      {stamp("fox", 53 + 151 * move(t), 58 - 35 * arch(move(t)), 50)}
      {hand(t, "drag", [60, 64], [60, 13])}
    </>
  ),
  G17: (t) => (
    <>
      {line("M15 74H273", ink, 3)}
      <path d="M124 74l18 -32 18 32" fill={red} stroke={ink} />
      {stamp("blackbird", 67 + 146 * portion(t, 0.37, 0.93), 57 - 36 * arch(portion(t, 0.4, 0.92)), 44)}
      {hand(t, "tap", [93, 54])}
    </>
  ),
  G18: (t) => (
    <>
      {row(6, (i) => dot(28 + i * 20 + 93 * move(t), 46, 10, i === 5 ? gold : teal))}
      {t < 0.58 && stamp("snack", 229, 46, 36)}
      {hand(t, "drag", [122, 47], [218, 47])}
    </>
  ),
  G19: (t) => (
    <>
      {box(66, 46, 85, 70, sky)}
      {stamp("flag0", 68, 29, 39)}
      {line("M75 54H133V24H222", red, 4, "5 6")}
      {line(`M71 66H${84 + 119 * move(t)}V${66 - 44 * finish(t)}`, teal, 6)}
      {box(248, 44, 31, 34)}
      {label("↑", 248, 44)}
      {hand(t, "tap", [248, 44])}
    </>
  ),
  G20: (t) => (
    <>
      {row(5, (i) => i >= move(t) * 5 && dot(99 + i * 32, 42, 6, gold))}
      {stamp("hungry", 57 + 164 * move(t), 42, 38 + 25 * move(t))}
      {hand(t, "drag", [57, 42], [221, 42])}
    </>
  ),
  G21: (t) => (
    <>
      {box(57, 47, 63, 60, sky)}
      {label("A", 57, 47)}
      {box(233, 47, 63, 60, gold)}
      {label("F", 233, 47)}
      {line("M90 47H200", "#8b5622", 6)}
      {line("M145 20V75", ink, 2, "2 5")}
      {stamp("flag1", 145 - 16 * Number(t > 0.13) - 16 * Number(t > 0.54), 35, 38)}
      {hand(t, "twice", [57, 47])}
    </>
  ),
  G22: (t) => (
    <>
      {box(59, 61, 62, 20, teal)}
      {dot(59, 48, 15, teal)}
      {line(`M59 48l36 ${-12 * move(t)}`, ink, 7)}
      {line(`M95 ${48 - 12 * move(t)}L192 15`, red, 2, "4 5")}
      {dot(249, 45, 20, red)}
      {label("✓", 249, 45, paper)}
      {hand(t, "drag", [59, 48], [183, 17])}
    </>
  ),
  G23: (t) => (
    <>
      {box(144, 46, 256, 80, "#aabe84")}
      {line("M144 8V85M269 25h-29v45h29", paper, 3)}
      {stamp("shirt0", 48 + 86 * move(t), 46, 48)}
      {stamp("football", 166 + 86 * finish(t), 46, 33)}
      {hand(t, "drag", [48, 46], [134, 46])}
    </>
  ),
  G24: (t) => (
    <>
      <ellipse cx="144" cy="50" rx="100" ry="38" fill={sky} stroke={ink} />
      {stamp("seal0", 81 + 47 * move(t) + 45 * finish(t), 48, 54)}
      {stamp("seal1", 181 + 77 * finish(t), 45, 53)}
      {hand(t, "drag", [81, 48], [128, 48])}
    </>
  ),
  G25: (t) => (
    <>
      {line("M24 64H128Q172 64 172 15", "#a69474", 41)}
      {line("M24 64H128Q172 64 172 15", paper, 2, "7 7")}
      {stamp("car0", 37 + 119 * move(t), 64 - 38 * finish(t), 48)}
      {box(234, 46, 49, 45, sky)}
      {label("←", 234, 46)}
      {hand(t, "hold", [234, 46])}
    </>
  ),
  G26: (t) => (
    <>
      {row(14, (i) => {
        const x = 24 + (i % 7) * 40,
          y = i < 7 ? 27 : 67;
        return (
          <>
            {box(x, y, 39, 39)}
            {[0, 1, 7, 13].includes(i) && stamp("ring", x, y, 35)}
            {([8, 9, 11, 12].includes(i) || (i === 10 && t > 0.12)) && (
              <g opacity={i === 10 && t < 0.54 ? 0.42 : 1}>{stamp("cross", x, y, 35)}</g>
            )}
          </>
        );
      })}
      {t > 0.68 && line("M49 67H239", ink, 3)}
      {hand(t, "twice", [144, 62])}
    </>
  ),
  G27: (t) => (
    <>
      {box(144, 46, 246, 88, teal)}
      {row(14, (i) => dot(42 + (i % 7) * 34, i < 7 ? 30 : 68, 15))}
      {row(3, (i) => stamp("disc1", 42 + 34 * i, 68, 31))}
      {stamp("disc1", 144, 26 + 42 * finish(t) ** 2, 31)}
      {hand(t, "twice", [144, 27])}
    </>
  ),
  G28: (t) => (
    <>
      {box(34, 44, 42, 42, gold)}
      {label("↔", 34, 44)}
      {row(5, (i) => box(94 + i * 38, 44, 37, 37, sky))}
      {t > 0.53 && row(4, (i) => stamp("steamer", 94 + i * 38, 44, 35))}
      {hand(t, "pair", [34, 44], [94, 44])}
    </>
  ),
  G29: (t) => (
    <>
      {line("M25 67H266", "#739255", 15)}
      {stamp("flag1", 231, 39, 50)}
      {dot(212, 57, 9, ink)}
      {line(`M136 57H${136 - 89 * move(t)}`, red, 4)}
      {dot(136 + 76 * finish(t), 57, 10)}
      {hand(t, "drag", [136, 57], [47, 57])}
    </>
  ),
  G30: (t) => (
    <>
      <g transform="translate(144 47)">
        {row(8, (i) => (
          <path
            transform={`rotate(${i * 45})`}
            d="M0 0H45A45 45 0 0 1 31.82 31.82Z"
            fill={i % 2 ? teal : ink}
            stroke={paper}
          />
        ))}
        <g transform={`rotate(${-66 + 136 * t})`}>{line("M-45 0H45", gold, 6)}</g>
        {dot(0, 0, 4)}
      </g>
      {stamp("jumper0", 173, 59 - 32 * arch(portion(t, 0.47, 0.94)), 34)}
      {hand(t, "tap", [115, 49])}
    </>
  ),
  G31: (t) => gems(t, true),
  G32: (t) => tubes(t, true),
  G33: (t) => (
    <>
      {row(4, (i) => box(70 + i * 49, 46, 46, 49))}
      {row(4, (i) => i !== 1 && stamp(`toy${[3, 0, 7, 6][i]}`, 70 + i * 49, 46, 43))}
      {stamp("toy0", 119, 46 + 76 * finish(t), 43)}
      {hand(t, "tap", [119, 46])}
    </>
  ),
  G34: (t) => mosaic(t, true),
  G35: (t) => (
    <>
      {line("M24 62L261 34", "#b48f63", 48)}
      {line("M24 62L261 34", paper, 2, "8 8")}
      {stamp("flag0", 246, 25, 46)}
      {stamp("leather", 52 + 143 * move(t), 59 - 17 * move(t), 40)}
      {hand(t, "drag", [52, 59], [195, 42])}
    </>
  ),
  G36: (t) => (
    <>
      <g transform={`translate(${-74 * move(t)} 0)`}>
        {box(117, 49, 151, 15, teal)}
        {box(297, 49, 106, 15, red)}
      </g>
      {dot(144, 29 + 47 * finish(t), 12, gold)}
      {hand(t, "drag", [176, 50], [102, 50])}
    </>
  ),
  G37: (t) => (
    <>
      {box(144, 46, 268, 82, sky)}
      {row(4, (i) => stamp("lily", 51 + i * 62, 52, 54))}
      {stamp("frog", 113 + 62 * finish(t), 46 - 22 * arch(finish(t)), 46)}
      {hand(t, "tap", [113, 48])}
    </>
  ),
  G38: (t) => (
    <>
      {row(5, (i) =>
        move(t) > (i + 0.5) / 5 ? flash(45 + i * 49, 54) : stamp(`balloon${i}`, 45 + i * 49, 46, 57),
      )}
      {line(`M21 45H${21 + 246 * move(t)}`, teal, 5)}
      {hand(t, "drag", [21, 45], [267, 45])}
    </>
  ),
  G39: (t) => (
    <>
      {box(224, 78, 40, 58, teal)}
      {stamp("lantern", 50 + 178 * t, 65 - 21 * portion(t, 0.13, 0.34) - 24 * portion(t, 0.53, 0.74), 44)}
      {hand(t, "twice", [101, 57])}
    </>
  ),
  G40: (t) => (
    <>
      {stamp("twig", 81, 67, 62)}
      {stamp("twig", 202, 51, 63)}
      {stamp("mourek", 81 + 121 * move(t), 49 - 13 * move(t) - 22 * arch(move(t)), 39)}
      {hand(t, "hold", [240, 45])}
    </>
  ),
  G41: (t) => (
    <>
      {dot(35, 47, 18, teal)}
      {label("2", 35, 47, paper)}
      {row(5, (i) => (
        <>
          {box(90 + i * 38, 47, 37, 37, i <= 4 * move(t) ? teal : paper)}
          {label("2", 90 + i * 38, 47, i <= 4 * move(t) ? paper : ink)}
        </>
      ))}
      {hand(t, "drag", [90, 47], [242, 47])}
    </>
  ),
  G42: (t) => (
    <>
      {dot(49, 44, 21, red)}
      {label("3", 49, 44, paper)}
      <g stroke={ink} strokeWidth="2">
        <path d="M113 12L220 10L255 57L188 82L95 64Z" fill={sky} />
        <path d="M113 12L220 10L188 82Z" fill={t > 0.53 ? red : paper} />
      </g>
      {t <= 0.53 && label("3", 177, 34)}
      {hand(t, "pair", [49, 44], [177, 34])}
    </>
  ),
  G43: (t) => (
    <>
      {stamp("room10", 209, 64, t > 0.68 ? 64 : 48)}
      {stamp("room15", 59 + 141 * move(t), 30, 55)}
      {t > 0.7 && flash(231, 46)}
      {hand(t, "drag", [59, 30], [200, 30])}
    </>
  ),
  G44: (t) => (
    <>
      {box(52, 43, 41, 41, red)}
      {label("1", 52, 43, paper)}
      <g stroke={ink} strokeWidth="2">
        <path d="M101 57l75 -31 76 31-76 30Z" fill={sky} />
        {t > 0.53 && (
          <>
            <path d="M149 32v26l27 12 27-12V32Z" fill={red} />
            <path d="M149 32l27-12 27 12-27 12Z" fill={gold} />
          </>
        )}
      </g>
      {hand(t, "pair", [52, 43], [176, 56])}
    </>
  ),
  G45: (t) => (
    <>
      {stamp("room17", 68, 46, 45)}
      {stamp("room15", 180, 48, 77)}
      {t > 0.5 && stamp("room27", 226, 29, 36)}
      {hand(t, "tap", [68, 46])}
    </>
  ),
  G46: (t) => (
    <>
      {row(5, (i) =>
        dot(
          46 + 49 * i,
          45,
          (i === 1 && t > 0.12) || (i === 3 && t > 0.53) ? 10 : 20,
          [sky, gold, red, sky, gold][i],
        ),
      )}
      {hand(t, "pair", [95, 45], [193, 45])}
    </>
  ),
  G47: (t) => (
    <>
      {row(30, (i) =>
        box(
          45 + (i % 10) * 22,
          24 + Math.floor(i / 10) * 22,
          21,
          21,
          i >= 10 && i <= 10 + move(t) * 9 ? red : paper,
        ),
      )}
      {hand(t, "drag", [45, 46], [243, 46])}
    </>
  ),
  G48: (t) => (
    <>
      {stamp("shell", 239, 65, 41)}
      {line(`M35 64L${35 + 179 * move(t)} ${64 - 39 * move(t)}`, "#af7739", 9)}
      {hand(t, "drag", [35, 64], [214, 25])}
    </>
  ),
  G49: (t) => (
    <>
      {row(10, (i) => box(68 + (i % 5) * 38, i < 5 ? 28 : 66, 38, 38, i % 2 ? teal : paper))}
      {stamp("wn", 106 + 76 * finish(t), 66 - 38 * finish(t), 38)}
      {t > 0.12 && t < 0.54 && dot(182, 28, 8, gold)}
      {hand(t, "pair", [106, 66], [182, 28])}
    </>
  ),
  G50: (t) => (
    <>
      {stamp("robot", 39, 44, 46)}
      {row(4, (i) =>
        box(94 + i * 45, 44, 44, 44, (t > 0.13 && i === 0) || (t > 0.53 && i === 1) ? sky : paper),
      )}
      {stamp("room28", 229, 44, 34)}
      {hand(t, "pair", [94, 44], [139, 44])}
    </>
  ),
  G51: (t) => (
    <>
      {box(218, 47, 80, 74, sky)}
      {stamp("drop", 217, 44, 42)}
      {stamp("runner", 60 + 122 * move(t), 46, 46)}
      {hand(t, "drag", [60, 46], [182, 46])}
    </>
  ),
  G52: (t) => (
    <>
      {box(39, 44, 42, 44, gold)}
      {stamp("wn", 39, 44, 40)}
      {line("M96 45H265", "#c7a86c", 27)}
      {stamp("keep0", 102, 45, 66)}
      {stamp("keep1", 249, 45, 66)}
      {t > 0.53 && stamp("wn", 151 + 38 * finish(t), 45, 35)}
      {hand(t, "pair", [39, 44], [151, 45])}
    </>
  ),
  G53: (t) => (
    <>
      <ellipse
        cx="184"
        cy="47"
        rx="73"
        ry="42"
        stroke={teal}
        fill={sky}
        strokeWidth="3"
        strokeDasharray="5 5"
      />
      {stamp("shine", 184, 46, 40)}
      {stamp("runner", 51 + 98 * move(t), 46, 45)}
      {hand(t, "drag", [51, 46], [149, 46])}
    </>
  ),
  G54: (t) => (
    <>
      {box(144, 46, 80, 84, paper)}
      {stamp(t > 0.27 && t < 0.66 ? "squirrel" : "card", 144, 46, 66)}
      {hand(t, "hold", [144, 46])}
    </>
  ),
  G55: (t) => (
    <>
      {line("M25 72H265", ink, 4)}
      {box(180, 59, 23, 24, red)}
      {stamp("runner", 62 + 68 * move(t) + 98 * finish(t), 50 - 30 * arch(finish(t)), 45)}
      {hand(t, "drag", [62, 50], [130, 50])}
    </>
  ),
  G56: (t) => (
    <>
      {box(40, 43, 47, 50, gold)}
      {stamp("plant1", 40, 43, 44)}
      {row(4, (i) => box(110 + 44 * i, 43, 43, 43, "#c7d196"))}
      {stamp("rain", 242 - 28 * finish(t), 43, 43)}
      {t < 0.53 && label("+", 110, 43)}
      {t > 0.66 && line(`M110 43H${110 + 104 * finish(t)}`, gold, 5)}
      {t > 0.53 && stamp("plant1", 110, 43, 43)}
      {hand(t, "pair", [40, 43], [110, 43])}
    </>
  ),
  G57: (t) => (
    <>
      {row(6, (i) => (
        <>
          {box(44 + i * 40, 46, 39, 39)}
          {i <= 5 * move(t) && stamp("wall", 44 + i * 40, 46, 40)}
        </>
      ))}
      {hand(t, "drag", [44, 46], [244, 46])}
    </>
  ),
  G58: (t) => (
    <>
      {line("M15 75Q102 55 163 73T274 71", teal, 9)}
      {stamp("squirrel", 63, 45, 52)}
      {stamp("lighthouse", 228, 40, 78)}
      {t > 0.47 && (
        <>
          {box(128, 28, 66, 34)}
          {label("···", 128, 26)}
        </>
      )}
      {hand(t, "tap", [63, 45])}
    </>
  ),
};
export const smallBoard = (t: number) => (
  <>
    {row(9, (i) => {
      const x = 114 + (i % 3) * 30,
        y = 17 + Math.floor(i / 3) * 30;
      return (
        <>
          {box(x, y, 29, 29)}
          {[1, 5].includes(i) && stamp("ring", x, y, 26)}
          {([0, 4].includes(i) || (i === 8 && t > 0.46)) && stamp("cross", x, y, 26)}
        </>
      );
    })}
    {t > 0.68 && line("M107 10L181 84", ink, 3)}
    {hand(t, "tap", [174, 72])}
  </>
);
export const answers = (t: number) => (
  <>
    {stamp("room17", 49, 44, 55)}
    {row(3, (i) => (
      <>
        {box(112 + 59 * i, 44, 50, 53, i === 1 && t > 0.46 ? sky : paper)}
        {stamp(["room10", "room17", "room27"][i], 112 + 59 * i, 44, 40)}
      </>
    ))}
    {hand(t, "tap", [171, 44])}
  </>
);
