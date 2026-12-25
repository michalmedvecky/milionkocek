let context: AudioContext | undefined;
let timer: number | undefined;
const sounds = new Set<OscillatorNode>();
let idle = false;
function suspendWhenSilent() {
  if (idle && !sounds.size && context?.state === "running") void context.suspend().catch(() => {});
}
export function unlock() {
  idle = false;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
  } catch {
    /* Sound is optional. */
  }
}
export function tone(n = 0, volume = 0.07) {
  if (context?.state !== "running") return;
  const t = context.currentTime,
    osc = context.createOscillator(),
    gain = context.createGain();
  osc.frequency.value = 330 * 2 ** (n / 12);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
  osc.connect(gain).connect(context.destination);
  sounds.add(osc);
  osc.onended = () => {
    sounds.delete(osc);
    osc.disconnect();
    gain.disconnect();
    suspendWhenSilent();
  };
  osc.start();
  osc.stop(t + 0.34);
}
export function music(on: boolean) {
  clearInterval(timer);
  if (!on) {
    // WebKit needs a running audio clock to deliver the final ended event.
    // Stop playback now, disconnect each node in onended, then suspend.
    idle = true;
    for (const osc of sounds) osc.stop();
    suspendWhenSilent();
    return;
  }
  unlock();
  let i = 0;
  const notes = [-12, -5, 0, 4, -3, 0, -8, -5, -10, -3, 2, 7, -5, 2, 0, -5];
  timer = window.setInterval(() => tone(notes[i++ % notes.length], 0.023), 480);
}
export function songTime() {
  return context?.state === "running" ? context.currentTime * 1000 : performance.now();
}
