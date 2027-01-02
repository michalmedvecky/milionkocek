import type { Game } from "../../core/rules";
import { Sport, init, valid } from "../../shared/sport";
export const soccer: Game = {
  id: "G23",
  title: ["Mini fotbal", "Mini Soccer"],
  cats: [3, 4],
  action: true,
  max: 4,
  goal: [
    "Dej tři góly nebo měj po 90 sekundách víc gólů než soupeř.",
    "Score three goals or lead after 90 seconds. Odd positions play blue.",
  ],
  hint: [
    "Táhni páčkou a rozběhni se proti míči. Čím větší rozběh, tím silnější kop. Modří útočí doprava, červení doleva.",
    "Drag in your zone. Build speed to kick harder.",
  ],
  easy: ["Barvu svého týmu poznáš podle páčky.", "Follow your team color."],
  hard: ["Míč se pohybuje rychleji.", "Faster ball."],
  init,
  valid,
  Board: Sport,
};
