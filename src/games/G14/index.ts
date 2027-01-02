import { init, valid, Escape } from "../../shared/escape";
import type { Game } from "../../core/rules";
export const ribbons: Game = {
  id: "G14",
  levels: 40,
  cats: [2, 5],
  title: ["Větrné stuhy", "Wind Ribbons"],
  goal: [
    "Uvolni všechny stuhy. Každá vyletí ve směru své šipky.",
    "Release every ribbon. Its arrow needs a clear path to the edge.",
  ],
  hint: [
    "Klepni na stuhu, před kterou je volno až k okraji. Na velké mapě klepni ještě jednou pro potvrzení.",
    "Tap anywhere on a ribbon. Use the magnifier for detail.",
  ],
  easy: ["Na menší mapě se snáz zorientuješ.", "Smaller map."],
  hard: ["Mapa může mít až 16 × 16 polí.", "More cells up to 16 × 16."],
  init,
  valid,
  Board: Escape,
};
