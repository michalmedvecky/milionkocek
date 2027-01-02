import { garden } from "../G01";
import type { Game } from "../../core/rules";
export const wood: Game = {
  ...garden,
  id: "G34",
  title: ["Dřevěná mozaika", "Wood Mosaic"],
  goal: [
    "Skládej mozaiku. Plné řádky, sloupce i čtverce 3 × 3 zmizí a uvolní ti místo.",
    "Complete rows, columns or 3 × 3 boxes. Each cell scores once.",
  ],
  hint: [
    "Přetáhni dřevěný dílek na volná políčka. Nech si místo i na velké tvary.",
    "Drag a wooden piece onto free cells. Leave space for the larger shapes.",
  ],
  easy: ["Jednou za hru můžeš vyměnit všechny nabízené dílky.", "Swap the set once per game."],
};
