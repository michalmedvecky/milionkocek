import type { Game } from "../../core/rules";
import { Sport, init, valid } from "../../shared/sport";
export const sumo: Game = {
  id: "G24",
  title: ["Sumo na ledu", "Ice Sumo"],
  cats: [3, 4],
  action: true,
  max: 4,
  goal: [
    "Vytlač soupeře z ledové kry a zůstaň na ní. Kdo získá tři body, vyhrává.",
    "Push rivals off the ice. First to three wins.",
  ],
  hint: [
    "Táhni páčkou k soupeři. Když prst zvedneš, vyrazíš vpřed. Výpad zrušíš návratem páčky na střed.",
    "Drag in your zone. Release to dash, recenter to cancel. Recharge takes two seconds.",
  ],
  easy: ["Na větší kře máš víc místa.", "Larger floe."],
  hard: ["Na menší kře je snazší sklouznout do vody.", "Smaller floe."],
  init,
  valid,
  Board: Sport,
};
