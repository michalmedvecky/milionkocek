import { createContext, useContext, useEffect, useRef, useState, type RefObject } from "react";
import { songTime } from "../core/audio";
import type { Options, Run } from "../core/rules";
// Notify just the header between persistence checkpoints.
export const ScoreChannel = createContext<RefObject<((points: number) => void) | null> | null>(null);
// Keep animation frames local. Persist periodic checkpoints and every pause.
export function useLive<T>({ run, change, paused, song }: Options, step: (s: Run, d: T) => void) {
  const channel = useContext(ScoreChannel);
  const [initial] = useState(() => structuredClone(run));
  const current = useRef(initial);
  const [view, render] = useState(current.current);
  const latest = useRef({ change, step });
  latest.current = { change, step };
  useEffect(() => {
    if (paused) return;
    const nowMs = ["G15", "G17"].includes(run.id) && song ? songTime : () => performance.now();
    let frame = 0,
      prev = nowMs(),
      bank = 0,
      count = 0;
    let reported = current.current.score;
    const frameStep = () => {
      const now = nowMs();
      bank += Math.max(0, Math.min(0.1, (now - prev) / 1000));
      prev = now;
      const s = current.current;
      while (bank >= 1 / 60 && !s.end) {
        latest.current.step(s, s.data as T);
        count++;
        bank -= 1 / 60;
      }
      if (s.score !== reported) {
        channel?.current?.(s.score);
        reported = s.score;
      }
      render({ ...s });
      if (s.end || count >= 120) {
        latest.current.change(structuredClone(s), -99);
        count = 0;
      }
      if (!s.end) frame = requestAnimationFrame(frameStep);
    };
    frame = requestAnimationFrame(frameStep);
    return () => {
      cancelAnimationFrame(frame);
      if (!current.current.end) latest.current.change(structuredClone(current.current), -98);
    };
  }, [paused, song, run.id, channel]);
  function act(f: (d: T, s: Run) => void) {
    const s = current.current;
    if (paused || s.end) return;
    f(s.data as T, s);
  }
  return { act, d: view.data as T, s: view };
}
