import { init, valid, Escape } from "../../shared/escape";
import type { Game } from "../../core/rules";
export const ribbons: Game = {
  id: "G14",
  levels: 40,
  cats: [2, 5],
  title: ["Větrné stuhy", "Wind Ribbons"],
  goal: [
    "Uvolni všechny stuhy. Před šipkou musí být volno až k okraji.",
    "Release every ribbon. Its arrow needs a clear path to the edge.",
  ],
  hint: [
    "Klepni kamkoli na stuhu. Detaily přiblížíš lupou.",
    "Tap anywhere on a ribbon. Use the magnifier for detail.",
  ],
  easy: ["Menší mapa.", "Smaller map."],
  hard: ["Více polí až do 16 × 16.", "More cells up to 16 × 16."],
  init,
  valid,
  Board: Escape,
};
