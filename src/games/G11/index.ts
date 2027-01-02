import type { Game } from "../../core/rules";
import { init, valid, Escape } from "../../shared/escape";
export const traffic: Game = {
  id: "G11",
  levels: 30,
  cats: [2, 6],
  title: ["Volná cesta", "Open Road"],
  goal: [
    "Dostaň všechna auta z depa. Každé může jet jen ve směru své šipky.",
    "Drive every vehicle out in the direction of its arrow.",
  ],
  hint: [
    "Klepni na auto a prohlédni si trasu. Je volná? Klepni na stejné auto ještě jednou a odjede.",
    "Tap to see the route, then tap again to leave.",
  ],
  easy: ["Uvidíš, co autu blokuje cestu.", "See the first obstacle."],
  hard: ["Větší depo znamená víc aut.", "Larger depot."],
  init,
  valid,
  Board: Escape,
};
