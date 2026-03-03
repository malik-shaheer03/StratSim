"use client";

import { useState, useEffect, useCallback, createContext, useContext, type ReactNode } from "react";

/* ═══════════════════════════════════════════════════════════
   TOAST SYSTEM — Glass-morphism center-screen notifications
   ═══════════════════════════════════════════════════════════ */

export type ToastType = "success" | "error" | "info" | "warning";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration: number;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within <ToastProvider>");
  return ctx;
}

/* ── Icon per toast type ─────────────────────────────────── */

function ToastIcon({ type }: { type: ToastType }) {
  const cls = "h-5 w-5 shrink-0";
  switch (type) {
    case "success":
      return (
        <svg className={`${cls} text-emerald-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "error":
      return (
        <svg className={`${cls} text-red-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
        </svg>
      );
    case "warning":
      return (
        <svg className={`${cls} text-amber-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
      );
    case "info":
      return (
        <svg className={`${cls} text-cyan-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
        </svg>
      );
  }
}

/* ── Single toast item ───────────────────────────────────── */

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: Toast;
  onDismiss: (id: string) => void;
}) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => setExiting(true), toast.duration - 300);
    const removeTimer = setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
    };
  }, [toast.id, toast.duration, onDismiss]);

  const borderMap: Record<ToastType, string> = {
    success: "border-emerald-500/25",
    error: "border-red-500/25",
    warning: "border-amber-500/25",
    info: "border-cyan-500/25",
  };

  const glowMap: Record<ToastType, string> = {
    success: "shadow-[0_0_30px_rgba(16,185,129,0.12)]",
    error: "shadow-[0_0_30px_rgba(239,68,68,0.12)]",
    warning: "shadow-[0_0_30px_rgba(245,158,11,0.12)]",
    info: "shadow-[0_0_30px_rgba(6,182,212,0.12)]",
  };

  const accentMap: Record<ToastType, string> = {
    success: "from-emerald-500/30 to-emerald-400/30",
    error: "from-red-500/30 to-red-400/30",
    warning: "from-amber-500/30 to-amber-400/30",
    info: "from-cyan-500/30 to-cyan-400/30",
  };

  return (
    <div
      className={`relative flex items-center gap-3 rounded-xl border ${borderMap[toast.type]} bg-[#0B0F19]/95 px-5 py-3.5 ${glowMap[toast.type]} backdrop-blur-2xl transition-all duration-300 ${
        exiting
          ? "scale-95 opacity-0 translate-y-2"
          : "scale-100 opacity-100 translate-y-0 animate-toast-in"
      }`}
    >
      {/* Top accent bar */}
      <div className={`absolute inset-x-0 top-0 h-[2px] rounded-t-xl bg-gradient-to-r ${accentMap[toast.type]}`} />
      <ToastIcon type={toast.type} />
      <p className="text-sm font-medium text-white/85">{toast.message}</p>
      <button
        onClick={() => onDismiss(toast.id)}
        className="ml-2 shrink-0 rounded-md p-1 text-white/30 transition-colors hover:bg-white/[0.06] hover:text-white/60"
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

/* ── Provider ────────────────────────────────────────────── */

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "success", duration = 3500) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type, duration }]);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Toast container — fixed center-top of screen */}
      {toasts.length > 0 && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-3 pointer-events-auto">
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}
