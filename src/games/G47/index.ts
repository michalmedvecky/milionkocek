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
    "Nakresli obrázek po čtverečcích a ulož ho do galerie.",
    "Draw your own picture and save it to the gallery.",
  ],
  hint: [
    "Vyber barvu a kresli prstem. Kbelíkem vyplníš celou plochu, kapátkem nabereš barvu z obrázku.",
    "Drag to draw. Bucket fills, dropper picks a color.",
  ],
  easy: ["S velkými čtverečky se snadno kreslí.", "Large pixels."],
  hard: ["Na malé čtverečky se vejde víc detailů.", "Fine detail."],
  init,
  valid,
  Board: PixelBoard,
};
