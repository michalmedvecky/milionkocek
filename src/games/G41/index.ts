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
    "Vybarvi políčka podle čísel a odhal zvířátko nebo dopravní prostředek.",
    "Color by number to reveal an animal or vehicle.",
  ],
  hint: ["Vyber číslo a táhni po vyznačených políčkách.", "Pick a number and drag over highlighted cells."],
  easy: ["Velká políčka.", "Large cells."],
  hard: ["Přibliž si detaily lupou.", "Zoom into details."],
  init,
  valid,
  Board: PixelBoard,
};
