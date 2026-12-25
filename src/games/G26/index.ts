import type { Game } from "../../core/rules";
import { init, valid, LineBoard } from "../../shared/line";
export const crosses: Game = {
  id: "G26",
  title: ["Piškvorky", "Five in a Row"],
  cats: [4, 6],
  max: 2,
  goal: [
    "Spoj pět svých značek v řadě, na malé desce tři.",
    "Line up five symbols, or three on the small board.",
  ],
  hint: [
    "Na velké desce klepni dvakrát na stejné pole. Poslední tah svítí žlutě.",
    "Tap the same cell twice on large boards. Yellow marks the last move.",
  ],
  easy: ["Tři v řadě na 3 × 3.", "Three in a row on 3 × 3."],
  hard: ["15 × 15. Soupeř plánuje čtyři tahy dopředu.", "15 × 15. The bot looks four moves ahead."],
  init,
  valid,
  Board: LineBoard,
};
