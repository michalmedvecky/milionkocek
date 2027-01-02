import { RotateCcw, StepForward } from "lucide-react";
import { useEffect, useState } from "react";
import type { Game, Text } from "../core/rules";
import { scenes, smallBoard, answers } from "./scenes";

const steps = [0.18, 0.55, 0.94];

export function Demo({
  game,
  players,
  t,
  reduced,
  mode,
  level,
}: {
  game: Game;
  players: number;
  t: Text;
  reduced: boolean;
  mode: number;
  level: number;
}) {
  const small = game.id === "G26" && mode === 0;
  const quiz = game.id === "G50" && level !== 6;
  const scene = small ? smallBoard : quiz ? answers : scenes[game.id];
  const [replay, setReplay] = useState(0);
  const [manual, setManual] = useState<number | null>(null);
  const [time, setTime] = useState(0);
  const step = manual ?? (reduced ? 0 : null);
  const active = step ?? (time < 0.32 ? 0 : time < 0.72 ? 1 : 2);
  useEffect(() => {
    if (step !== null) return;
    let start: number | undefined;
    let frame = requestAnimationFrame(advance);
    function advance(now: number) {
      start ??= now;
      const progress = Math.min(1, (now - start) / 3200);
      setTime(progress);
      if (progress < 1) frame = requestAnimationFrame(advance);
    }
    return () => cancelAnimationFrame(frame);
  }, [step, replay]);

  const next = () => setManual((active + 1) % steps.length);
  const restart = () => {
    setManual(null);
    setTime(0);
    setReplay((n) => n + 1);
  };
  const again = t("Přehrát znovu", "Replay");
  const advance = active === 2 ? t("První krok", "First step") : t("Další krok", "Next step");
  return (
    <div className="lesson" data-lesson={game.id}>
      <div className="lesson-strip">
        <button
          className="illustration"
          aria-label={t("Ukázka ovládání", "Gesture demo")}
          onClick={reduced ? next : restart}
        >
          <svg aria-hidden="true" viewBox="0 0 288 94">
            {scene(step === null ? time : steps[step])}
          </svg>
        </button>
        <div className="lesson-tools">
          {!reduced && (
            <button onClick={restart} aria-label={again}>
              <RotateCcw size={19} />
            </button>
          )}
          <button onClick={next} aria-label={advance}>
            <StepForward size={18} />
            <span>{active + 1}/3</span>
          </button>
        </div>
      </div>
      <p>
        {game.id === "G30" && players > 1
          ? t(
              "Táhni prstem po své páčce. Tlačítkem Skok přeskoč tyč. Z pruhovaného dílu uteč.",
              "Drag your pad to move off stripes. Press Jump to clear the bar.",
            )
          : small
            ? t("Klepni na volné pole. Spoj tři značky v řadě.", "Tap an empty cell. Make a line of three.")
            : quiz
              ? t(
                  "Klepni na odpověď. Bod získáš za první správný pokus.",
                  "Tap an answer. Score by getting it right the first time.",
                )
              : t(...game.hint)}
      </p>
    </div>
  );
}
