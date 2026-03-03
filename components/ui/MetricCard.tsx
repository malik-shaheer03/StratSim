"use client";

import { useMemo } from "react";
import type { MetricCardData } from "@/lib/types";
import { useCardTilt } from "@/hooks/useCardTilt";
import { useAnimatedCounter } from "@/hooks/useAnimatedCounter";

/* ═══════════════════════════════════════════════════════════
   METRIC CARD — Glass-styled KPI card with animated counter
   ═══════════════════════════════════════════════════════════ */

/* ── Inline SVG Icons by key ──────────────────────────────── */

function MetricIcon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const props = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "share-price":
      return (
        <svg {...props}>
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
        </svg>
      );
    case "net-profit":
      return (
        <svg {...props}>
          <path d="M3 3v18h18" />
          <path d="M7 14l4-4 4 4 5-5" />
        </svg>
      );
    case "revenue":
      return (
        <svg {...props}>
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 3h-8l-2 4h12l-2-4z" />
          <circle cx="12" cy="14" r="3" />
        </svg>
      );
    case "market-share":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2a10 10 0 0110 10h-10z" />
        </svg>
      );
    case "esg":
      return (
        <svg {...props}>
          <path d="M12 22c4-4 8-7.5 8-12A8 8 0 004 10c0 4.5 4 8 8 12z" />
          <path d="M12 10v6M9 13l3-3 3 3" />
        </svg>
      );
    case "risk":
      return (
        <svg {...props}>
          <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M7 7h10M7 12h10M7 17h6" />
        </svg>
      );
  }
}

/* ── Animated Value Display ───────────────────────────────── */

function AnimatedValue({
  value,
  prefix = "",
  suffix = "",
}: {
  value: string | number;
  prefix?: string;
  suffix?: string;
}) {
  // Try to extract a numeric portion for animation
  const numericTarget = useMemo(() => {
    if (typeof value === "number") return value;
    // Try to parse a leading $ or numeric string
    const cleaned = String(value).replace(/[$,%]/g, "").replace(/,/g, "");
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? null : parsed;
  }, [value]);

  const isCurrency = typeof value === "string" && value.includes("$");
  const isPercent = typeof value === "string" && value.includes("%");

  const animated = useAnimatedCounter(
    numericTarget ?? 0,
    800,
    numericTarget !== null
  );

  if (numericTarget === null) {
    // Non-numeric values — render as-is
    return (
      <span>
        {prefix}
        {value}
        {suffix}
      </span>
    );
  }

  // Format the animated value
  let displayed: string;
  if (isCurrency) {
    displayed = `$${Math.round(animated).toLocaleString()}`;
  } else if (isPercent) {
    displayed = `${animated.toFixed(1)}%`;
  } else if (Number.isInteger(numericTarget) && !suffix?.includes("/")) {
    displayed = Math.round(animated).toLocaleString();
  } else if (typeof value === "string" && value.startsWith("$")) {
    displayed = `$${animated.toFixed(2)}`;
  } else {
    displayed = Math.round(animated).toLocaleString();
  }

  return (
    <span>
      {prefix}
      {displayed}
      {suffix}
    </span>
  );
}

/* ── Component ────────────────────────────────────────────── */

interface MetricCardProps {
  data: MetricCardData;
}

export default function MetricCard({ data }: MetricCardProps) {
  const { label, value, change, prefix = "", suffix = "", trend, icon } = data;
  const { ref: tiltRef, onMouseMove, onMouseLeave } = useCardTilt<HTMLDivElement>();

  const trendColor =
    trend === "up"
      ? "text-emerald-400"
      : trend === "down"
        ? "text-red-400"
        : "text-white/30";

  const trendBg =
    trend === "up"
      ? "bg-emerald-400/[0.08]"
      : trend === "down"
        ? "bg-red-400/[0.08]"
        : "bg-white/[0.04]";

  const trendArrow =
    trend === "up" ? "↑" : trend === "down" ? "↓" : "→";

  return (
    <div
      ref={tiltRef}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className="metric-card group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.03] p-6 shadow-[var(--shadow-md)] backdrop-blur-xl transition-[transform,box-shadow,background-color,border-color] duration-300 hover:bg-white/[0.045] hover:border-white/[0.09] hover:shadow-[var(--shadow-lg)]"
    >
      {/* Hover glow — soft ambient bloom */}
      <div className="metric-card-glow pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

      {/* Left border gradient glow */}
      <div className="absolute left-0 top-0 bottom-0 w-[3px] rounded-l-2xl bg-gradient-to-b from-cyan-400 via-blue-500 to-cyan-600 opacity-40 transition-opacity duration-300 group-hover:opacity-90" />
      <div className="absolute left-0 top-0 bottom-0 w-6 rounded-l-2xl bg-gradient-to-r from-cyan-500/[0.04] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      {/* Header row: icon + label */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {icon && (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.04] ring-1 ring-white/[0.06] transition-all duration-300 group-hover:bg-cyan-500/[0.08] group-hover:ring-cyan-500/[0.12]">
              <MetricIcon name={icon} className="h-4 w-4 text-white/30 transition-colors duration-300 group-hover:text-cyan-400" />
            </div>
          )}
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40">
            {label}
          </span>
        </div>

        {/* Change badge */}
        {change !== undefined && (
          <span
            className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${trendColor} ${trendBg}`}
          >
            {trendArrow} {Math.abs(change).toFixed(1)}%
          </span>
        )}
      </div>

      {/* Large value — animated */}
      <p className="text-3xl font-bold tracking-tight text-white/92">
        <AnimatedValue value={value} prefix={prefix} suffix={suffix} />
      </p>

      {/* Bottom accent line */}
      <div className="mt-4 h-px w-full bg-gradient-to-r from-cyan-500/10 via-blue-500/8 to-transparent opacity-50 transition-opacity duration-300 group-hover:opacity-90" />
    </div>
  );
}
