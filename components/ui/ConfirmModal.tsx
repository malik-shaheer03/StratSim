/* ──────────────────────────────────────────────────────────
 *  ConfirmModal — Reusable glass-morphism confirmation dialog
 * ────────────────────────────────────────────────────────── */

"use client";

import { useEffect, useRef } from "react";
import GlassButton from "./GlassButton";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  /* Close on Escape key */
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      ref={overlayRef}
      onClick={(e) => {
        if (e.target === overlayRef.current) onCancel();
      }}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm transition-all duration-300"
    >
      <div className="relative mx-4 w-full max-w-md animate-toast-in rounded-2xl border border-white/[0.08] bg-[#0F1420]/95 p-6 shadow-2xl backdrop-blur-2xl">
        {/* Top accent */}
        <div
          className={`absolute inset-x-0 top-0 h-[2px] rounded-t-2xl ${
            variant === "danger"
              ? "bg-gradient-to-r from-red-500 to-orange-500"
              : "bg-gradient-to-r from-cyan-500 to-blue-500"
          }`}
        />

        {/* Icon */}
        <div className="flex justify-center mb-4">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl ${
              variant === "danger"
                ? "bg-red-500/10"
                : "bg-cyan-500/10"
            }`}
          >
            {variant === "danger" ? (
              <svg className="h-6 w-6 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                <path d="M12 9v4M12 17h.01" />
              </svg>
            ) : (
              <svg className="h-6 w-6 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
            )}
          </div>
        </div>

        <h3 className="text-center text-lg font-bold text-white/90">{title}</h3>
        <p className="mt-2 text-center text-sm text-white/45 leading-relaxed">{message}</p>

        <div className="mt-6 flex gap-3">
          <GlassButton
            variant="secondary"
            size="md"
            className="flex-1"
            onClick={onCancel}
          >
            {cancelLabel}
          </GlassButton>
          <GlassButton
            variant={variant === "danger" ? "danger" : "primary"}
            size="md"
            className="flex-1"
            onClick={onConfirm}
          >
            {confirmLabel}
          </GlassButton>
        </div>
      </div>
    </div>
  );
}
