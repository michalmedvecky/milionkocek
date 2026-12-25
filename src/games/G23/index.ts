import type { Game } from "../../core/rules";
import { Sport, init, valid } from "../../shared/sport";
export const soccer: Game = {
  id: "G23",
  title: ["Mini fotbal", "Mini Soccer"],
  cats: [3, 4],
  action: true,
  max: 4,
  goal: [
    "Vyhraj na tři góly nebo veď po 90 sekundách. Liché pozice hrají za modré.",
    "Score three goals or lead after 90 seconds. Odd positions play blue.",
  ],
  hint: [
    "Táhni ve své zóně. Rozjeď se do míče pro silnější kop.",
    "Drag in your zone. Build speed to kick harder.",
  ],
  easy: ["Sleduj barvu týmu.", "Follow your team color."],
  hard: ["Rychlejší míč.", "Faster ball."],
  init,
  valid,
  Board: Sport,
};
