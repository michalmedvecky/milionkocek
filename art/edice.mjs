import { readFileSync } from "node:fs";
const I = "#1a2a29",
  P = "#fff1cd",
  R = "#d94329",
  Y = "#efb73b",
  B = "#427e9d",
  T = "#247565",
  A = "#99c9c1",
  L = "#a2b252",
  K = "#ea9a89",
  D = "#243c50",
  V = "#9d8bb4";
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const p = (d, c = I, s = "none", w = 2) =>
  '<path d="' + d + '" fill="' + c + '" stroke="' + s + '" stroke-width="' + w + '"/>';
const line = (d, s = I, w = 2.2) => p(d, "none", s, w);
const oval = (x, y, r, c = I, h = r, s = "none", w = 2) =>
  '<ellipse cx="' +
  x +
  '" cy="' +
  y +
  '" rx="' +
  r +
  '" ry="' +
  h +
  '" fill="' +
  c +
  '" stroke="' +
  s +
  '" stroke-width="' +
  w +
  '"/>';
const box = (x, y, w, h, c, s = "none", r = 1) =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" rx="' +
  r +
  '" fill="' +
  c +
  '" stroke="' +
  s +
  '" stroke-width="2"/>';
const g = (x, y, a, s, art) =>
  '<g transform="translate(' + x + " " + y + ") rotate(" + a + ") scale(" + s + ')">' + art + "</g>";
const at = (x, y, art) => g(x, y, 0, 1, art);
const burst = (x, y, c = I, r = 1) => g(x, y, -8, r, line("M-12 0H12M0 -12V12M-8 -8L8 8M-8 8L8 -8", c, 2));
const stars = (c = P) =>
  burst(42, 43, c, 0.75) +
  burst(279, 140, c, 1) +
  oval(244, 26, 2.4, c) +
  oval(27, 96, 2, c) +
  burst(99, 16, c, 0.4);
const petals = (x, y, c = P, r = 1) =>
  g(
    x,
    y,
    10,
    r,
    repeat(7, (i) => g(0, 0, (i * 360) / 7, 1, oval(0, -11, 5, c, 9))) + oval(0, 0, 6, c === Y ? I : Y),
  );
const leaf = (x, y, c, angle, r = 1) =>
  g(x, y, angle, r, p("M0 0Q-25 -15 0 -43Q23 -23 0 0", c) + line("M0 1L0 -29", I, 1.4));
const plant = (x, y, c, r = 1) =>
  g(x, y, 0, r, line("M0 0Q6 -50 -4 -82") + leaf(2, -20, T, 44) + leaf(1, -39, L, -53) + petals(-4, -82, c));
const catData = readFileSync("public/assets/cat.svg", "utf8")
  .split(">\n")
  .slice(1)
  .join(">\n")
  .split("</svg>")[0];
const cat = (x, y, s = 1, a = 0, c = I) =>
  g(x, y, a, s, '<g transform="translate(-55 -50)">' + catData.replaceAll("#192b2a", c) + "</g>");
const bird = (x, y, c = I, a = 0, s = 1) =>
  g(
    x,
    y,
    a,
    s,
    p("M-25 4L-42 -12L-11 -7Q9 -37 20 -12Q28 22 -6 15L-35 20Z", c) +
      p("M18 -12L34 -7L20 -3Z", R) +
      oval(11, -11, 3, c === I ? P : I) +
      p("M-2 2Q-8 -20 -27 -23Q-23 4 -2 2", c === I ? A : I) +
      line("M-7 15L-6 24L-1 24M5 15L10 24H16"),
  );
const hills = (c = T, c2 = L) =>
  p("M-5 153Q70 93 175 156T330 98V230H-10", c2) + p("M-5 190Q104 182 192 137T330 155V220H-10", c);
const cloud = (x, y, c = P, s = 1) =>
  g(x, y, 0, s, p("M-38 10Q-38 -14 -18 -7C-7 -40 17 -18 15 -7Q30 -17 34 8Z", c));
const town = (y = 173) =>
  repeat(9, (i) =>
    g(
      i * 41 - 10,
      y - ((i * 47) % 36),
      i % 2 ? -4 : 3,
      1,
      box(-2, 0, 48, 88, [P, Y, K, A][i % 4]) +
        p("M-7 0L21 -25L47 0Z", i % 2 ? R : I) +
        box(10, 9, 6, 12, I) +
        box(24, 9, 6, 12, I) +
        box(10, 31, 6, 12, I),
    ),
  );
const sun = (x, y, c = Y, r = 1) =>
  g(x, y, 0, r, oval(0, 0, 21, c) + repeat(12, (i) => g(0, 0, i * 30, 1, line("M0 -25L1 -33", c, 3))));
const wheel = (x, y, r = 14) => oval(x, y, r, I) + oval(x, y, r * 0.54, P) + oval(x, y, r * 0.17, I);
const diamond = (x, y, c, a = 0, s = 1) =>
  g(
    x,
    y,
    a,
    s,
    p("M-46 -7L-26 -34H28L46 -7L0 40Z", c, I, 3) +
      line("M-46 -7L46 -7M-26 -34L-13 -7L0 40L16 -7L28 -34M-13 -7L1 -34L16 -7") +
      p("M-18 -29L-29 -13L-20 -13L-9 -29Z", P),
  );
const apple = (x, y, c, r = 1) =>
  g(
    x,
    y,
    -12,
    r,
    p("M0 -22C-41 -45 -45 15 -12 32L0 28C28 42 52 -36 2 -23Z", c, I, 2.5) +
      line("M0 -17Q1 -29 -9 -41", I, 4) +
      leaf(-2, -30, T, 60, 0.75) +
      line("M-23 -7L-20 -12", P, 4),
  );
const fish = (x, y, c, s = 1) =>
  g(
    x,
    y,
    -7,
    s,
    p("M-48 0Q-7 -43 34 0L57 -24L53 25L34 2Q-7 45 -48 0Z", c, I) +
      oval(-25, -4, 7, P) +
      oval(-28, -4, 3) +
      line("M-16 -16Q-6 -1 -16 17M3 -11Q15 0 3 12M14 -10Q23 0 14 9"),
  );
const car = (x, y, c, s = 1) =>
  g(
    x,
    y,
    0,
    s,
    p("M-65 11L-60 -15L-38 -17L-23 -40L17 -41L38 -15L66 -8L66 10Z", c, I, 3) +
      p("M-29 -19L-18 -34H-6V-19ZM1 -34H14L28 -18H1Z", P) +
      wheel(-34, 10) +
      wheel(37, 10) +
      oval(58, -5, 4, Y),
  );
const ball = (x, y, c = Y, s = 1) =>
  g(
    x,
    y,
    0,
    s,
    oval(0, 0, 30, c, 30, I, 3) + line("M-20 -22Q-4 -1 -20 22M21 21Q4 0 19 -23M-30 0H30M0 -30V30"),
  );
const pennant = (x, y, c = R, s = 1) => g(x, y, 0, s, line("M0 0V-76", I, 4) + p("M0 -75L51 -61L0 -47Z", c));
const waves = (y, c = P) =>
  at(
    -20,
    y,
    repeat(11, (i) => at(i * 33, 0, line("M0 0Q9 11 17 0Q25 -9 33 0", c, 3))),
  );
const tile = (x, y, c, m = "") => at(x, y, box(-19, -19, 39, 39, c, I, 4) + m);
const blocks = (x, y, shape, c, a = 0, s = 1) =>
  g(x, y, a, s, shape.map(([i, j]) => tile(i * 40, j * 40, c, petals(0, 0, P, 0.67))).join(""));
const store = [];
const plate = (color, art) => store.push([color, art]);
// G01–G10
plate(
  L,
  hills(T, A) +
    plant(26, 186, Y, 0.84) +
    plant(292, 189, P, 0.65) +
    blocks(
      75,
      58,
      [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 2],
      ],
      R,
      -7,
    ) +
    blocks(
      136,
      44,
      [
        [0, 0],
        [1, 0],
        [2, 0],
        [1, 1],
      ],
      B,
      8,
    ) +
    bird(213, 148, I, 0, 0.85),
);
plate(
  D,
  stars() +
    repeat(8, (i) => g(0, 40 + i * 20, 0, 1, line("M-8 0Q75 40 158 0T330 0", B, 2))) +
    diamond(91, 110, R, -22, 0.9) +
    diamond(226, 97, Y, 19, 0.78) +
    diamond(153, 89, A, -4, 1.48) +
    burst(112, 25, P, 0.7) +
    burst(224, 150, P, 0.6),
);
const flask = (x, y, a, c) =>
  g(
    x,
    y,
    a,
    1,
    p("M-13 -62H13V-10L43 38Q48 52 33 52H-33Q-48 52 -42 37L-13 -10Z", P, I, 3) +
      p("M-30 20Q-5 4 25 13L41 40Q44 48 32 48H-32Q-42 48 -37 36Z", c) +
      line("M-19 -62H20", I, 5) +
      oval(-12, 33, 5, P) +
      oval(6, 22, 3, P),
  );
plate(
  K,
  stars(I) +
    flask(104, 114, -8, T) +
    flask(211, 106, 11, R) +
    oval(155, 57, 12, Y, 12, I) +
    oval(129, 33, 6, P, 6, I) +
    oval(160, 21, 4, I) +
    line("M28 178L278 173", I, 4),
);
const two = (x, y, c, a, s = 1) =>
  g(x, y, a, s, box(-36, -36, 72, 72, c, I, 5) + line("M-15 -13C-17 -32 23 -30 11 -7L-17 20H16", I, 8));
plate(
  A,
  cloud(58, 36) +
    two(76, 132, P, -10) +
    two(142, 62, Y, 5) +
    g(217, 128, 12, 1, box(-38, -38, 76, 76, R, I, 5) + line("M7 25V-24L-22 8H23", P, 8)) +
    burst(260, 59, I, 0.8) +
    line("M84 45L107 53M83 69L104 65"),
);
plate(
  Y,
  apple(86, 105, R, 1.1) +
    apple(153, 68, L, 1.24) +
    apple(217, 96, R, 1.18) +
    p("M43 105Q151 123 260 98Q244 178 148 179Q68 176 43 105", P, I, 3) +
    repeat(12, (i) => g(64 + i * 16, 126, 0, 1, p("M0 0L7 12L14 0Z", B))) +
    line("M86 155Q143 173 219 152", B, 5),
);
plate(
  D,
  stars() +
    line("M53 142L69 76L144 74L161 140L243 128", Y, 4) +
    line("M114 30L210 49L218 91", A, 4) +
    [
      [53, 142],
      [69, 76],
      [144, 74],
      [161, 140],
      [243, 128],
      [114, 30],
      [210, 49],
      [218, 91],
    ]
      .map(([x, y], i) => oval(x, y, 9, i > 4 ? A : Y) + burst(x, y, P, i % 2 ? 1.4 : 0.8))
      .join("") +
    cat(95, 197, 0.88, -6),
);
plate(
  A,
  line("M-5 150L306 62", P, 9) +
    oval(151, 106, 48, "none", 48, P, 5) +
    g(
      72,
      119,
      -8,
      1,
      oval(0, 9, 39, I, 30) + oval(0, 0, 39, R, 31, I) + oval(0, -11, 19, I, 16) + oval(0, -18, 19, R, 14, I),
    ) +
    g(
      224,
      70,
      -8,
      0.9,
      oval(0, 9, 39, I, 30) + oval(0, 0, 39, B, 31, I) + oval(0, -11, 19, I, 16) + oval(0, -18, 19, B, 14, I),
    ) +
    oval(157, 135, 21, I, 15) +
    line("M156 105L169 45M144 111L136 74"),
);
plate(
  T,
  stars(Y) +
    petals(151, 98, P, 3.8) +
    oval(151, 98, 22, Y) +
    line("M141 100Q151 115 162 98") +
    oval(143, 90, 3) +
    oval(159, 90, 3) +
    leaf(206, 193, L, 41, 1.8) +
    leaf(87, 193, Y, -47, 1.6),
);
const face = g(
  0,
  0,
  0,
  1,
  box(-51, -65, 102, 130, P, I, 6) +
    cat(0, 0, 0.85, 0, R) +
    petals(-33, -45, Y, 0.46) +
    petals(35, 45, T, 0.45),
);
plate(B, g(94, 103, -13, 1, face) + g(204, 87, 11, 1, face) + burst(26, 44, P, 0.7));
const storey = (x, y, w, c) =>
  at(
    x,
    y,
    box(-w / 2, -22, w, 24, c, I, 1) +
      repeat(Math.floor(w / 28), (i) => box(-w / 2 + 10 + i * 27, -17, 9, 14, P)),
  );
plate(
  K,
  cloud(46, 45) +
    cloud(270, 127) +
    sun(214, 49) +
    storey(142, 198, 150, T) +
    storey(155, 172, 140, Y) +
    storey(149, 146, 119, R) +
    storey(130, 121, 106, B) +
    storey(169, 96, 93, P) +
    storey(120, 51, 84, I) +
    bird(78, 116, I, 5, 0.64),
);

// 11–20
const arrow = (x, y, c, a = 0, s = 1) => g(x, y, a, s, p("M-45 -8H6V-26L45 0L6 25V8L-45 8Z", c, I));
plate(
  Y,
  town(115) +
    box(0, 125, 300, 75, T) +
    car(131, 137, R, 1.33) +
    arrow(165, 49, P, -6) +
    line("M57 166H110M148 166H195M238 166H290", P, 4),
);
const bubble = (x, y, c, r = 1) =>
  g(x, y, 0, r, oval(0, 0, 24, c, 24, I) + line("M-16 -5Q-14 -14 -7 -16", P, 4));
plate(
  B,
  waves(168) +
    waves(187) +
    fish(187, 141, Y, 1.16) +
    repeat(6, (i) =>
      bubble([70, 118, 166, 94, 142, 118][i], [39, 39, 39, 80, 80, 121][i], [K, Y, A, A, R, Y][i]),
    ) +
    bubble(235, 77, K, 0.69),
);
const bolt = (x, y, a) => g(x, y, a, 1, oval(0, 0, 15, P, 15, I) + line("M-11 0H11", I, 5));
const plank = (x, y, c, a) =>
  g(
    x,
    y,
    a,
    1,
    box(-101, -24, 202, 48, c, I, 14) +
      line("M-38 -9Q0 -14 57 -9M-47 10Q-28 4 25 8") +
      bolt(-76, 0, 16) +
      bolt(76, 0, -38),
  );
plate(
  A,
  plank(146, 103, Y, -31) +
    plank(153, 101, R, 30) +
    bolt(150, 101, 12) +
    bolt(57, 42, 27) +
    bolt(252, 149, 0),
);
plate(
  P,
  cloud(58, 32, A) +
    cloud(236, 161, A) +
    repeat(3, (i) =>
      g(
        151,
        54 + i * 46,
        i === 1 ? 173 : -8,
        1,
        p(
          "M-126 -18C-37 27 -33 -39 55 -14L55 -35L119 3L52 33L53 14C-8 -14 -59 47 -126 13L-103 6Z",
          [R, B, T][i],
          I,
        ),
      ),
    ) +
    bird(62, 46, I, 6, 0.72),
);
const note = (x, y, c, a = 0, s = 1) =>
  g(x, y, a, s, oval(0, 0, 16, c, 12) + p("M12 0V-68Q43 -58 36 -35L18 -48V0Z", c));
plate(
  R,
  g(
    150,
    159,
    -6,
    1,
    repeat(8, (i) => box(-128 + 32 * i, -34, 32, 89, P, I)) +
      repeat(7, (i) => (i === 2 || i === 6 ? "" : box(-106 + 32 * i, -33, 19, 49, I))),
  ) +
    note(76, 97, I, 8) +
    note(147, 66, P, -13, 0.8) +
    note(202, 77, I, 12) +
    burst(250, 91, Y),
);
const letter = (x, y, a, s = 1) =>
  g(
    x,
    y,
    a,
    s,
    box(-60, -39, 120, 78, P, I) +
      line("M-59 38L-10 -6M58 37L9 -7") +
      p("M-60 -39L0 9L60 -39Z", P, I) +
      oval(0, 5, 10, R),
  );
plate(
  L,
  hills() +
    repeat(5, (i) => g(i * 77, 158 + (i % 2) * 20, 0, 1, p("M-35 0L0 -110L36 0Z", T) + line("M0 10V-60"))) +
    letter(148, 103, -13, 1.1) +
    bird(143, 43, I, 2, 1.23),
);
plate(
  K,
  box(0, 167, 300, 40, I) +
    repeat(4, (i) => p("M" + (75 + 38 * i) + " 167l18 -45l20 45Z", R, I)) +
    line("M0 146Q38 56 94 58M200 45Q246 45 300 152", P, 4) +
    cat(145, 62, 0.93, 21) +
    note(229, 77, I, 24, 0.6),
);
plate(
  L,
  petals(71, 44) +
    petals(237, 150, P, 0.7) +
    line("M25 159C110 198 30 55 112 102S195 179 180 69", I, 31) +
    line("M25 159C110 198 30 55 112 102S195 179 180 69", T, 26) +
    oval(184, 69, 32, T, 27, I) +
    oval(196, 57, 9, P) +
    oval(197, 57, 4) +
    line("M211 74L232 78L242 70M232 78L240 86", R, 3) +
    apple(252, 51, R, 0.51),
);
const isle = (x, y, c, s) =>
  g(x, y, 0, s, oval(0, 0, 65, Y, 23, I) + oval(0, -6, 58, L, 17) + pennant(-7, -8, c));
plate(
  B,
  waves(115) + waves(167) + isle(87, 92, P, 0.85) + isle(193, 150, R, 1.18) + bird(135, 45, I, -8, 0.6),
);
plate(
  D,
  stars() +
    oval(143, 103, 71, Y) +
    oval(123, 76, 15, P) +
    oval(129, 75, 7) +
    p("M141 110L228 71V151Z", D) +
    apple(229, 107, R, 0.7) +
    g(149, 108, -24, 1, line("M-71 -26C-173 -16 -147 58 45 24M89 14Q159 -21 61 -21", A, 4)),
);
// 21–30
const cord = line("M-7 125Q120 97 310 120", I, 7) + p("M140 112L153 110L164 154L149 148L135 157Z", R);
plate(
  A,
  hills() +
    cat(69, 83, 0.92, -19) +
    cat(228, 87, 0.98, 19, T) +
    cord +
    burst(150, 55, I, 1.4) +
    repeat(4, (i) => oval([47, 93, 207, 250][i], [119, 114, 114, 116][i], 10)),
);
const tank = (x, y, c) =>
  at(
    x,
    y,
    box(-75, 3, 150, 49, I, I, 25) +
      repeat(5, (i) => wheel(-54 + 27 * i, 27, 11)) +
      p("M-74 5L-35 -42H31L75 5Z", c, I) +
      p("M-35 -42L-12 5L31 -42", P, I) +
      g(38, -35, -17, 1, box(-28, -7, 109, 14, c, I)),
  );
plate(K, hills(Y, P) + tank(117, 110, T) + burst(257, 61, R, 2) + bird(89, 52, I, -6, 0.86));
const pent = p("M0 -18L19 -6L11 16H-11L-18 -6Z");
plate(
  T,
  oval(150, 100, 81, "none", 81, P, 3) +
    line("M150 0V200M0 49H38V154H0M300 49H260V154H300", P, 4) +
    g(
      151,
      101,
      14,
      1.24,
      oval(0, 0, 51, P, 51, I) +
        pent +
        repeat(5, (i) => g(0, 0, i * 72, 1, line("M0 -17V-39") + at(0, -51, pent))),
    ),
);
const seal = (x, y, c, s) =>
  '<g transform="translate(' +
  x +
  " " +
  y +
  ") scale(" +
  s +
  ' 1)">' +
  p("M-62 32L-46 5L-34 25Q-12 29 -15 -19C-20 -97 55 -73 51 -36Q47 -22 31 -21Q38 69 -62 32Z", c, I) +
  oval(33, -48, 7, P) +
  oval(36, -48, 4) +
  oval(53, -32, 7) +
  line("M35 -31L64 -21M35 -31L60 -39M1 12L19 37L26 14") +
  "</g>";
plate(
  A,
  box(0, 129, 300, 80, P) +
    oval(150, 145, 124, "none", 32, B, 3) +
    seal(94, 103, B, 1) +
    seal(206, 103, K, -1) +
    burst(150, 30, R),
);
const checks = (x, y) =>
  g(
    x,
    y,
    -7,
    1,
    repeat(24, (i) =>
      box((i % 6) * 13, Math.floor(i / 6) * 13, 13, 13, (i + Math.floor(i / 6)) % 2 ? P : I),
    ) + line("M0 0V94", I, 4),
  );
plate(
  Y,
  checks(133, 35) +
    box(0, 126, 300, 80, T) +
    car(99, 104, B, 0.93) +
    car(191, 152, R, 1.12) +
    line("M14 93H32M54 141H102M27 150H86", P, 3),
);
const cross = line("M-18 -18L20 21M-16 20L17 -19", R, 10);
plate(
  P,
  g(
    150,
    99,
    -6,
    1,
    line("M-34 -92L-31 93M31 -97L32 92M-105 -27L106 -33M-102 28L109 32", I, 4) +
      repeat(3, (i) => at(i * 65 - 65, i * 58 - 58, cross)) +
      oval(63, -58, 17, "none", 19, B, 9) +
      oval(0, 58, 18, "none", 18, B, 9) +
      oval(-66, -3, 19, "none", 18, B, 9),
  ),
);
plate(
  A,
  g(
    149,
    107,
    -3,
    1,
    box(-107, -73, 214, 145, I, I, 9) +
      repeat(24, (i) =>
        oval(
          -87 + (i % 6) * 35,
          -54 + Math.floor(i / 6) * 35,
          14,
          { p: P, y: Y, r: R, b: B }["pppyrppppyrppyrbyybrrrrb"[i]],
        ),
      ),
  ) + bird(84, 26, I, 0, 0.7),
);
const boat = (x, y, s = 1) =>
  g(
    x,
    y,
    -4,
    s,
    p("M-95 0L100 -9L64 32H-66Z", I) +
      box(-54, -50, 21, 49, R, I) +
      box(-22, -67, 22, 66, R, I) +
      box(-70, -29, 126, 28, P, I) +
      repeat(5, (i) => oval(-51 + i * 22, -15, 6, B)) +
      line("M43 -30V-79") +
      p("M43 -79L83 -69L43 -58Z", Y),
  );
plate(B, cloud(72, 41) + sun(238, 42) + boat(149, 116) + waves(147) + waves(175));
plate(
  L,
  hills(T, A) +
    oval(161, 134, 86, Y, 23) +
    oval(186, 134, 21, I, 7) +
    pennant(186, 134, R, 1.35) +
    line("M42 -9L98 114", I, 8) +
    box(88, 109, 43, 17, I, I, 6) +
    oval(148, 122, 13, P, 13, I) +
    bird(87, 60, I, -16, 0.78),
);
plate(
  R,
  repeat(10, (i) => p("M" + (i * 32 - 13) + " 0l16 31l16 -31Z", P)) +
    box(0, 169, 300, 32, Y) +
    oval(150, 107, 61, "none", 70, P, 8) +
    cat(147, 96, 1.02, -17) +
    box(146, 150, 8, 50, I) +
    burst(243, 96, Y, 1.4) +
    ball(63, 144, A, 0.79),
);

// 31–40
plate(
  A,
  plant(79, 142, P, 1.04) +
    plant(224, 160, Y, 1.23) +
    line("M150 154V72", T, 5) +
    leaf(150, 129, T, -54, 1.5) +
    leaf(150, 109, L, 35) +
    diamond(150, 57, R, 5, 0.9) +
    p("M98 123L201 125L185 188H115Z", R, I) +
    box(94, 117, 112, 22, Y, I) +
    petals(150, 162, P, 0.94),
);
plate(
  K,
  repeat(3, (i) =>
    g(
      83 + 67 * i,
      101,
      [-8, 4, 10][i],
      1,
      box(-27, -72, 54, 151, P, I, 21) +
        box(-31, -78, 62, 12, P, I) +
        repeat(3, (j) => bubble(0, 51 - j * 46, [Y, B, T, R][(i + j) % 4], 0.9)),
    ),
  ),
);
const key = (x, y, a, s = 1) =>
  g(
    x,
    y,
    a,
    s,
    p("M-12 -6H64V18H51V6H38V15H24V6H-12Z", Y, I) + oval(-31, 0, 24, Y, 24, I) + oval(-31, 0, 11, I),
  );
plate(
  D,
  stars() +
    g(
      124,
      126,
      6,
      1,
      box(-68, -81, 136, 82, R, I, 28) +
        box(-68, -28, 136, 87, R, I) +
        box(-69, -23, 138, 16, Y, I) +
        box(-9, -22, 19, 30, Y, I) +
        oval(1, -8, 5),
    ) +
    key(202, 109, -41, 1.18) +
    bird(107, 33, I, 4, 0.86),
);
plate(
  P,
  blocks(
    90,
    63,
    [
      [0, 0],
      [1, 0],
      [0, 1],
      [0, 2],
    ],
    R,
    6,
  ) +
    blocks(
      144,
      105,
      [
        [0, 0],
        [0, 1],
        [1, 1],
        [2, 1],
      ],
      T,
      1,
    ) +
    blocks(
      207,
      49,
      [
        [0, 0],
        [0, 1],
        [1, 1],
      ],
      Y,
      -11,
    ) +
    burst(49, 99),
);
plate(
  A,
  cloud(58, 48) +
    sun(247, 67) +
    town(166) +
    line("M-4 56L97 112L247 60L315 100", I, 9) +
    ball(158, 55, R, 1.01) +
    bird(77, 81, I, 13, 0.64),
);
plate(
  B,
  stars() +
    box(141, 0, 18, 200, P, I) +
    repeat(4, (i) =>
      g(
        150,
        62 + i * 41,
        i % 2 ? 7 : -9,
        1,
        oval(0, 5, 80, I, 14) + oval(0, 0, 80, [Y, K, R, A][i], 14, I) + p("M0 0L45 13L9 16Z", B),
      ),
    ) +
    bubble(100, 39, R),
);
const frog =
  oval(0, 10, 60, L, 41, I) +
  repeat(2, (i) => at(i * 60 - 30, -26, oval(0, 0, 23, L, 23, I) + oval(1, -1, 16, P) + oval(4, -4, 8))) +
  line("M-35 12Q0 45 34 9", I, 4) +
  oval(-8, 6, 2) +
  oval(7, 6, 2);
plate(
  T,
  waves(63, A) +
    waves(163, A) +
    oval(139, 136, 91, L, 29, I) +
    g(134, 93, -10, 1, frog) +
    petals(214, 113, K, 1.42) +
    petals(42, 40) +
    bird(237, 45, I, 0, 0.7),
);
const pencil = (x, y, a, c) =>
  g(
    x,
    y,
    a,
    1,
    box(-14, -78, 28, 139, c, I) +
      line("M-6 -78V61M7 -78V61") +
      p("M-14 61H14L0 95Z", P, I) +
      p("M-6 81H6L0 95Z"),
  );
plate(
  P,
  repeat(3, (i) =>
    g(
      74 + i * 65,
      74 - (i % 2) * 28,
      i * 14 - 12,
      1,
      line("M0 40Q-35 71 0 121") + oval(0, 0, 32, [Y, B, R][i], 42, I) + line("M-21 -10L-17 -20", P, 5),
    ),
  ) +
    g(
      188,
      129,
      57,
      1,
      box(-11, -98, 22, 125, T, I, 10) + box(-13, 10, 26, 26, Y, I) + p("M-13 36Q-25 64 11 91Q26 57 13 36Z"),
    ),
);
plate(
  D,
  stars() +
    town(199) +
    g(
      143,
      84,
      12,
      1,
      line("M-18 -61Q0 -112 18 -61M0 43V95", Y, 4) +
        oval(0, 0, 60, R, 59, I) +
        repeat(7, (i) => {
          let y = (i - 3) * 14,
            r = Math.sqrt(3600 - y * y);
          return at(0, y, line("M-" + r + " 0Q0 13 " + r + " 0", Y, 3));
        }) +
        box(-24, -62, 48, 13, I) +
        box(-23, 56, 46, 12, I) +
        petals(0, 0, P, 1.66),
    ),
);
plate(
  L,
  cloud(223, 34) +
    hills() +
    line("M-9 68Q30 154 112 149M315 55Q259 104 201 104", I, 9) +
    leaf(70, 143, T, -9, 1.46) +
    leaf(72, 144, P, -76) +
    leaf(239, 95, T, -33, 1.45) +
    cat(145, 82, 1, -17) +
    burst(138, 162, P),
);
// 41–50
const pix = (x, y, s, rows) =>
  g(
    x,
    y,
    0,
    s,
    rows
      .map((r, j) =>
        repeat(r.length, (i) => box(i * 14, j * 14, 14, 14, [P, I, R, Y, B, T, A][+r[i]], "none", 0)),
      )
      .join(""),
  );
plate(
  Y,
  pix(66, 19, 1.02, [
    "010000000010",
    "011000000110",
    "011111111110",
    "111111111111",
    "100011110001",
    "103011110301",
    "111112211111",
    "111111111111",
    "011100001110",
    "001111111100",
    "000111111000",
  ]) + pencil(242, 117, 19, R),
);
plate(
  D,
  stars() +
    g(
      149,
      103,
      10,
      1,
      repeat(12, (i) =>
        g(0, 0, i * 30, 1, p("M0 0L-23 -81L0 -98L23 -81Z", [Y, R, A, P, B, T][i % 6], I, 4)),
      ) +
        oval(0, 0, 52, T, 52, I, 4) +
        petals(0, 0, P, 2.38),
    ),
);
plate(
  K,
  p("M54 85L145 31L236 85V184H54Z", Y, I) +
    p("M30 88L145 9L267 89L247 91L145 36L49 91Z", R, I) +
    box(70, 94, 84, 90, A, I) +
    box(155, 94, 64, 90, P, I) +
    cat(113, 131, 0.69, -7) +
    box(69, 159, 86, 26, T, I) +
    plant(190, 178, R, 0.73) +
    bird(211, 34, I, 7, 0.6),
);
const cube = (x, y, c) =>
  at(x, y, p("M-37 0L0 -20L37 0L0 20Z", P, I) + p("M-37 0V42L0 62V20Z", c, I) + p("M37 0V42L0 62V20Z", T, I));
plate(
  A,
  sun(65, 49) +
    cloud(231, 78) +
    cube(146, 69, Y) +
    cube(109, 89, Y) +
    cube(183, 89, Y) +
    cube(72, 109, R) +
    cube(146, 109, R) +
    cube(220, 109, R) +
    cube(146, 27, Y) +
    cube(183, 47, L) +
    cube(146, 67, B) +
    cube(146, 130, Y),
);
plate(
  B,
  sun(67, 50) +
    cloud(239, 159, A) +
    cloud(151, 113, P, 2.6) +
    oval(126, 99, 5) +
    oval(171, 99, 5) +
    line("M135 111Q147 129 162 111", I, 3) +
    g(
      170,
      52,
      15,
      1,
      box(-34, -43, 68, 44, R, I, 11) + box(-54, -8, 108, 14, R, I, 5) + petals(23, -17, Y, 0.69),
    ) +
    repeat(5, (i) => oval(80 + i * 31, 158 + (i % 2) * 19, 4, A, 9)),
);
const cog = (x, y, c, s = 1) =>
  g(
    x,
    y,
    -8,
    s,
    repeat(9, (i) => g(0, 0, i * 40, 1, box(-10, -52, 20, 20, c, I))) +
      oval(0, 0, 40, c, 40, I) +
      oval(0, 0, 15, P, 15, I),
  );
plate(
  Y,
  cog(101, 114, R, 1.21) +
    cog(191, 63, T, 0.85) +
    cog(212, 138, B, 0.8) +
    bolt(101, 114, 42) +
    bird(61, 44, I, 10, 0.89),
);
plate(
  A,
  g(
    128,
    99,
    -7,
    1,
    box(-82, -82, 159, 170, P, I) +
      repeat(7, (i) => box(-91, -65 + i * 21, 22, 6, I)) +
      pix(-60, -43, 1, [
        "000220000",
        "002332000",
        "022332200",
        "222332220",
        "010101010",
        "001111100",
        "000121000",
      ]),
  ) + pencil(224, 104, 21, Y),
);
plate(
  Y,
  p("M0 0H300V83Q247 44 131 107T0 148", B) +
    waves(42) +
    g(
      147,
      114,
      -9,
      1,
      line("M-61 -24Q-2 -144 61 -24", I, 4) +
        p("M-62 -29H62L43 59H-43Z", R, I) +
        oval(0, -29, 62, P, 11, I) +
        petals(0, 14, P, 1.39),
    ) +
    fish(60, 77, A, 0.62) +
    p("M210 169L245 92L269 102L227 176Z", T, I) +
    oval(262, 81, 20, T, 23, I),
);
const chess = g(
  146,
  99,
  7,
  1,
  repeat(25, (i) => box(-90 + (i % 5) * 36, -90 + Math.floor(i / 5) * 36, 36, 36, i % 2 ? T : A, "none", 0)),
);
plate(
  L,
  chess +
    g(
      151,
      100,
      0,
      1,
      p("M-54 57Q-48 12 -22 8L-11 -24L-40 -4L-59 -23L-14 -59L-13 -79L13 -61Q52 -52 47 54Z", P, I, 4) +
        oval(-12, -44, 4) +
        box(-57, 53, 113, 18, R, I),
    ) +
    petals(57, 69) +
    petals(242, 139, Y),
);
const robot =
  box(-64, -45, 128, 95, A, I, 16) +
  line("M0 -46V-74", I, 4) +
  oval(0, -76, 10, R, 10, I) +
  repeat(2, (i) => at(-29 + i * 58, -9, oval(0, 0, 20, P, 20, I) + oval(3, 2, 9))) +
  box(-24, 22, 48, 11, I) +
  repeat(4, (i) => box(-18 + i * 11, 24, 5, 7, Y));
plate(
  R,
  stars() +
    g(143, 105, -9, 1, robot) +
    g(238, 65, 13, 1, line("M-18 -12C-18 -49 37 -31 14 -5L0 6V16", P, 11) + oval(0, 34, 6, P)),
);

// 51–58
plate(
  T,
  stars() +
    waves(167, A) +
    waves(183, A) +
    g(
      151,
      99,
      -8,
      1,
      p("M0 -83C-15 -47 -68 0 -62 25C-59 92 61 85 61 27Q61 -9 0 -83Z", A, I, 3) +
        oval(-22, 12, 9) +
        oval(20, 12, 9) +
        line("M-13 37Q0 24 13 37", I, 4) +
        line("M-48 21L-41 4", P, 5),
    ),
);
const tower = (x, y) =>
  at(x, y, box(-26, 0, 52, 80, P, I) + p("M-33 1L0 -47L34 1Z", R, I) + box(-5, 17, 10, 24, I));
plate(
  A,
  cloud(58, 42) +
    sun(243, 69) +
    box(0, 141, 300, 67, B) +
    p("M60 167V104H247V164H203Q160 81 108 167Z", Y, I) +
    tower(84, 84) +
    tower(224, 84) +
    waves(171) +
    pennant(144, 102, R, 1.14),
);
plate(
  D,
  stars() +
    oval(149, 136, 119, "none", 113, A, 3) +
    oval(147, 93, 61, Y) +
    isle(149, 137, R, 1.48) +
    waves(179, B) +
    cat(145, 105, 0.8, -5),
);
const glass = g(135, 85, -38, 1, box(-10, 52, 20, 85, R, I, 7) + oval(0, 0, 62, A, 62, I, 9));
plate(
  Y,
  repeat(6, (i) => box(10 + i * 53, 13, 35, 177, P)) +
    glass +
    cat(134, 88, 1, -7) +
    line("M93 60L113 42", P, 4),
);
plate(
  K,
  hills() +
    checks(166, 49) +
    g(109, 86, 25, 1, box(-12, -63, 24, 121, Y, I, 11) + box(-12, -20, 24, 41, R, I)) +
    bird(151, 140, I, -16, 1.39) +
    line("M32 77H64M27 89H60M24 106H46", P, 4),
);
plate(
  A,
  hills() +
    repeat(3, (i) =>
      g(
        69 + i * 80,
        i % 2 ? 109 : 131,
        0,
        i % 2 ? 1.14 : 0.83,
        box(-6, 0, 12, 58, I) + oval(0, -14, 51, T, 53) + apple(21, -26, R, 0.47) + apple(-17, -9, Y, 0.57),
      ),
    ) +
    cloud(67, 50, I, 1.2) +
    cloud(209, 38, I, 1.3) +
    p("M60 62L42 86H54L47 106L76 74H63L74 62", Y),
);
plate(
  P,
  line("M-5 50H100V135H52V96H-5M148 -4V52H252V149H174V202M304 98H204V99H149V176H95V208", T, 17) +
    key(141, 109, -41, 1.24) +
    burst(66, 95, R) +
    bird(205, 34, I, 3, 0.77),
);
plate(
  D,
  stars() +
    p("M176 66L0 15V119Z", Y) +
    p("M151 157L165 58H200L215 154Z", P, I) +
    p("M160 88L202 75L206 98L156 114ZM155 134L208 119L212 138L158 155Z", R) +
    box(161, 49, 42, 23, Y, I) +
    p("M149 49L182 25L214 49Z", R, I) +
    hills(T, B) +
    waves(172) +
    waves(187, A) +
    boat(67, 149, 0.43),
);

// End-of-page vignettes. Kept off the playfield, printed on transparent stock.
const ledge = line("M12 85Q101 80 341 86", I, 1.8);
const kitten = (x, y, s = 1, c = I) =>
  g(
    x,
    y,
    0,
    s,
    line("M0 -7C-46 -10 -27 -50 -62 -43", c, 7) +
      p("M-20 1Q-22 -62 5 -51Q21 -43 23 0Z", c) +
      cat(7, -55, 0.64, -9, c) +
      line("M-9 -30L0 -24L12 -28M-10 -18L7 -15L16 -19", P, 2),
  );
const thread = line("M10 80C36 67 95 95 100 59S35 81 140 80S210 62 250 76Q284 88 336 61", R, 2);
const yarn =
  oval(134, 64, 19, R) +
  line("M115 62Q132 59 141 47M116 71Q138 67 146 51M124 80Q143 74 152 58M132 45L153 66", P, 1.2);
const wire = line("M-2 48Q103 81 212 50T378 61", I, 1.6);
const train = repeat(3, (i) =>
  at(70 + i * 81, 68, box(-38, -26, 77, 26, [T, Y, R][i], I) + wheel(-18, 6, 9) + wheel(18, 6, 9)),
);
const endings = [
  ledge +
    plant(46, 83, R, 0.65) +
    plant(80, 85, Y, 0.48) +
    kitten(159, 84, 0.82) +
    petals(209, 75, P, 0.56) +
    bird(239, 71, I, -9, 0.54) +
    plant(309, 86, Y, 0.79),
  thread + yarn + kitten(250, 84, 0.9) + bird(58, 62, I, 0, 0.61),
  wire +
    bird(80, 42, I, 0, 0.79) +
    bird(125, 49, T, 9, 0.5) +
    bird(160, 39, I, -10, 0.68) +
    note(206, 31, R, 6, 0.32) +
    cat(288, 87, 0.8, 17),
  ledge +
    kitten(100, 84, 0.72, T) +
    ball(170, 69, R, 0.52) +
    g(238, 85, 0, 1, '<g transform="scale(-1 1)">' + kitten(0, 0, 0.9) + "</g>"),
  ledge +
    cat(69, 32, 0.43, 12) +
    cat(146, 29, 0.46, -12, T) +
    cat(230, 33, 0.52, 8) +
    train +
    box(269, 33, 45, 36, I) +
    box(281, 17, 14, 22, I) +
    wheel(289, 72, 12) +
    cloud(305, 10, A, 0.43),
  g(177, 70, 0, 0.88, boat(0, -11, 0.67)) +
    waves(81, B) +
    fish(64, 57, Y, 0.55) +
    bird(264, 36, I, -12, 0.57) +
    sun(313, 36, Y, 0.53),
  ledge +
    g(102, 61, -22, 0.58, letter(0, 0, 0)) +
    bird(109, 23, I, -5, 0.56) +
    kitten(256, 85, 0.86) +
    leaf(308, 86, T, 43, 0.76),
  g(175, 46, 0, 0.53, pencil(0, 0, 80, Y)) +
    line("M119 55Q30 -10 18 42C3 85 115 83 150 74T275 83", T, 2) +
    kitten(293, 84, 0.8) +
    burst(104, 24, R, 0.6),
];
export { store, endings };
export {
  I,
  P,
  R,
  Y,
  B,
  T,
  A,
  L,
  K,
  D,
  V,
  repeat,
  p,
  line,
  oval,
  box,
  g,
  at,
  burst,
  stars,
  petals,
  leaf,
  plant,
  cat,
  bird,
  hills,
  cloud,
  town,
  sun,
  wheel,
  diamond,
  apple,
  fish,
  car,
  ball,
  pennant,
  waves,
  tile,
  flask,
  face,
  arrow,
  bubble,
  bolt,
  plank,
  note,
  letter,
  isle,
  tank,
  seal,
  checks,
  boat,
  key,
  frog,
  pencil,
  cube,
  cog,
  robot,
  tower,
  kitten,
};
