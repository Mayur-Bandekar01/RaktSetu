"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CircleCheck, Info, TriangleExclamationPoint, X } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Tone = "success" | "error" | "info";
type ToastItem = { id: number; message: string; tone: Tone };
type ToastFn = (message: string, tone?: Tone) => void;

const ToastContext = createContext<ToastFn>(() => {});
export const useToast = () => useContext(ToastContext);

let seq = 0;
const ICONS = { success: CircleCheck, error: TriangleExclamationPoint, info: Info };
const TONE_CLASS = { success: "text-ok", error: "text-primary-text", info: "text-info" };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback<ToastFn>(
    (message, tone = "success") => {
      const id = ++seq;
      setToasts((t) => [...t.slice(-2), { id, message, tone }]);
      setTimeout(() => dismiss(id), tone === "error" ? 6000 : 3500);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[5.5rem] z-[70] flex flex-col items-center gap-2 px-4 lg:right-6 lg:bottom-6 lg:left-auto lg:items-end"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const Icon = ICONS[t.tone];
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 48, transition: { duration: 0.2 } }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="glass-strong pointer-events-auto flex w-full max-w-sm items-start gap-3 py-3 pr-2 pl-4"
              >
                <Icon aria-hidden className={`mt-0.5 size-5 shrink-0 ${TONE_CLASS[t.tone]}`} />
                <p className="flex-1 py-0.5 text-sm font-medium">{t.message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Dismiss notification"
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-primary-soft hover:text-fg"
                >
                  <X aria-hidden className="size-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
