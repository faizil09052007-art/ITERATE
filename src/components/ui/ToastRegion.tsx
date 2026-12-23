"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, AlertCircle, Info, X } from "lucide-react";
import { useStore } from "@/context/StoreProvider";

export function ToastRegion() {
  const { toasts, dismissToast } = useStore();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed top-[78px] left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-2 max-w-md w-[calc(100vw-2rem)] pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex items-center gap-3 border border-[var(--iterate-border-strong)] bg-[var(--iterate-charcoal)] text-[var(--iterate-sand)] px-4 py-3 text-xs tracking-wide shadow-lg w-full"
          >
            {toast.tone === "success" ? (
              <Check className="w-4 h-4 text-[var(--iterate-sand)] shrink-0" />
            ) : toast.tone === "error" ? (
              <AlertCircle className="w-4 h-4 text-[var(--iterate-burgundy-soft)] shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-[var(--iterate-sand)]/80 shrink-0" />
            )}
            <span className="flex-1 leading-relaxed">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1.5 text-[var(--iterate-sand)]/70 hover:text-[var(--iterate-sand)] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
