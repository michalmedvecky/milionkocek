import { Hand, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { Game, Text } from "../core/rules";
export function Demo({ game, t }: { game: Game; t: Text }) {
  const [cycle, replay] = useState(0);
  const gestures: Record<string, string[]> = {
    up: ["G01", "G16", "G34"],
    pair: ["G03", "G09", "G11", "G26", "G27", "G28", "G32", "G33", "G49", "G52", "G56", "G58"],
    tap: ["G08", "G10", "G13", "G14", "G15", "G17", "G21", "G30", "G37", "G39", "G42", "G45", "G50"],
    hold: ["G25", "G40", "G54"],
    joystick: ["G18", "G19", "G20", "G23", "G24", "G35", "G51", "G53", "G55"],
  };
  const gesture = Object.entries(gestures).find(([, ids]) => ids.includes(game.id))?.[0] ?? "slide";
  return (
    <button className="hint" onClick={() => replay((c) => c + 1)}>
      <span key={cycle} className={`demo ${gesture}`}>
        <Hand size={23} />
      </span>
      <span>{t(...game.hint)}</span>
      <RotateCcw size={16} />
    </button>
  );
}
