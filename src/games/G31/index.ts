import { z } from "zod";
import type { Game } from "../../core/rules";
import { gems, schema } from "../G02";
import { init } from "../G02/rules";
export const wishes: Game = {
  ...gems,
  id: "G31",
  levels: 18,
  title: ["Zahrada přání", "Garden of Wishes"],
  goal: [
    "Odstraň trní a dostaň všechny květináče až dolů, než ti dojdou tahy.",
    "Clear thorns and bring the pots to the bottom.",
  ],
  hint: [
    "Prohoď dva sousední kameny. Slož řadu tří stejných vedle trní nebo pod květináčem.",
    "Match beside thorns × or below a pot ▼.",
  ],
  init: (s) => {
    s.seed = 987 + s.level * 119;
    const thorns = Array.from({ length: 3 + Math.floor(s.level / 4) }, (_, i) => (i * 9 + s.level) % 49);
    const pots = [29 + (s.level % 5), ...(s.level > 9 ? [23] : [])];
    return { ...init(s), thorns, pots, need: thorns.length + pots.length };
  },
  valid: (d) =>
    schema
      .extend({
        thorns: z.array(z.int().min(0).max(48)).max(15),
        pots: z.array(z.int().min(0).max(41)).max(2),
      })
      .safeParse(d).success,
};
