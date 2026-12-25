import { createRoot } from "react-dom/client";
import { connect, empty } from "./storage";
import App from "./app/App";
import "./app/style.css";

const mount = document.getElementById("root");
if (!mount) throw Error("Missing root");
const root = createRoot(mount);
async function launch(owner: boolean) {
  const storage = owner ? await connect().catch(() => null) : null;
  root.render(<App initial={storage?.initial ?? empty()} write={storage?.write} busy={!owner} />);
}
if (navigator.locks) {
  void navigator.locks.request("milion-kocek", { ifAvailable: true }, async (lock) => {
    await launch(!!lock);
    if (lock)
      await new Promise<void>((resolve) =>
        window.addEventListener("pagehide", () => resolve(), { once: true }),
      );
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
} else void launch(true);
