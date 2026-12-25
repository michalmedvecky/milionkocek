import { writeFileSync } from "node:fs";
import { at } from "./edice.mjs";
import { marks, plates, svg } from "./play.mjs";
import { print } from "./print.mjs";
// 6 × 6 stamps per sheet. A transparent gutter separates neighbours.
const names = Object.keys(marks);
for (let i = 0; i < names.length; i += 36) {
  const data = names
    .slice(i, i + 36)
    .map((name, k) => at(50 + (k % 6) * 100, 50 + Math.floor(k / 6) * 100, marks[name]))
    .join("");
  await print(svg(600, 600, data), "public/tisk/list" + i / 36 + ".webp", 960);
}
writeFileSync("src/shared/stamps.json", JSON.stringify(names, null, 2) + "\n");
for (const [id, h, data] of plates) await print(svg(300, h, data), "public/tisk/" + id + ".webp", 510);
console.log(names.length + " stamps and " + plates.length + " scenes");
