import { useState } from "react";
import type { Text } from "../core/rules";
export function Touches({ players, t, fallback }: { players: number; t: Text; fallback: () => void }) {
  const [ids, set] = useState<number[]>([]);
  const [best, save] = useState(0);
  return (
    <>
      <div
        className="touchTest"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          set((old) => [...old, e.pointerId]);
          save(Math.max(best, ids.length + 1));
        }}
        onLostPointerCapture={(e) => {
          const id = e.pointerId;
          set((old) => old.filter((i) => i !== id));
        }}
      >
        {best >= players
          ? t("Dotyky fungují", "Touches confirmed")
          : t("Zkuste přiložit prsty současně", "Try touching together")}{" "}
        · {best}/{players}
      </div>
      {best < players && <button onClick={fallback}>{t("Raději pro jednoho", "Switch to solo")}</button>}
    </>
  );
}
