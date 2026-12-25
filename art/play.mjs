import { mkdirSync } from "node:fs";

import {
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
} from "./edice.mjs";
mkdirSync("public/tisk", { recursive: true });
const svg = (w, h, art) =>
  '<svg xmlns="http://www.w3.org/2000/svg" width="' +
  w +
  '" height="' +
  h +
  '" viewBox="0 0 ' +
  w +
  " " +
  h +
  '" stroke-linecap="round" stroke-linejoin="round">' +
  art +
  "</svg>";
const marks = {},
  plates = [];
function mark(name, art) {
  if (name in marks) throw Error(name);
  marks[name] = art;
}
function board(id, h, color, art) {
  plates.push([id, h, box(-1, -1, 302, h + 2, color) + art]);
}
const faint = (opacity, art) => '<g opacity="' + opacity + '">' + art + "</g>";
const scatter = (n, h, fn) =>
  repeat(n, (i) =>
    g(
      (i * 73 + 17) % 300,
      (i * 97 + 11 + ((i * i * 31) % 89)) % h,
      i % 2 ? 7 : -6,
      0.62 + (i % 3) * 0.14,
      fn(i),
    ),
  );
const grass = (n, h, c = T) =>
  scatter(n, h, (i) => (i % 4 ? line("M-4 -3L0 2L5 -5", c, 1.3) : petals(0, 0, P, 0.31)));
const night = (n, h) => scatter(n, h, (i) => (i % 4 ? oval(0, 0, 1.4, P) : burst(0, 0, i % 3 ? P : Y, 0.52)));
const mirror = (art) => '<g transform="scale(-1 1)">' + art + "</g>";
const pair = (art) => art + mirror(art);
const team = ["#245980", "#b63422", "#79416c", "#815414"];
const wood = repeat(8, (i) =>
  at(0, 9 + i * 16, line("M-9 0 C75 -15 84 19 152 0 S254 3 322 0", "#9e5635", 1.3)),
);
const star = (c = Y) => p("M-2 -46L12 -14L46 -12L22 10L29 42L0 27L-30 42L-24 9L-46 -14L-13 -14Z", c, I, 4);
const petalsBig = petals(0, 0, P, 2);
const lips = line("M-8 7Q0 17 10 5", I, 3.8);
const eyes = oval(-13, -6, 4, I, 6) + oval(12, -7, 4, I, 6);
// Garden tiles, faceted stones, numbered islands and orchard
[B, T, R, "#798b3c", "#875477"].forEach((c, i) =>
  mark(
    "tile" + (i + 1),
    p("M-43 -44Q-22 -48 40 -42Q48 -36 44 43L-42 45Q-47 10 -43 -44", c, I, 4) +
      [
        petalsBig,
        leaf(-22, 25, P, 42, 1.7),
        g(0, 0, 30, 0.83, petalsBig),
        g(0, 9, 0, 1, pair(leaf(0, 8, P, 36, 1.22))),
        g(0, 0, 12, 0.8, star(P)),
      ][i],
  ),
);
board(
  "garden",
  300,
  L,
  grass(46, 300) +
    faint(
      0.32,
      repeat(11, (i) => at(0, i * 30, line("M0 0Q95 19 300 -2", P))),
    ),
);
board(
  "falls",
  300,
  D,
  repeat(13, (i) => at(0, i * 25, line("M0 -7C87 14 95 -24 172 3S294 8 320 -4", B, 1.5))) + night(20, 300),
);
mark("gem0", diamond(0, 0, P));
mark("gem1", diamond(0, 0, "#91dbeb", 0, 0.98));
mark(
  "gem2",
  p("M0 -44L38 -23L36 24L-1 44L-37 23L-39 -24Z", "#f56854", I, 4) +
    line("M0 -44V-19L36 24M0 -19L-37 23M-39 -24L0 -19L38 -23M0 -19V44", I, 2.7) +
    line("M-26 -21L-10 -31", P, 5),
);
mark(
  "gem3",
  p("M-37 -25L-22 -39L25 -37L39 -20L35 25L21 40H-26L-38 24Z", "#91c77c", I, 4) +
    box(-20, -20, 40, 40, "none", I, 6) +
    line("M-36 -27L-20 -17M20 17L35 24M19 -19L36 -24M-19 18L-35 22", I, 3) +
    line("M-22 -29L6 -28", P, 5),
);
mark("gem4", star() + line("M-1 -44V2L-30 40M0 2L30 42M0 2L44 -12M0 2L-44 -13", I, 2));
mark(
  "gem5",
  p("M-43 34L2 -42L44 36Z", "#d2b2dc", I, 4) +
    line("M-42 34L0 12L43 34M0 12L2 -41", I, 3) +
    line("M-16 7L-6 -12", P, 6),
);
board(
  "lab",
  180,
  K,
  scatter(25, 180, (i) => (i % 3 ? oval(0, 0, 5, i % 2 ? P : Y, 6, I) : burst(0, 0, I, 0.65))),
);
board(
  "islands",
  300,
  A,
  cloud(58, 57, P, 1.5) + cloud(248, 156) + sun(243, 44) + cloud(112, 242) + hillsAt(300),
);
function hillsAt(y) {
  return at(0, y - 201, hills());
}
board(
  "bowl",
  400,
  "#f4c458",
  cloud(72, 40, P, 0.94) +
    bird(205, 51, I, 0, 0.81) +
    faint(
      0.26,
      repeat(5, (i) => at(0, 124 + i * 46, waves(0, P))),
    ) +
    p("M0 313Q150 380 300 311V406H0Z", P, I, 3) +
    line("M0 327Q150 390 300 325", B, 5) +
    repeat(14, (i) => at(i * 22, 338 + 30 * Math.sin((i / 14) * Math.PI), p("M-8 0L1 11L9 0Z", B))),
);
[R, Y, V, L, "#e78631", K, T, "#b7673a", "#cf4071", "#7ca72f"].forEach((c, i) => {
  const flesh = oval(0, 3, 41, c, 40, I, 3) + line("M-29 -6Q-25 -18 -14 -22", P, 5);
  const peel = line("M-2 -28Q3 -34 -7 -43", I, 4) + leaf(-2, -30, T, 69, 0.83);
  const detail = [
    peel,
    oval(0, 3, 30, "none", 29, P, 3) + repeat(7, (k) => g(0, 3, (k * 360) / 7, 1, line("M0 -6V-27", P, 3))),
    burst(2, 2, P, 1.7),
    peel,
    line("M-14 -34Q10 1 -10 40") + peel,
    oval(0, 2, 18, "#a84b28", 23, I),
    repeat(5, (k) => g(0, 2, k * 72, 1, oval(0, -21, 4, I, 8))),
    petals(0, 3, P, 1.66),
    scatter(0, 1, () => ""),
    pair(line("M-15 -32Q-34 2 -14 37", T, 4)),
  ][i];
  mark("fruit" + (i + 1), i === 3 || i === 8 ? apple(0, 6, c, 1.18) : flesh + detail);
});
board(
  "stars",
  300,
  D,
  night(85, 300) +
    faint(0.4, cat(230, 300, 0.87, -17)) +
    line("M-10 75L44 14L160 -7M-9 251L47 272L68 312", B),
);
board(
  "ice",
  480,
  "#c9e2dd",
  faint(
    0.44,
    scatter(28, 480, (i) => (i % 4 ? line("M-9 2L8 -5M-4 5L12 -3", P) : burst(0, 0, B, 0.8))),
  ) + pairIce(),
);
function pairIce() {
  let h = at(
    0,
    0,
    p("M0 0H82L0 43Z", B) +
      p("M300 0H218L300 43Z", B) +
      line("M13 100Q28 29 85 25M285 100Q272 29 215 25", P, 4),
  );
  return h + g(300, 480, 180, 1, h);
}
team
  .slice(0, 2)
  .forEach((c, i) =>
    mark(
      "paddle" + i,
      oval(0, 2, 45, I, 44) +
        oval(0, -3, 43, c, 40, I, 3) +
        oval(0, -9, 24, I, 22) +
        oval(0, -14, 21, c, 18, I) +
        line("M-30 -19L-19 -30", P, 5),
    ),
  );
board(
  "signal",
  365,
  "none",
  at(0, 165, hills()) +
    plant(50, 353, Y, 0.93) +
    plant(267, 352, P, 0.8) +
    leaf(173, 360, T, 48, 1.47) +
    line("M150 360Q167 300 150 178", I, 5) +
    leaf(154, 270, L, -47, 1.6) +
    leaf(154, 299, T, 43, 1.6) +
    bird(90, 65, I, -14, 0.75) +
    cloud(266, 39),
);
mark(
  "bloom",
  g(
    0,
    0,
    0,
    1.07,
    repeat(8, (i) => g(0, 0, i * 45 - 5, 1, oval(0, -23, 10, P, 19, I, 1.7))) +
      oval(0, 0, 18, Y, 18, I) +
      g(0, 0, 0, 0.78, eyes + lips),
  ),
);
mark("bud", leaf(0, 35, L, -16, 1.74) + leaf(0, 35, T, 17, 1.73));
mark(
  "card",
  box(-43, -43, 86, 86, P, I, 5) +
    cat(0, 2, 0.75, -9, R) +
    petals(32, -31, Y, 0.46) +
    petals(-31, 34, T, 0.48),
);
board(
  "roofs",
  350,
  K,
  sun(237, 55, Y, 1.35) +
    cloud(20, 58) +
    cloud(145, 110) +
    cloud(280, 185) +
    town(316) +
    bird(86, 265, I, -4, 0.79),
);

// Street, bay, workshop and sheet music
mark("mourek", cat(0, 0, 0.84, -7));
mark("blackbird", bird(0, 0, I, -10, 1.05));
mark("quaver", note(-9, 27, I, 0, 1.08));
board(
  "estuary",
  469,
  B,
  scatter(22, 469, (i) => oval(0, 0, (i % 5) + 3, "none", (i % 5) + 3, "#ffffff40")) +
    waves(408) +
    waves(458, A) +
    fish(64, 431, Y, 0.78) +
    fish(242, 435, K, 0.52),
);
board(
  "oak",
  153,
  "#efb650",
  faint(0.4, wood) + oval(47, 64, 23, "none", 11, "#ab6137") + oval(48, 64, 12, "none", 6, "#ab6137"),
);
board(
  "bench",
  300,
  A,
  scatter(19, 300, (i) => g(0, 0, i * 71, 0.75, bolt(0, 0, 15))),
);
board(
  "score",
  440,
  R,
  faint(
    0.44,
    repeat(5, (i) => line("M-12 " + (40 + i * 18) + "q240 67 334 -12", P)),
  ) +
    note(59, 88, I, -12, 0.72) +
    note(140, 113, P, 9, 0.85) +
    bird(239, 73, I, 4, 1) +
    faint(0.22, night(24, 350)),
);
const fir = (x, y, s, c = T) =>
  g(x, y, 0, s, box(-3, -34, 6, 36, I) + p("M-29 -14L-12 -54L-22 -48L0 -110L20 -53L13 -55L30 -12Z", c, I));
board(
  "mail",
  375,
  A,
  sun(148, 38, Y, 1.25) +
    cloud(63, 47) +
    cloud(255, 24) +
    town(102) +
    box(0, 98, 300, 284, L) +
    at(0, 106, grass(89, 280)) +
    repeat(6, (i) =>
      fir(
        [7, 48, 90, 201, 245, 285][i],
        116 + (i % 3) * 17,
        [1, 0.83, 0.47, 0.69, 0.97, 1.25][i],
        i % 2 ? T : I,
      ),
    ) +
    p("M111 97L190 97L350 375H-51Z", "#edb973", I) +
    faint(
      0.27,
      at(
        0,
        130,
        scatter(57, 250, () => line("M-3 5L3 1", "#944b26")),
      ),
    ),
);
mark("mail", letter(0, 0, -8, 0.72));
mark(
  "fox",
  p("M-43 -38L-12 -21L13 -22L42 -38L35 11L0 39L-36 13Z", R, I, 4) +
    p("M-35 3Q-11 0 0 22Q14 2 36 4L0 39Z", P) +
    oval(0, 28, 8, I, 6) +
    eyes +
    p("M-26 -21L-32 -36L26 -40L22 -22Z", B, I, 3) +
    oval(0, -20, 26, I, 5) +
    oval(1, -31, 5, Y),
);
board(
  "concert",
  300,
  K,
  sun(230, 77, Y, 1.6) +
    cloud(26, 42) +
    repeat(4, (i) => note(i * 93 + 15, 123 - (i % 2) * 34, i % 2 ? I : P, 17 * i - 23, 0.68)) +
    p("M0 164L44 106L124 185L200 126L300 185V212H0Z", "#b86050") +
    p("M0 214L118 162L197 206L269 137L300 157V216H0Z", T) +
    box(0, 211, 300, 90, I) +
    faint(0.34, at(0, 235, waves(0) + waves(24))),
);
board(
  "snake",
  225,
  "#c6cd82",
  faint(0.4, grass(83, 225)) + repeat(8, (i) => petals(19 + i * 37, i % 2 ? 212 : 12, P, 0.45)),
);
mark("snack", apple(0, 5, R, 1.15));
board(
  "surf",
  225,
  A,
  faint(
    0.35,
    repeat(9, (i) => waves(13 + i * 26)),
  ),
);
team.forEach((c, i) =>
  mark(
    "flag" + i,
    oval(0, 30, 42, Y, 12, I, 4) + line("M-12 30L-14 -40", I, 6) + p("M-14 -42L41 -24L-13 -6Z", c, I, 4),
  ),
);
board(
  "cosmos",
  354,
  D,
  night(52, 354) +
    faint(
      0.27,
      repeat(3, (i) => g(150, 185, -52, 1, oval(0, 0, 165 + i * 52, "none", 50 + i * 44, P))),
    ),
);
mark("hungry", p("M43 -17A44 44 0 1 0 38 24L3 3Z", Y, I, 4) + oval(-1, -18, 11, P) + oval(3, -18, 6));

// Two teams, a race, a school notebook and the little steamer
board(
  "rope",
  83,
  A,
  cloud(113, 28) + cloud(273, 32) + p("M0 65Q80 13 180 67L300 32V84H0Z", L) + p("M0 83L300 46V86Z", T),
);
[A, K].forEach((c, i) =>
  board(
    "pull" + i,
    370,
    c,
    grass(18, 370) +
      cat(145, 133, 2.1, i ? 8 : -8, i ? T : I) +
      line("M0 199Q136 209 300 192", I, 13) +
      repeat(2, (j) => oval(72 + 137 * j, 201, 23, i ? T : I, 18)) +
      pairAt(150, 207, line("M66 -5V6M77 -8V7", P, 3)),
  ),
);
function pairAt(x, y, art) {
  return at(x, y, pair(art));
}
board(
  "range",
  300,
  "#ecc088",
  faint(0.48, grass(85, 300)) +
    repeat(6, (i) => fir(7 + (i % 2) * 287, 96 + i * 24, 0.27 + (i % 3) * 0.07)) +
    bird(151, 22, I, 5, 0.54),
);
board(
  "pitch",
  225,
  T,
  faint(0.24, grass(66, 225, P)) +
    repeat(5, (i) => box(30 + i * 60, 0, 30, 225, "#06140415")) +
    pairAt(150, 112, line("M-150 -59L-107 -58V60L-150 59", P, 2)),
);
mark(
  "football",
  oval(0, 0, 43, P, 43, I, 4) +
    p("M0 -19L19 -5L12 17L-11 17L-18 -6Z") +
    repeat(5, (i) => g(0, 0, i * 72, 1, p("M-14 -39L0 -29L15 -39Z") + line("M0 -34V-14", I, 3))),
);
team.forEach((c, i) => {
  mark("seal" + i, g(0, 9, 0, 0.7, seal(0, 0, c, i % 2 ? -1 : 1)));
  mark(
    "car" + i,
    pair(box(-33, -32, 23, 64, I, I, 7)) +
      box(-43, -23, 86, 46, c, P, 10) +
      p("M5 -20L19 -16V15L4 20Z", P, I) +
      pairAt(31, 0, oval(1, 0, 5, Y, 17, I)) +
      box(-32, -13, 9, 27, I),
  );
  mark("jumper" + i, cat(0, 0, 0.86, 0, c));
  mark(
    "shirt" + i,
    p(
      "M-18 -38L-39 -29L-47 -3L-30 3L-25 -7L-29 40L28 38L25 -6L31 2L45 -3L38 -27L15 -40Q0 -18 -18 -38Z",
      c,
      P,
      4,
    ),
  );
});
board("track", 225, L, grass(60, 225) + g(84, 114, -4, 0.44, town(0)) + bird(171, 72, I, 1, 0.48));
board(
  "paper",
  300,
  P,
  repeat(24, (i) => line("M0 " + i * 13 + "h300", "#aa815729", 1)),
);
board("buttons", 300, I, faint(0.8, grass(39, 300, B)));
mark("cross", line("M-31 -37Q-4 -9 36 34M34 -36Q3 3 -32 34", R, 18));
mark("ring", line("M-7 -35C-54 -27 -36 53 13 33C54 13 30 -51 -7 -35", B, 16));
[R, Y].forEach((c, i) =>
  mark(
    "disc" + (i + 1),
    oval(0, 0, 46, c, 45, I, 3) +
      oval(0, -2, 32, "none", 32, P, 3) +
      (i ? oval(0, -2, 14, I) : g(0, 0, 0, 0.52, star(P))),
  ),
);
mark("steamer", boat(0, 9, 0.46) + at(-10, 30, line("M-35 0q7 8 15 0t15 0t15 0t15 0t16 0", P, 5)));
board(
  "fairway",
  386,
  L,
  grass(85, 386) +
    pairAt(
      150,
      0,
      repeat(6, (i) => plant(146, 70 + i * 62, i % 2 ? P : Y, 0.53)),
    ) +
    bird(250, 35, I, 3, 0.68),
);
board(
  "circus",
  300,
  R,
  repeat(12, (i) => at(i * 27, -1, p("M-15 0L0 29L15 0Z", P))) +
    repeat(12, (i) => at(i * 27, 301, p("M-15 0L0 -29L15 0Z", Y))),
);

// Playroom and the painted arcade
mark(
  "pot",
  p("M-38 -19L38 -18L29 37L-30 38Z", R, I, 5) + box(-45, -31, 90, 18, Y, I, 3) + petals(0, 9, P, 0.97),
);
mark("thorn", burst(0, 0, I, 3.8) + oval(0, 1, 9, R));
board("glade", 300, T, grass(113, 300, A));
board(
  "marbles",
  196,
  K,
  scatter(30, 196, (i) => (i % 2 ? burst(0, 0, P, 0.71) : oval(0, 0, 9, "none", 10, R))),
);
board("chest", 300, D, night(52, 300) + box(0, 144, 300, 19, Y, I) + key(241, 246, -23, 1));
const heart = p("M0 39C-90 -19 -23 -64 1 -21C25 -67 87 -16 0 39Z", R, I, 3);
const plane =
  p("M-43 -17L45 -38L16 39L-3 15L-20 27L-20 4Z", A, I, 3) +
  line("M-19 25L-9 10L45 -38L-20 4M-11 8L0 19", I, 3);
const cherry =
  line("M-19 21L0 -29L22 19", T, 5) +
  leaf(-1, -30, T, 87, 1.3) +
  pair(oval(20, 18, 18, R, 19, I) + oval(14, 11, 4, P));
[
  apple(0, 7, R, 1.25),
  bird(3, 0, B, -8, 1.1),
  car(0, 5, B, 0.69),
  cherry,
  cloud(0, 4, B, 1),
  petals(0, 0, R, 1.96),
  heart,
  key(0, 0, -38, 0.77),
  leaf(-26, 30, T, 40, 2.1),
  note(-10, 30, V, -7, 1.07),
  plane,
  star(),
].forEach((shape, i) => mark("toy" + i, shape));
[R, T, Y, B, V].forEach((c, i) =>
  mark(
    "wood" + (i + 1),
    p("M-40 -41L44 -43L46 36L40 46L-40 46L-45 -36Z", "#94572b", I, 4) +
      box(-44, -44, 87, 82, c, I, 6) +
      line("M-35 -31L18 -34M-10 30L36 26", P, 2) +
      petals(0, -3, P, 1.23),
  ),
);
board(
  "wire",
  420,
  A,
  sun(236, 53, Y, 1.18) + cloud(50, 74) + cloud(147, 170) + cloud(266, 225) + cloud(59, 325),
);
mark("perch", bird(0, 0, I, 7, 1));
mark("leather", ball(0, 0, R, 1.47) + oval(-18, -28, 6, P));
board("helix", 420, D, night(53, 420) + oval(234, 53, 31, P) + town(406));
mark("frog", g(0, 1, 0, 0.76, frog));
mark(
  "beetle",
  pairAt(
    0,
    0,
    repeat(3, (i) => line("M-24 " + (i * 14 - 13) + "l-9 " + (i * 16 - 15), I, 5)),
  ) +
    oval(-5, 0, 33, R, 28, I, 4) +
    line("M-36 0H19") +
    oval(28, 0, 15, I, 19) +
    pair(oval(-14, -14, 5)) +
    pair(oval(-12, 13, 6)) +
    oval(32, -6, 4, P),
);
mark(
  "lily",
  p("M-45 0C-45 -22 31 -21 44 -6L11 -1L44 4C31 23 -45 22 -45 0Z", T, I, 2) + petals(-27, -9, K, 0.65),
);
board(
  "canvas",
  420,
  P,
  faint(0.44, at(5, 379, wood)) +
    g(
      247,
      396,
      -34,
      0.68,
      box(-38, -6, 100, 12, T, I, 6) + box(-37, -6, 18, 13, Y, I) + p("M-37 -6Q-75 -14 -75 13L-37 7Z", I),
    ),
);
[I, R, T, Y, B].forEach((c, i) =>
  mark(
    "balloon" + i,
    p("M-8 45L0 28L10 46Z", c, I) +
      p("M-3 -42C49 -46 43 33 0 38C-46 34 -47 -38 -3 -42Z", c, I, 3) +
      line("M-24 -13Q-22 -24 -15 -27", P, 6) +
      (!i ? line("M-13 -13L13 13M13 -13L-13 13", P, 7) : ""),
  ),
);
board("nightfall", 420, D, night(81, 420) + oval(221, 64, 39, P) + town(409));
mark(
  "lantern",
  line("M-12 -30Q0 -63 12 -30M0 29V46", Y, 4) +
    oval(0, 0, 37, R, 36, I, 3) +
    repeat(5, (i) => at(0, i * 12 - 24, line("M-31 -5Q0 6 31 1", Y, 3))) +
    pairAt(0, 0, box(-17, -37, 34, 8, I)) +
    box(-17, 30, 34, 8, I) +
    petals(0, 0, P, 1.05),
);
board(
  "crown",
  420,
  "#c0cb7b",
  cloud(79, 58) +
    cloud(241, 175) +
    cloud(44, 315) +
    pairAt(
      150,
      0,
      repeat(6, (i) =>
        g(
          151,
          46 + i * 65,
          i * 25,
          0.86,
          oval(0, 0, 22, i % 2 ? T : L, 42) + line("M0 -23V31M-13 -9L0 8L9 -13", I),
        ),
      ),
    ),
);
mark("twig", leaf(-15, 3, T, -32, 1.3) + leaf(-13, 6, L, 35, 1));

// The doll's house and its thirty-six movable cutouts
board(
  "house",
  300,
  K,
  repeat(8, (i) => box(149 + i * 22, 0, 22, 191, i % 2 ? A : "#b8d7ce")) +
    repeat(28, (i) => petals(12 + (i % 5) * 30, 11 + Math.floor(i / 5) * 31, "#fbceb6", 0.33)) +
    box(0, 191, 300, 109, "#dfaa70") +
    at(0, 193, faint(0.36, wood)) +
    line("M0 191H300M149 0V191", I, 5) +
    box(24, 18, 81, 98, B, P) +
    oval(84, 39, 11, Y) +
    cloud(41, 49, P, 0.47) +
    g(25, 60, 0, 0.26, town(125)) +
    line("M19 115H110M64 18V115M24 64H105", P, 5) +
    box(171, 22, 51, 60, P, I) +
    bird(198, 53, I, 2, 0.56) +
    oval(146, 245, 99, T, 31, I) +
    oval(146, 244, 86, "none", 23, P) +
    repeat(7, (i) => petals(90 + 18 * i, 245, Y, 0.32)),
);
const glasses = pair(oval(22, 0, 19, A, 18, I, 6) + line("M-12 -6L-23 6", P, 4)) + line("M-4 0H4", I, 6);
const hat =
  p("M-41 22H42L23 10L20 -21Q15 -34 -21 -33L-29 10Z", R, I, 4) +
  line("M-25 3L24 0", I, 6) +
  petals(19, 0, Y, 0.68);
const crown = p("M-32 31L-43 -27L-17 -6L0 -39L18 -8L42 -25L33 30Z", Y, I, 4) + oval(0, 8, 7, R);

const book = pair(
  p("M0 -21Q-17 -34 -43 -27L-41 29Q-15 25 0 35Z", P, I, 3) +
    line("M-32 -11L-11 -7M-33 0L-10 5M-32 11L-13 15", B, 3),
);
const dog = oval(0, 0, 31, Y, 36, I, 3) + pair(oval(31, -13, 12, I, 26)) + eyes + oval(0, 10, 9, I, 6) + lips;
const rabbit =
  pair(oval(15, -19, 11, P, 28, I, 3) + oval(15, -22, 5, K, 19)) +
  oval(0, 14, 31, P, 28, I, 3) +
  at(0, 15, eyes + lips);
const chair =
  box(-32, -42, 64, 76, T, I, 12) +
  box(-28, 0, 56, 28, A, I, 8) +
  pair(box(24, -6, 16, 39, T, I, 6) + box(24, 33, 8, 11, I));
const watch = oval(0, 0, 39, Y, 39, I, 4) + oval(0, 0, 31, P, 31, I, 3) + line("M-13 12L0 0V-24", I, 6);
const present =
  box(-34, -20, 68, 60, R, I, 4) +
  box(-41, -22, 82, 16, Y, I) +
  box(-7, -22, 14, 62, Y, I) +
  pair(oval(13, -32, 13, "none", 9, I, 6));
const things = [
  cat(0, 0, 0.8),
  dog,
  rabbit,
  bird(0, 0, T, 4, 1),
  fish(0, 0, Y, 0.79),
  oval(33, 8, 12, L, 11, I) +
    p("M-42 17Q-24 -51 21 -10L33 15Z", T, I, 3) +
    petals(-5, 0, Y, 0.68) +
    oval(37, 6, 3),
  box(-43, -9, 86, 26, B, I, 5) +
    box(-43, -34, 8, 70, I) +
    box(36, 5, 7, 30, I) +
    oval(-19, -11, 15, P, 7, I),
  box(-5, -1, 10, 34, I) + oval(0, 35, 27, I, 6) + p("M-34 2L-18 -37H17L34 2Z", Y, I, 4),
  chair,
  pair(box(23, -7, 9, 47, I)) + oval(0, -12, 45, R, 16, I, 4),
  g(4, 40, -3, 0.72, plant(0, 0, Y)),
  g(5, 39, 7, 0.68, plant(0, 0, P)),
  g(
    0,
    0,
    33,
    1,
    box(-8, -12, 16, 57, T, I, 6) + box(-10, -19, 20, 16, Y, I) + p("M-11 -19Q-20 -41 2 -45L11 -19Z", I),
  ),
  book,
  sun(0, 0, Y, 1.31),
  cloud(0, -5, B, 1.2) + repeat(4, (i) => at(-22 + i * 15, 14, line("M0 0L-3 13", B, 5))),
  fir(0, 45, 0.8),
  apple(0, 5, R, 1.23),
  watch,
  note(-11, 30, I, 4, 1.06),
  oval(0, 27, 10, I) +
    p("M-41 24Q-23 16 -22 -12C-19 -41 18 -41 23 -11Q21 14 41 24Z", Y, I, 3) +
    oval(0, -35, 7, R),
  box(-43, -23, 86, 48, B, I, 16) +
    line("M-31 0H-9M-20 -11V11", P, 6) +
    oval(24, -6, 6, R) +
    oval(12, 7, 6, Y),
  p("M-25 -18L-21 39L20 39L26 -18Z", K, I, 4) + line("M0 1L12 -36L26 -36", I, 5),
  cherry,
  p("M-23 -4H24L0 43Z", Y, I, 3) + oval(0, -14, 26, K, 25, I) + oval(4, -36, 8, R),
  box(-37, -6, 74, 40, K, I, 6) +
    box(-38, 6, 76, 10, P, I) +
    line("M0 -7V-27", I, 7) +
    oval(0, -32, 6, Y, 10),
  present,
  heart,
  g(0, 0, 0, 0.94, star()),
  box(-24, -32, 26, 12, I) + box(-44, -22, 88, 52, T, I, 6) + oval(5, 3, 21, I, 21, P, 4) + oval(0, -5, 6, P),
  key(-3, 2, -33, 0.75),
  box(-26, -42, 52, 84, Y, I, 3) + box(-18, -31, 36, 33, A, I) + oval(14, 15, 5),
  marks.shirt1,
  hat,
  oval(0, -32, 17, "none", 11, I, 5) + box(-31, -31, 62, 70, B, I, 15) + box(-25, 4, 50, 27, A, I, 9),
  glasses,
];
things.forEach((v, i) => mark("room" + i, v));
[
  petals(0, 0, Y, 2),
  sun(0, 0, Y),
  heart,
  glasses,
  crown,
  note(-9, 27, I, 0, 1.07),
  repeat(4, (i) => g(0, 13, 0, 1 - i * 0.19, p("M-40 0A40 40 0 0 1 40 0", "none", [R, Y, T, B][i], 8))),
  star(),
].forEach((a, i) => mark("hat" + i, g(0, 18, 13, 0.83, hat) + g(15, 9, 5, 0.36, a)));
board("window", 300, D, night(53, 300));
board(
  "sky",
  300,
  A,
  sun(47, 45) +
    cloud(247, 63) +
    cloud(32, 178) +
    hillsAt(300) +
    plant(263, 312, R, 0.94) +
    plant(47, 307, P, 0.72),
);
board(
  "shower",
  300,
  B,
  sun(252, 43) +
    cloud(273, 238, A) +
    cloud(53, 94, A) +
    repeat(7, (i) => oval(63 + i * 30, 244 + (i % 2) * 17, 4, A, 10)),
);
board(
  "tools",
  300,
  Y,
  scatter(15, 300, (i) => cog(0, 0, i % 2 ? R : B, 0.55)),
);
mark("gear", cog(0, 0, R, 0.87) + oval(0, 0, 14, P, 14, I) + line("M-8 -8L7 9", I, 4));
mark(
  "shell",
  p("M-8 39Q-71 -26 -23 -27Q-9 -52 10 -32Q32 -42 35 -17Q57 0 10 39Z", K, I, 3) +
    line("M-5 30L-25 -25M0 29L9 -31M5 31L33 -17", P, 5),
);
board(
  "tide",
  375,
  "none",
  p("M0 0H300V23Q218 45 172 27T0 41Z", B) +
    waves(14) +
    fish(56, 15, A, 0.48) +
    faint(
      0.4,
      scatter(320, 375, (i) => oval(0, 0, i % 4 ? 0.9 : 1.6, i % 2 ? P : I)),
    ) +
    g(265, 344, -20, 0.58, marks.shell),
);
mark("robot", g(0, 10, -8, 0.64, robot));
board("quiz", 132, "#ffd677", faint(0.49, night(33, 132)) + g(39, 70, -8, 0.44, robot));

// Wooden chessmen
for (const [side, c, edge] of [
  ["w", P, I],
  ["b", I, P],
]) {
  const figure = (shape) => p(shape, c, edge, 4);
  const foot = figure("M-30 26L-38 39Q-29 44 37 41L32 27Z") + line("M-23 27H23", edge, 3);
  const body = figure("M-16 -5Q-10 14 -28 28L27 28Q10 10 16 -5Z");
  const pieces = {
    p: body + oval(0, -14, 19, c, 19, edge, 4),
    r:
      figure("M-23 30L-17 -9H-30L-32 -36H-17V-25H-8V-37H8V-24H17V-37H31V-9H21L24 30Z") +
      line("M-17 -9H20", edge, 4),
    n:
      figure("M-26 28L-5 -4L-27 5L-40 -9L-17 -30L-21 -44L6 -34Q32 -32 30 27Z") +
      oval(-13, -19, 4, edge) +
      line("M7 -27Q23 -9 19 14", edge, 4),
    b: body + figure("M-17 -4Q-32 -21 0 -43Q29 -17 16 -4Z") + line("M14 -29L-2 -15", edge, 5),
    q:
      body +
      figure("M-21 -3L-35 -31L-10 -19L0 -41L12 -18L34 -31L21 -3Z") +
      oval(0, -16, 4, side === "w" ? R : Y),
    k:
      body +
      figure("M-18 -3Q-41 -30 0 -21Q38 -30 19 -3Z") +
      line("M0 -21V-42M-12 -33H12", edge, 11) +
      line("M0 -20V-42M-12 -33H12", c, 6),
  };
  for (const [kind, art] of Object.entries(pieces)) mark(side + kind, art + foot);
}

// Water guardians, the castle, museum, relay and the last three islands
mark(
  "drop",
  p("M-1 -45C-27 -12 -36 -6 -35 10C-31 56 34 52 35 9C33 -10 14 -25 -1 -45Z", B, P, 5) +
    at(0, 7, oval(-10, -5, 4, P) + oval(10, -5, 4, P) + line("M-6 10Q-2 17 7 11", P, 4)),
);
mark("shine", star() + line("M-7 -16L-2 -25", P, 5));
board(
  "spring",
  300,
  "#b3c879",
  grass(73, 300) +
    p("M131 -10Q170 74 136 166T146 310L166 310Q139 271 168 166T151 -10Z", A) +
    pairAt(
      150,
      0,
      repeat(8, (i) => fir(146, 24 + i * 40, 0.32 + (i % 3) * 0.07)),
    ),
);
board("last", 300, D, night(50, 300) + waves(63, B) + waves(285, B) + waves(264, A));
board(
  "keep",
  300,
  L,
  grass(68, 300) +
    box(0, 124, 300, 52, B) +
    waves(132, A) +
    waves(166) +
    pairAt(
      150,
      0,
      repeat(6, (i) => fir(141, 48 + i * 44, 0.45)),
    ),
);
[B, R].forEach((c, i) =>
  mark(
    "keep" + i,
    box(-43, -9, 86, 42, c, I, 2) +
      pair(box(22, -18, 23, 55, P, I) + p("M17 -17L33 -43L48 -16Z", c, I) + box(31, -4, 6, 16, I)) +
      p("M-21 34V2Q3 -15 21 2V34Z", I),
  ),
);
board(
  "clue",
  375,
  Y,
  repeat(8, (i) => box(i * 42, 0, 21, 375, P)) +
    line("M190 179L247 272", I, 33) +
    line("M190 179L247 272", R, 25) +
    oval(137, 127, 99, A, 99, I, 9) +
    cat(136, 128, 1.52, -16) +
    line("M64 98L104 55", P, 9),
);
board(
  "relay",
  420,
  K,
  faint(0.44, grass(60, 420, P)) +
    cloud(32, 22) +
    cloud(262, 65) +
    at(0, 245, hills()) +
    bird(260, 392, I, 5, 0.88) +
    bird(38, 398, I, -8, 0.81),
);
mark(
  "runner",
  bird(0, 0, I, -10, 1.03) + g(24, -19, 32, 0.58, box(-11, -37, 22, 75, Y, I, 6) + box(-11, -16, 22, 29, R)),
);
board(
  "grove",
  214,
  "#afc772",
  grass(44, 214) + repeat(4, (i) => line("M0 " + 42.8 * (i + 1) + "h300", "#638550", 2)),
);
mark("plant0", marks.drop);
[R, A].forEach((c, i) =>
  mark(
    "plant" + (i + 1),
    box(-5, 0, 10, 40, I) + oval(0, 38, 27, T, 5) + oval(0, -8, 39, T, 35, I) + apple(0, -6, c, 0.71),
  ),
);
mark(
  "plant3",
  box(-43, -17, 86, 10, Y, I) +
    box(-43, 13, 86, 10, Y, I) +
    repeat(3, (i) => at(-29 + i * 29, 0, p("M-9 37V-24L1 -37L10 -22V37Z", "#ab7141", I, 3))),
);
mark("rain", cloud(0, 2, I, 1.25) + p("M-1 6L-14 27H-3L-9 44L18 17H7L13 5Z", Y));
mark("wall", p("M-47 -46L44 -48L47 46L-46 47Z", T, I, 2) + line("M-46 0H43M11 -46V0M-23 0V47", A, 6));
mark("gate", p("M-32 40V-11A32 32 0 0 1 32 -11V40Z", R, I, 5) + oval(0, -8, 11, I) + p("M0 -7L9 16H-8Z"));
mark(
  "watch",
  pair(p("M-11 -1L-24 -17L-46 3L-19 20L-20 8H0V-1Z", R, I)) + oval(0, -2, 16, I) + oval(1, -2, 8, P),
);
const squirrel =
  p("M-5 23C-67 26 -41 -45 -19 -39Q5 -27 -22 -12Z", R, I, 3) +
  oval(3, 14, 18, Y, 25, I) +
  p("M0 -5L-1 -35L32 -24L42 -5L11 1Z", R, I, 3) +
  oval(23, -17, 4);
mark("squirrel", squirrel);
mark(
  "anchor",
  oval(0, -27, 13, "none", 13, I, 6) +
    line("M0 -15V37M-34 7Q0 68 35 7M-22 -8H22", I, 8) +
    pair(p("M23 8L43 -5L43 17Z")),
);
mark("compass", oval(0, 0, 40, P, 40, I, 4) + p("M-19 29L-9 -6L22 -31L10 6Z", R, I) + oval(0, 0, 5, I));
mark("crate", box(-36, -36, 72, 72, "#c28b47", I, 6) + line("M-27 -27L27 27M27 -27L-27 27", P, 7));
mark(
  "lighthouse",
  p("M-23 40L-13 -21H14L23 40Z", P, I, 3) +
    p("M-17 0L16 -11L18 0L-18 12ZM-21 25L19 12L21 23L-22 38Z", R) +
    box(-13, -31, 26, 13, Y, I) +
    p("M-24 -32L0 -47L24 -32Z", R, I, 3) +
    line("M-39 40Q-31 49 -20 40T0 40T20 40T39 40", B, 4),
);
[Y, L, K].forEach((c, i) =>
  board(
    "shore" + i,
    300,
    c,
    faint(0.34, grass(63, 300)) +
      pairAt(
        150,
        0,
        repeat(2, (j) =>
          at(
            0,
            j * 300,
            oval(150, 0, 82, B, 82) +
              repeat(4, (r) => at(92, r * 31 - 47, line("M0 0q8 8 15 0t15 0t15 0t15 0", P, 2))),
          ),
        ),
      ),
  ),
);

export { marks, plates, svg };
