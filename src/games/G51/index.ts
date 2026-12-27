import { Arena, init, valid } from "../../shared/island";
import type { Game } from "../../core/rules";
export const springs: Game = {
  id: "G51",
  max: 2,
  levels: 3,
  cats: [3, 4],
  action: true,
  title: ["Strážci pramenů", "Spring Keepers"],
  goal: [
    "Dones deset kapek k prameni nebo veď po 120 sekundách. Pohoda spojuje oba hráče do týmu.",
    "Carry ten drops home or lead after 120 seconds. Easy pairs two players on one team.",
  ],
  hint: [
    "Táhni k vodě a zpět. Střely míří samy, klepnutí na páčku spustí štít nebo skok.",
    "Drag to water and back. Shots aim automatically. Tap the stick for shield or jump.",
  ],
  easy: ["Spolupráce a pomalejší boti.", "Co-op and slower bots."],
  hard: ["Rychlejší soupeři.", "Faster opponents."],
  init,
  valid,
  Board: Arena,
};
