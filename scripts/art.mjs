import sharp from "sharp";
for (const size of [180, 192, 512, "mask"]) {
  const width = size === "mask" ? 512 : size,
    pad = Math.round(width * (size === "mask" ? 0.11 : 0.045));
  const input = await sharp("public/assets/cat.svg", { density: 600 })
    .resize(width - 2 * pad)
    .png()
    .toBuffer();
  await sharp({ create: { width, height: width, channels: 3, background: "#ffbd52" } })
    .composite([{ input }])
    .png()
    .toFile("public/icon-" + size + ".png");
}
