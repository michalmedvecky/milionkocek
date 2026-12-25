import type { Game } from "../../core/rules";
import { PixelBoard, init, valid } from "../../shared/pixels";
export const pixel: Game = {
  id: "G47",
  cats: [5, 7],
  title: ["Pixelový sešit", "Pixel Studio"],
  creative: true,
  variants: [
    ["16 × 16", "16 × 16"],
    ["32 × 32", "32 × 32"],
    ["64 × 64", "64 × 64"],
  ],
  goal: [
    "Nakresli vlastní obrázek a ulož ho do galerie.",
    "Draw your own picture and save it to the gallery.",
  ],
  hint: [
    "Táhni tužkou. Kbelík vyplní plochu, kapátko vybere barvu.",
    "Drag to draw. Bucket fills, dropper picks a color.",
  ],
  easy: ["Velké pixely.", "Large pixels."],
  hard: ["Jemná kresba.", "Fine detail."],
  init,
  valid,
  Board: PixelBoard,
};
