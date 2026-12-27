import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { fade, popUp } from "./motion";

type DialogProps = { title: string; onClose: () => void; children: ReactNode };

export function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      aria-label={title}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-y-auto bg-transparent p-0 text-ink backdrop:bg-transparent"
    >
      <motion.div {...fade} aria-hidden className="fixed inset-0 bg-ink/40" />
      <div
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        className="relative grid min-h-full place-items-center p-2 max-sm:items-end"
      >
        <motion.div
          {...popUp}
          className="w-full max-w-104 rounded-3xl border border-line bg-panel p-5"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-2xl font-normal tracking-tight">{title}</h2>
            <button
              onClick={onClose}
              aria-label="Close"
              className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-snow"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className="size-5">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          {children}
        </motion.div>
      </div>
    </dialog>
  );
}
