// Draw in a twelve-unit square, sampling each cell at its centre.
export function template(i: number, n: number, l: number) {
  const x = (((i % n) + 0.5) * 12) / n,
    y = ((Math.floor(i / n) + 0.5) * 12) / n,
    u = Math.abs(x - 6);
  const disc = (a: number, b: number, r: number, h = r) => ((x - a) / r) ** 2 + ((y - b) / h) ** 2 <= 1;
  const pair = (a: number, b: number, r: number, h = r) => ((u - a) / r) ** 2 + ((y - b) / h) ** 2 <= 1;
  const bar = (a: number, b: number, w: number, h: number) => x >= a && x < a + w && y >= b && y < b + h;
  const body = [2, 3, 5, 6, 7, 8][l % 6];
  if (l <= 8) {
    // Fox, mouse, rabbit, panda, tiger, owl, bear and koala.
    if (pair(1.55, 5.55, 0.65)) return 0;
    if (l === 6 && pair(1.55, 5.55, 1.42)) return 4;
    if (l === 4 && pair(1.7, 5.6, 1.4, 1.7)) return 0;
    if (l === 6 && y > 6 && y < 8 && u < 8 - y) return 2;
    if (pair(0, 7, 0.82, 0.59)) return 0;
    if (l === 3 && pair(2.2, 2.4, 1.1, 2.4)) return 7;
    if ([1, 5, 6].includes(l) && y < 4 && u > 1.3 && u < 4.2 && u > 4 - y) return l === 5 ? 0 : body;
    if (l === 8 && pair(3.9, 4, 1.95)) return 8;
    if ([2, 4, 7].includes(l) && pair(3, 3, 1.8)) return l === 4 ? 0 : l === 2 ? 7 : 2;
    if (disc(6, 6.1, 4.2, 3.8)) {
      if (l === 5 && ((y < 4 && u < 1) || (u > 2.9 && (y < 5 || (y > 6 && y < 7))))) return 0;
      if ((l === 1 && y > 7.5 - u * 0.54) || pair(0, 7.65, 2.1, 1.55)) return 4;
      return [2, 8, 4, 4, 2, 6, 3, 5][l - 1];
    }
    if (y >= 9 && u < 3) return body;
    return 1;
  }
  if (l === 9) {
    if (disc(3.5, 5.5, 0.7)) return 0;
    if (x > 8 && u > Math.abs(y - 6) + 2) return 3;
    return disc(5, 6, 4, 2.85) ? (x < 5 ? 2 : x < 6 ? 4 : 3) : 6;
  }
  if (l === 10) {
    if (u < 0.65 && y > 2 && y < 10) return 0;
    if (pair(3, 4, 2.6, 2.4)) return pair(3, 4, 1) ? 2 : 8;
    return pair(2.5, 8, 2.1, 1.9) ? 7 : 1;
  }
  if (l === 11) {
    if (disc(9.5, 5.5, 0.6)) return 0;
    if (disc(9, 6, 2) || pair(2.5, 9, 1, 1.5)) return 5;
    if (disc(5, 6, 4, 3.4)) return (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? 5 : 6;
    return 1;
  }
  if (l === 12) {
    if (disc(8.5, 4.5, 0.6)) return 0;
    if (disc(8, 4, 2) || disc(5, 7, 4, 2.4)) return 2;
    if (bar(9, 5, 3, 1)) return 3;
    return y > 8 ? 6 : 1;
  }
  // Sailboat, ferry and submarine.
  if (l <= 15) {
    if (y >= 9) return 6;
    if (l === 15) {
      if (pair(1.8, 6, 1)) return 4;
      return disc(6, 6, 5, 2.5) || bar(5, 2, 1, 3) || bar(6, 2, 2, 1) ? 2 : 5;
    }
    if (y >= 7 && u < 5 - (y - 7) * 0.8) return 3;
    if (l === 13) return bar(5, 1, 1, 6) ? 0 : y < 7 && y > 1 && x > 6 && x < 6 + (y - 1) * 0.84 ? 4 : 5;
    if (bar(4, 2, 2, 3)) return 0;
    return bar(2, 4, 8, 3) ? (y < 6 && Math.floor(x) % 2 ? 6 : 4) : 1;
  }
  // Balloon, plane, rocket and helicopter.
  if (l === 16) return disc(6, 4, 4) ? (u < 2 ? 3 : 2) : bar(4, 9, 4, 2) ? 0 : 6;
  if (l === 17) return disc(6, 6, 5.7, 1.1) || (u < 1.6 && Math.abs(y - 6) < 5) ? 4 : bar(1, 3, 1, 6) ? 3 : 6;
  if (l === 18) {
    if (disc(6, 5, 1.2)) return 6;
    if (disc(6, 6, 2.2, 5)) return y < 3 ? 3 : y > 9 ? 2 : 4;
    return pair(2.3, 8.5, 1, 2) ? 3 : 0;
  }
  if (l === 19) {
    if (bar(2, 2, 8, 1) || bar(6, 3, 1, 2) || bar(5, 9, 5, 1)) return 0;
    if (disc(7.5, 6, 3.5, 2.5)) return x > 8 && y < 7 ? 4 : 2;
    return bar(1, 5, 6, 2) || bar(1, 3, 1, 2) ? 3 : 6;
  }
  // Car, bus, locomotive, truck and bicycle.
  const tire = pair(3, 8.5, l === 24 ? 2.45 : 1.28);
  if (tire && (l !== 24 || !pair(3, 8.5, 1.5))) return 0;
  if (l === 24) return bar(2, 5, 8, 1) || bar(8, 3, 1, 6) || bar(3, 4, 1, 5) || bar(2, 3, 3, 1) ? 3 : 1;
  if (l === 22) {
    if (bar(2, 2, 2, 4)) return 0;
    if (bar(6, 2, 4, 5)) return bar(7, 3, 2, 2) ? 4 : 3;
  }
  if (l === 23 && bar(1, 2, 6, 5)) return 8;
  if (l === 21 && bar(1, 3, 10, 4)) return y < 6 && Math.floor(x) % 3 ? 4 : 2;
  if (bar(l === 23 ? 7 : 3, 4, l === 23 ? 3 : 6, 3)) return y < 6 ? 6 : body;
  return bar(1, 6, 10, 2) ? body : y >= 10 ? 5 : 1;
}
