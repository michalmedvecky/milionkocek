import type { Game } from "../../core/rules";
import { PixelBoard, init, valid } from "../../shared/pixels";
export const colorBook: Game = {
  id: "G41",
  cats: [5, 7],
  title: ["Barvy podle čísel", "Color by Number"],
  creative: true,
  levels: 24,
  variants: [
    ["12 × 12", "12 × 12"],
    ["24 × 24", "24 × 24"],
    ["48 × 48", "48 × 48"],
  ],
  goal: [
    "Pod čísly se skrývá obrázek. Vybarvi všechna políčka a zjisti, co na něm je.",
    "Color by number to reveal an animal or vehicle.",
  ],
  hint: [
    "Zvol číslo v paletě a přejížděj prstem po zvýrazněných políčkách. Pak vyber další číslo.",
    "Pick a number and drag over highlighted cells.",
  ],
  easy: ["Na velká políčka se snáz trefíš.", "Large cells."],
  hard: ["Lupou si přibliž drobné detaily.", "Zoom into details."],
  init,
  valid,
  Board: PixelBoard,
};
