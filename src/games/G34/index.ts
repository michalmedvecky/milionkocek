import { garden } from "../G01";
import type { Game } from "../../core/rules";
export const wood: Game = {
  ...garden,
  id: "G34",
  title: ["Dřevěná mozaika", "Wood Mosaic"],
  goal: [
    "Vyplň řádky, sloupce nebo celé čtverce 3 × 3. Každé pole se počítá jen jednou.",
    "Complete rows, columns or 3 × 3 boxes. Each cell scores once.",
  ],
  easy: ["Jednou za hru můžeš vyměnit celou sadu.", "Swap the set once per game."],
};
