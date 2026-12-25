import type { Game } from "../../core/rules";
import { init, valid, Escape } from "../../shared/escape";
export const traffic: Game = {
  id: "G11",
  levels: 30,
  cats: [2, 6],
  title: ["Volná cesta", "Open Road"],
  goal: [
    "Vyveď všechna auta z depa ve směru jejich šipky.",
    "Drive every vehicle out in the direction of its arrow.",
  ],
  hint: [
    "Klepni pro trasu, druhým klepnutím potvrď odjezd.",
    "Tap to see the route, then tap again to leave.",
  ],
  easy: ["Ukážeme první překážku.", "See the first obstacle."],
  hard: ["Větší depo.", "Larger depot."],
  init,
  valid,
  Board: Escape,
};
