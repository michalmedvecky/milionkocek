import type { Game } from "../../core/rules";
import { init, valid, LineBoard } from "../../shared/line";
export const four: Game = {
  id: "G27",
  title: ["Čtyři v řadě", "Four in Line"],
  cats: [4, 6],
  max: 2,
  goal: [
    "Spoj čtyři své žetony vodorovně, svisle nebo šikmo.",
    "Connect four tokens across, down or diagonally.",
  ],
  hint: [
    "Klepni na sloupec. Uvidíš, kam žeton spadne. Dalším klepnutím na stejný sloupec ho pustíš.",
    "Choose a column and tap again to drop.",
  ],
  easy: ["Soupeř vybírá sloupce náhodně.", "The bot plays randomly."],
  hard: ["Soupeř promýšlí šest tahů dopředu.", "The bot looks six moves ahead."],
  init,
  valid,
  Board: LineBoard,
};
