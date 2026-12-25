import { Arena, init, valid } from "../../shared/island";
import type { Game } from "../../core/rules";
export const lastLight: Game = {
  id: "G53",
  levels: 3,
  cats: [3],
  action: true,
  title: ["Ostrov posledního světla", "Last Light"],
  goal: [
    "Zůstaň uvnitř kruhu a zachovej světlo proti sedmi botům.",
    "Stay inside the ring and keep your light against seven bots.",
  ],
  hint: [
    "Táhni pro pohyb, použij puls na viditelného soupeře nebo postav zeď za dva články.",
    "Drag to move. Pulse a visible rival or spend two cells on a wall.",
  ],
  easy: ["Boti střílejí pomaleji.", "Slower bot shots."],
  hard: ["Častější střely.", "More frequent shots."],
  init,
  valid,
  Board: Arena,
};
