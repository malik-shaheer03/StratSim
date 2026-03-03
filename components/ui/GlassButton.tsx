import { type ButtonHTMLAttributes, type ReactNode } from "react";

interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger";
  size?: "sm" | "md" | "lg";
}

const VARIANTS = {
  primary:
    "bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white border-cyan-500/15 shadow-lg shadow-cyan-600/15",
  secondary:
    "bg-white/[0.04] hover:bg-white/[0.07] text-white/60 hover:text-white/85 border-white/[0.07]",
  danger:
    "bg-red-600/80 hover:bg-red-500/90 text-white border-red-400/15 shadow-lg shadow-red-600/10",
};

const SIZES = {
  sm: "px-3.5 py-1.5 text-xs",
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3 text-base",
};

export default function GlassButton({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: GlassButtonProps) {
  return (
    <button
      className={`btn-press ${variant === "primary" ? "btn-glow" : ""} inline-flex items-center justify-center gap-2 rounded-xl border font-semibold backdrop-blur-md transition-all duration-300 ease-out focus:outline-none focus:ring-2 focus:ring-cyan-400/25 focus:ring-offset-1 focus:ring-offset-transparent disabled:opacity-30 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
