import sharp from "sharp";
import { readFileSync } from "node:fs";
let state = 899;
function noise() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 4294967296;
}
export async function print(svg, file, width = 660) {
  state = 148;
  const { data, info } = await sharp(Buffer.from(svg), { density: 320 })
    .resize(width)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const out = Buffer.from(data);
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x);
      const dx = Math.round(
        1.05 * Math.sin(y * 0.103 + x * 0.03) + 0.85 * Math.sin(y * 0.39 + x * 0.19) + noise() - 0.5,
      );
      const dy = Math.round(
        0.8 * Math.cos(x * 0.17 - y * 0.06) + 0.6 * Math.cos(x * 0.43 + y * 0.37) + noise() - 0.5,
      );
      const j =
        4 *
        (Math.min(info.height - 1, Math.max(0, y + dy)) * width + Math.min(width - 1, Math.max(0, x + dx)));
      const tooth =
        (noise() + noise() + noise() - 1.5) * 25 +
        4 * Math.sin(x * 0.07 + y * 0.04) +
        3 * Math.cos(x * 0.23 - y * 0.12);
      const fleck = noise() < 0.023 ? noise() * 0.53 : 0;
      for (let k = 0; k < 3; k++)
        out[i + k] = Math.min(
          255,
          Math.max(0, data[j + k] * (1 - fleck) + fleck * [255, 246, 219][k] + tooth),
        );
      out[i + 3] = data[j + 3];
    }
  await sharp(out, { raw: info }).webp({ quality: 77, effort: 5 }).toFile(file);
}
export async function masthead() {
  await print(readFileSync("art/sluchatko.svg", "utf8"), "public/assets/kocky.webp", 1080);
  const w = 170,
    data = Buffer.from(Array.from({ length: w * w }, () => 168 + Math.floor(noise() * 85)));
  await sharp(data, { raw: { width: w, height: w, channels: 1 } })
    .webp({ quality: 86 })
    .toFile("public/assets/papir.webp");
}
