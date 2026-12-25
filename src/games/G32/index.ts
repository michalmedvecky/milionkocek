import { z } from "zod";
import type { Game } from "../../core/rules";
import { lab, map } from "../G03";
export const marbles: Game = {
  ...lab,
  id: "G32",
  title: ["Kuličkové věže", "Marble Towers"],
  levels: 30,
  goal: [
    "Naplň každou věž stejnými kuličkami. Prázdné věže mohou zůstat.",
    "Fill each tower with matching marbles. Empty towers may remain.",
  ],
  hint: [
    "Klepni na dvě věže. Přesune se jen jedna vrchní kulička.",
    "Tap two towers to move just the top marble.",
  ],
  init: (s) => ({ tubes: map(s.level, s.mode, 3 + Math.floor((s.level - 1) / 10), true).tubes, past: [] }),
  valid: (d, s) => {
    const tubes = z.array(z.array(z.int().min(1).max(10)).max(3 + Math.floor((s.level - 1) / 10))).max(13);
    return z.strictObject({ tubes, past: z.array(tubes).max(100) }).safeParse(d).success;
  },
};
