import type { Game } from "../../core/rules";
import { init, valid, LineBoard } from "../../shared/line";
export const crosses: Game = {
  id: "G26",
  title: ["Piškvorky", "Sun and Moon"],
  cats: [4, 6],
  max: 2,
  goal: [
    "Spoj pět svých značek v řadě, na malé desce tři.",
    "Line up five symbols, or three on the small board.",
  ],
  hint: [
    "Vyber volné políčko a na velké desce tah potvrď.",
    "Select an empty square and confirm on large boards.",
  ],
  easy: ["Tři v řadě na 3 × 3.", "Three in a row on 3 × 3."],
  hard: ["Deska 15 × 15 a chytřejší soupeř.", "15 × 15 board and smarter bot."],
  init,
  valid,
  Board: LineBoard,
};
