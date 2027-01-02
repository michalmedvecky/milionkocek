import type { Game } from "../../core/rules";
import { init, valid, LineBoard } from "../../shared/line";
export const crosses: Game = {
  id: "G26",
  title: ["Piškvorky", "Five in a Row"],
  cats: [4, 6],
  max: 2,
  goal: [
    "Spoj pět svých značek vodorovně, svisle nebo šikmo. Hlídej i soupeřovu řadu.",
    "Line up five symbols, or three on the small board.",
  ],
  hint: [
    "Klepni na prázdné pole. Pokud se ti tah líbí, klepni na stejné pole podruhé. Žlutě vidíš poslední tah.",
    "Tap the same cell twice on large boards. Yellow marks the last move.",
  ],
  easy: ["Hrajete na desce 3 × 3.", "Three in a row on 3 × 3."],
  hard: ["Na desce 15 × 15 soupeř plánuje čtyři tahy dopředu.", "15 × 15. The bot looks four moves ahead."],
  init,
  valid,
  Board: LineBoard,
};
