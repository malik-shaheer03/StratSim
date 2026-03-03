"use client";

import type { QuarterMarketState } from "@/lib/types";
import GlassCard from "@/components/ui/GlassCard";

/* ═══════════════════════════════════════════════════════════
   MarketConditionsPanel — Premium glass panel showing
   current macroeconomic state and any active market event.
   ═══════════════════════════════════════════════════════════ */

interface MarketConditionsPanelProps {
  marketState: QuarterMarketState;
}

/** Icons per event type */
const EVENT_ICONS: Record<string, string> = {
  "inflation-surge": "📈",
  "recession": "📉",
  "supply-chain-disruption": "🚢",
  "tech-boom": "🚀",
  "regulatory-change": "⚖️",
};

/** Color accent per event type */
const EVENT_COLORS: Record<string, { border: string; bg: string; text: string; glow: string }> = {
  "inflation-surge":          { border: "border-red-500/25",    bg: "bg-red-500/[0.06]",    text: "text-red-400",    glow: "from-red-500/20" },
  "recession":                { border: "border-amber-500/25",  bg: "bg-amber-500/[0.06]",  text: "text-amber-400",  glow: "from-amber-500/20" },
  "supply-chain-disruption":  { border: "border-orange-500/25", bg: "bg-orange-500/[0.06]", text: "text-orange-400", glow: "from-orange-500/20" },
  "tech-boom":                { border: "border-emerald-500/25", bg: "bg-emerald-500/[0.06]", text: "text-emerald-400", glow: "from-emerald-500/20" },
  "regulatory-change":        { border: "border-violet-500/25", bg: "bg-violet-500/[0.06]", text: "text-violet-400", glow: "from-violet-500/20" },
};

const SEVERITY_BADGES: Record<string, { bg: string; text: string }> = {
  mild:     { bg: "bg-yellow-500/10", text: "text-yellow-400" },
  moderate: { bg: "bg-orange-500/10", text: "text-orange-400" },
  severe:   { bg: "bg-red-500/10",    text: "text-red-400" },
};

export default function MarketConditionsPanel({ marketState }: MarketConditionsPanelProps) {
  const { conditions, activeEvent } = marketState;
  const hasEvent = !!activeEvent;
  const eventColor = activeEvent ? EVENT_COLORS[activeEvent.type] : null;

  return (
    <GlassCard className="relative overflow-hidden">
      {/* Top accent line */}
      <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${
        hasEvent ? (eventColor?.glow ?? "via-amber-500/30") : "via-cyan-500/20"
      } to-transparent`} />

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/15 to-blue-500/10 ring-1 ring-cyan-500/10">
            <svg className="h-4 w-4 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20" />
              <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white/85 tracking-tight">
              Market Conditions
            </h3>
            <p className="text-[11px] text-white/35">
              Q{marketState.quarter} macroeconomic environment
            </p>
          </div>
        </div>

        {/* Status badge */}
        <div className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
          hasEvent
            ? `${eventColor?.bg} ${eventColor?.border} border ${eventColor?.text}`
            : "bg-emerald-500/[0.06] border border-emerald-500/20 text-emerald-400"
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${hasEvent ? "bg-current animate-pulse" : "bg-emerald-400"}`} />
          {hasEvent ? "Event Active" : "Stable"}
        </div>
      </div>

      {/* Macro Indicators */}
      <div className="grid gap-3 sm:grid-cols-3 mb-5">
        {/* Inflation Rate */}
        <div className="rounded-xl border border-white/[0.04] bg-white/[0.02] px-4 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">
              Inflation Rate
            </p>
            <span className="text-[10px] text-white/25">CPI</span>
          </div>
          <p className={`mt-1.5 text-xl font-bold tracking-tight ${
            conditions.inflationRate > 5 ? "text-red-400" : conditions.inflationRate > 3.5 ? "text-amber-400" : "text-emerald-400"
          }`}>
            {conditions.inflationRate.toFixed(1)}%
          </p>
          <div className="mt-2 h-1 rounded-full bg-white/[0.04] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                conditions.inflationRate > 5 ? "bg-red-500/60" : conditions.inflationRate > 3.5 ? "bg-amber-500/60" : "bg-emerald-500/60"
              }`}
              style={{ width: `${Math.min(100, (conditions.inflationRate / 12) * 100)}%` }}
            />
          </div>
        </div>

        {/* Interest Rate */}
        <div className="rounded-xl border border-white/[0.04] bg-white/[0.02] px-4 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">
              Interest Rate
            </p>
            <span className="text-[10px] text-white/25">Central Bank</span>
          </div>
          <p className={`mt-1.5 text-xl font-bold tracking-tight ${
            conditions.interestRateMacro > 8 ? "text-red-400" : conditions.interestRateMacro > 5 ? "text-amber-400" : "text-cyan-400"
          }`}>
            {conditions.interestRateMacro.toFixed(1)}%
          </p>
          <div className="mt-2 h-1 rounded-full bg-white/[0.04] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                conditions.interestRateMacro > 8 ? "bg-red-500/60" : conditions.interestRateMacro > 5 ? "bg-amber-500/60" : "bg-cyan-500/60"
              }`}
              style={{ width: `${Math.min(100, (conditions.interestRateMacro / 15) * 100)}%` }}
            />
          </div>
        </div>

        {/* Consumer Demand Index */}
        <div className="rounded-xl border border-white/[0.04] bg-white/[0.02] px-4 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">
              Consumer Demand
            </p>
            <span className="text-[10px] text-white/25">Index</span>
          </div>
          <p className={`mt-1.5 text-xl font-bold tracking-tight ${
            conditions.consumerDemandIndex > 65 ? "text-emerald-400" : conditions.consumerDemandIndex > 40 ? "text-amber-400" : "text-red-400"
          }`}>
            {conditions.consumerDemandIndex}
          </p>
          <div className="mt-2 h-1 rounded-full bg-white/[0.04] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                conditions.consumerDemandIndex > 65 ? "bg-emerald-500/60" : conditions.consumerDemandIndex > 40 ? "bg-amber-500/60" : "bg-red-500/60"
              }`}
              style={{ width: `${conditions.consumerDemandIndex}%` }}
            />
          </div>
        </div>
      </div>

      {/* Active Flags */}
      <div className="flex items-center gap-3 mb-4">
        <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${
          conditions.supplyShock
            ? "border-orange-500/20 bg-orange-500/[0.06] text-orange-400"
            : "border-white/[0.06] bg-white/[0.02] text-white/25"
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${conditions.supplyShock ? "bg-orange-400 animate-pulse" : "bg-white/15"}`} />
          Supply Shock
        </div>
        <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${
          conditions.recession
            ? "border-red-500/20 bg-red-500/[0.06] text-red-400"
            : "border-white/[0.06] bg-white/[0.02] text-white/25"
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${conditions.recession ? "bg-red-400 animate-pulse" : "bg-white/15"}`} />
          Recession
        </div>
      </div>

      {/* Active Event Card */}
      {activeEvent && eventColor && (
        <div className={`rounded-xl border ${eventColor.border} ${eventColor.bg} p-4`}>
          <div className="flex items-start gap-3">
            <span className="text-2xl leading-none mt-0.5">
              {EVENT_ICONS[activeEvent.type] ?? "⚡"}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className={`text-sm font-bold tracking-tight ${eventColor.text}`}>
                  {activeEvent.label}
                </h4>
                <span className={`rounded-md px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] ${
                  SEVERITY_BADGES[activeEvent.severity]?.bg ?? ""
                } ${SEVERITY_BADGES[activeEvent.severity]?.text ?? ""}`}>
                  {activeEvent.severity}
                </span>
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-white/45">
                {activeEvent.description}
              </p>
              {/* Impact indicators */}
              <div className="mt-3 flex flex-wrap gap-2">
                {activeEvent.impacts.costMultiplier !== 1.0 && (
                  <span className="rounded-md bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-white/40">
                    Costs {activeEvent.impacts.costMultiplier > 1 ? "+" : ""}{Math.round((activeEvent.impacts.costMultiplier - 1) * 100)}%
                  </span>
                )}
                {activeEvent.impacts.wageMultiplier !== 1.0 && (
                  <span className="rounded-md bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-white/40">
                    Wages {activeEvent.impacts.wageMultiplier > 1 ? "+" : ""}{Math.round((activeEvent.impacts.wageMultiplier - 1) * 100)}%
                  </span>
                )}
                {activeEvent.impacts.demandMultiplier !== 1.0 && (
                  <span className="rounded-md bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-white/40">
                    Demand {activeEvent.impacts.demandMultiplier > 1 ? "+" : ""}{Math.round((activeEvent.impacts.demandMultiplier - 1) * 100)}%
                  </span>
                )}
                {activeEvent.impacts.capacityMultiplier !== 1.0 && (
                  <span className="rounded-md bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-white/40">
                    Capacity {Math.round((activeEvent.impacts.capacityMultiplier - 1) * 100)}%
                  </span>
                )}
                {activeEvent.impacts.riskModifier !== 0 && (
                  <span className="rounded-md bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-white/40">
                    Risk {activeEvent.impacts.riskModifier > 0 ? "+" : ""}{activeEvent.impacts.riskModifier}
                  </span>
                )}
                {activeEvent.impacts.innovationBonus > 0 && (
                  <span className="rounded-md bg-emerald-500/[0.08] px-2 py-0.5 text-[10px] font-medium text-emerald-400/70">
                    Innovation +{activeEvent.impacts.innovationBonus}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* No event — calm market message */}
      {!activeEvent && (
        <div className="rounded-xl border border-emerald-500/10 bg-emerald-500/[0.03] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="text-lg">🏛️</span>
            <p className="text-[12px] text-white/40">
              <span className="font-semibold text-emerald-400/80">Stable conditions</span> — no major economic events this quarter. Markets are operating normally.
            </p>
          </div>
        </div>
      )}
    </GlassCard>
  );
}
