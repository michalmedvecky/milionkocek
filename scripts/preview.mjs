import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
// Keep the covers in catalogue order. The first two spaces form the title vignette.
const coverInputs = [
  {
    input: await sharp("public/assets/kocky.webp")
      .resize(300, 200, { fit: "contain", background: "#a6cec5" })
      .flatten({ background: "#a6cec5" })
      .png()
      .toBuffer(),
    top: 14,
    left: 328,
  },
];
const mark = await sharp("public/assets/cat.svg", { density: 300 }).resize(185).png().toBuffer();
coverInputs.push({ input: mark, left: 72, top: 30 });
for (let i = 0; i < 58; ++i) {
  const id = "G" + String(i + 1).padStart(2, "0");
  coverInputs.push({
    input: await sharp("public/assets/" + id + ".webp")
      .resize(300, 200)
      .png()
      .toBuffer(),
    left: 14 + 314 * ((i + 2) % 6),
    top: 14 + 214 * Math.floor((i + 2) / 6),
  });
}
const background = "#faf3df";
await sharp({ create: { width: 1898, height: 2154, channels: 3, background } })
  .composite(coverInputs)
  .webp({ quality: 90 })
  .toFile("docs/obalky.webp");
const panels = ["G16", "G43", "G39"].map((file, i) => ({
  input: readFileSync("docs/screens/" + file + ".png"),
  left: 10 + 400 * i,
  top: 10,
}));
await sharp({ create: { width: 1210, height: 864, channels: 3, background: "#192a29" } })
  .composite(panels)
  .resize(1210)
  .webp({ quality: 93 })
  .toFile("docs/screens/edice.webp");

const rows = readFileSync("docs/iphone.md", "utf8")
  .split("\n")
  .filter((x) => /^\| G\d\d ·/.test(x));
if (rows.length !== 58) throw Error("Missing game description");
const html = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const pages = rows.map((row) => {
  const [, heading, description] = row.split("|").map((s) => html(s.trim()));
  const [id, title] = heading.split(" · ");
  return `<article id="${id}">
    <div><small>${id}</small><h2>${title}</h2>
    <img alt="Obálka hry ${title}" src="../dist/assets/${id}.webp" width="300" height="200" loading="lazy">
    <p>${description}</p></div>
    <a href="screens/${id}.png"><img alt="Otevřít snímek hry ${title}" width="390" height="844" loading="lazy" src="screens/${id}.png"></a>
  </article>`;
});
writeFileSync(
  "docs/herna.html",
  `<!doctype html>
<html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Milión koček · Obálky a hry</title>
<style>
*{box-sizing:border-box}
body{margin:0 auto;width:min(1240px,95vw);padding:3vw 0;color:#192b2a;background:#fcf4dd;font:17px/1.44 system-ui}
h1,h2{font-family:Georgia,serif;line-height:1.04;margin:0 0 .45em}
h1{font-size:clamp(2rem,7vw,5rem)}
h2{font-size:clamp(1.2rem,3vw,2rem)}
small{font-weight:bold;color:#b63422}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,470px),1fr));gap:26px}
article{border-top:2px solid;display:grid;grid-template-columns:1.1fr 1fr;gap:4%;padding:20px 0}
img{display:block;width:100%;height:auto;border-radius:4px}
a{color:inherit}a img{border:1px solid}
article p{font-size:clamp(.89rem,2vw,1.08rem)}
article:target{border-top-color:#b63422}
</style>
<header><h1>Milión koček</h1><p>58 obálek a 58 her na obrazovce 390 × 844. Klepnutím na hru otevřeš celý snímek.</p></header>
<main>${pages.join("\n")}</main></html>`,
);
