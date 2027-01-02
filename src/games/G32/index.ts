import { z } from "zod";
import type { Game } from "../../core/rules";
import { lab, map } from "../G03";
export const marbles: Game = {
  ...lab,
  id: "G32",
  title: ["Kuličkové věže", "Marble Towers"],
  levels: 30,
  goal: [
    "Roztřiď kuličky podle barev. Každá věž má být prázdná nebo plná jedné barvy.",
    "Fill each tower with matching marbles. Empty towers may remain.",
  ],
  hint: [
    "Klepni na věž a pak na druhou. Horní kuličku můžeš položit na stejnou barvu nebo do prázdné věže.",
    "Tap two towers to move just the top marble.",
  ],
  easy: ["Na třídění máš jednu prázdnou věž navíc.", "One extra empty tower."],
  hard: ["Kuličky jsou víc promíchané.", "More mixed marbles."],
  init: (s) => ({ tubes: map(s.level, s.mode, 3 + Math.floor((s.level - 1) / 10), true).tubes, past: [] }),
  valid: (d, s) => {
    const tubes = z.array(z.array(z.int().min(1).max(10)).max(3 + Math.floor((s.level - 1) / 10))).max(13);
    return z.strictObject({ tubes, past: z.array(tubes).max(100) }).safeParse(d).success;
  },
};
