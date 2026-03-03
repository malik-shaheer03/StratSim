import { type ReactNode } from "react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}

export default function GlassCard({ children, className = "", hover = false }: GlassCardProps) {
  return (
    <div
      className={`
        card-lift rounded-2xl border border-white/[0.06] bg-white/[0.03] p-6
        shadow-[var(--shadow-md)] backdrop-blur-xl
        ${hover ? "glass-hover cursor-pointer" : ""}
        ${className}
      `}
    >
      {children}
    </div>
  );
}
