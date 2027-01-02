import { Arena, init, valid } from "../../shared/island";
import type { Game } from "../../core/rules";
export const lastLight: Game = {
  id: "G53",
  levels: 3,
  cats: [3],
  action: true,
  title: ["Ostrov posledního světla", "Last Light"],
  goal: [
    "Na ostrově vás je osm. Zůstaň uvnitř zmenšujícího se kruhu a přežij ostatní.",
    "Outlast seven rivals for 100 points each, plus one per remaining cell.",
  ],
  hint: [
    "Táhni prstem po mapě nebo po páčce. Až uvidíš soupeře, podrž tlačítko „Drž puls“. Za dva články můžeš postavit zeď.",
    "Drag to move. Pulse a visible rival or spend two cells on a wall.",
  ],
  easy: ["Soupeři střílejí méně často.", "Slower bot shots."],
  hard: ["Soupeři střílejí častěji.", "More frequent shots."],
  init,
  valid,
  Board: Arena,
};
