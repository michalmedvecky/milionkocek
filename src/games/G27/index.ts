import type { Game } from "../../core/rules";
import { init, valid, LineBoard } from "../../shared/line";
export const four: Game = {
  id: "G27",
  title: ["Čtyři v řadě", "Four in Line"],
  cats: [4, 6],
  max: 2,
  goal: [
    "Spoj čtyři žetony vodorovně, svisle nebo šikmo.",
    "Connect four tokens across, down or diagonally.",
  ],
  hint: ["Vyber sloupec a klepni znovu pro vhození žetonu.", "Choose a column and tap again to drop."],
  easy: ["Soupeř hraje náhodně.", "The bot plays randomly."],
  hard: ["Soupeř plánuje další tah.", "The bot plans ahead."],
  init,
  valid,
  Board: LineBoard,
};
