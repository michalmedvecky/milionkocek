import { useEffect, useState } from "react";
export function useOffline() {
  const [info, set] = useState({ done: 0, total: 0, error: false, waiting: false });
  async function start(retry = false) {
    try {
      const sw = navigator.serviceWorker;
      const reg = await sw.register("/sw.js", { updateViaCache: "none" });
      const waiting = () => set((i) => ({ ...i, waiting: true }));
      if (reg.active && reg.waiting && reg.waiting !== sw.controller) waiting();
      const watch = () => {
        const worker = reg.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "redundant") set((i) => ({ ...i, error: true }));
          if (
            worker.state === "installed" &&
            reg.active &&
            reg.waiting === worker &&
            sw.controller !== worker
          )
            waiting();
        });
      };
      reg.onupdatefound = watch;
      watch();
      if (retry && reg.active && !reg.installing) await reg.update();
      sw.controller?.postMessage(retry ? "repair" : "verify");
    } catch {
      set((i) => ({ ...i, error: true }));
    }
  }
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    if (!navigator.serviceWorker) {
      set((i) => ({ ...i, error: true }));
      return;
    }
    navigator.serviceWorker.onmessage = (e) => {
      const { done, total, error } = e.data;
      set((i) => ({ ...i, done, total, error }));
    };
    navigator.serviceWorker.oncontrollerchange = () => {
      // A first install can briefly have a waiting worker before clients.claim().
      set((i) => ({ ...i, waiting: false }));
      navigator.serviceWorker.controller?.postMessage("verify");
    };
    void start();
  }, []);
  return {
    ...info,
    ready: !!info.total && info.done === info.total && !info.error && !!navigator.serviceWorker?.controller,
    retry: () => void start(true),
  };
}
