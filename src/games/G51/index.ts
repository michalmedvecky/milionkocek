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
    "Dones ke svému prameni deset kapek nebo jich měj po dvou minutách víc než soupeř.",
    "Carry ten drops home or lead after 120 seconds. Easy pairs two players on one team.",
  ],
  hint: [
    "Páčkou dojeď ke kapce. Přerušovaná čára tě dovede domů. Střílíš automaticky, klepnutím na páčku se bráníš.",
    "Drag to water and back. Shots aim automatically. Tap the stick for shield or jump.",
  ],
  easy: ["Ve dvou hrajete společně proti pomalejším soupeřům.", "Co-op and slower bots."],
  hard: ["Soupeři se pohybují rychleji.", "Faster opponents."],
  init,
  valid,
  Board: Arena,
};
