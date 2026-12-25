import { store, endings } from "./edice.mjs";
import { print, masthead } from "./print.mjs";
const [first, last] = process.argv.slice(2).map(Number);
if (!first) {
  if (store.length !== 58) throw Error("Missing cover");
  await masthead();
  await import("../scripts/art.mjs");
  await import("./press.mjs");
  for (const [i, drawing] of endings.entries()) {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="96" viewBox="0 0 360 96" stroke-linejoin="round" stroke-linecap="round">' +
      drawing +
      "</svg>";
    await print(svg, "public/assets/paticka" + i + ".webp", 720);
  }
}
for (const [i, [color, art]] of store.entries()) {
  if (first > i + 1 || last < i + 1) continue;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200" stroke-linejoin="round" stroke-linecap="round"><rect width="300" height="200" fill="' +
    color +
    '"/>' +
    art +
    "</svg>";
  await print(svg, "public/assets/G" + String(i + 1).padStart(2, "0") + ".webp", 600);
}
console.log(store.length);
