import type { Game } from "../../core/rules";
import { Sport, init, valid } from "../../shared/sport";
export const sumo: Game = {
  id: "G24",
  title: ["Sumo na ledu", "Ice Sumo"],
  cats: [3, 4],
  action: true,
  max: 4,
  goal: [
    "Vytlač soupeře z kry. První se třemi body vyhrává.",
    "Push rivals off the ice. First to three wins.",
  ],
  hint: [
    "Táhni ve své zóně. Pusť pro výpad, vrať na střed pro zrušení. Obnova trvá dvě sekundy.",
    "Drag in your zone. Release to dash, recenter to cancel. Recharge takes two seconds.",
  ],
  easy: ["Větší kra.", "Larger floe."],
  hard: ["Menší kra.", "Smaller floe."],
  init,
  valid,
  Board: Sport,
};
