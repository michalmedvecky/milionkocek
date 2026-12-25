import { useEffect, useRef } from "react";
import { X } from "lucide-react";
export function Modal({
  title,
  close,
  children,
  en,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
  en: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      aria-labelledby="modal-heading"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="row">
        <h2 id="modal-heading">{title}</h2>
        <button className="round" aria-label={en ? "Close" : "Zavřít"} onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
