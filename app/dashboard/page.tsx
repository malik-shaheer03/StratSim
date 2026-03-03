"use client";

import { useState } from "react";
import Link from "next/link";
import MetricCard from "@/components/ui/MetricCard";
import GlassCard from "@/components/ui/GlassCard";
import SectionHeader from "@/components/ui/SectionHeader";
import GlassButton from "@/components/ui/GlassButton";
import MarketConditionsPanel from "@/components/simulation/MarketConditionsPanel";
import { CURRENCY_FORMATTER } from "@/lib/constants";
import type { MetricCardData } from "@/lib/types";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { useGame } from "@/lib/gameContext";
import { useToast } from "@/components/ui/Toast";

/* ═══════════════════════════════════════════════════════════
   DASHBOARD PAGE — Quarter-by-quarter progression overview.
   All data sourced from game context.
   ═══════════════════════════════════════════════════════════ */

export default function DashboardPage() {
  const { game, getCumulativeTotals, resetGame, getCurrentMarketState, isLoading } = useGame();
  const { showToast } = useToast();
  const [tableOpen, setTableOpen] = useState(false);
  const containerRef = useScrollReveal();

  const handleNewGame = () => {
    resetGame();
    showToast("New game started! Your previous game has been archived.", "success");
  };

  /* ── Loading State ───────────────────────────────────────── */
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <svg className="h-10 w-10 animate-spin text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx="12" cy="12" r="10" opacity={0.15} />
          <path d="M12 2a10 10 0 019.95 9" />
        </svg>
        <p className="text-sm text-white/40">Loading your game data…</p>
      </div>
    );
  }

  /* ── Empty State ─────────────────────────────────────────── */
  if (game.history.length === 0) {
    return (
      <div ref={containerRef} className="flex flex-col items-center justify-center gap-6 py-24">
        <div className="scroll-reveal flex h-20 w-20 items-center justify-center rounded-2xl bg-white/[0.03] border border-white/[0.06]">
          <svg className="h-9 w-9 text-white/15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3v18h18" />
            <path d="M7 14l4-4 4 4 5-5" />
          </svg>
        </div>
        <div className="scroll-reveal text-center">
          <h2 className="text-2xl font-bold tracking-tight text-white/92">
            No Simulation Data
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-white/40">
            Run your first quarter to populate the dashboard with live financial
            metrics, market share analysis, and performance indicators.
          </p>
        </div>
        <div className="scroll-reveal">
          <Link href="/simulation">
            <GlassButton variant="primary" size="lg">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              Go to Simulation
            </GlassButton>
          </Link>
        </div>
      </div>
    );
  }

  /* ── Derived data ──────────────────────────────────────── */
  const cumulative = getCumulativeTotals();
  const lastQ = game.history[game.history.length - 1];
  const lastSummary = lastQ.result.summary;
  const lastPeriods = lastQ.result.periods;
  const lastPeriod = lastPeriods[lastPeriods.length - 1];

  // Trend vs previous quarter
  const prevQ = game.history.length >= 2 ? game.history[game.history.length - 2] : null;
  const prevSP = prevQ ? prevQ.result.summary.sharePrice : lastSummary.sharePrice;
  const spChange = prevSP > 0 ? ((lastSummary.sharePrice - prevSP) / prevSP) * 100 : 0;
  const prevProfit = prevQ ? prevQ.result.summary.totalProfit : 0;
  const profitChange = prevProfit !== 0 ? ((lastSummary.totalProfit - prevProfit) / Math.abs(prevProfit)) * 100 : 0;

  const metrics: MetricCardData[] = [
    {
      label: "Share Price",
      value: `$${lastSummary.sharePrice.toFixed(2)}`,
      icon: "share-price",
      trend: spChange >= 0 ? "up" : "down",
      change: +spChange.toFixed(1),
    },
    {
      label: "Q" + lastQ.quarter + " Profit",
      value: CURRENCY_FORMATTER.format(lastSummary.totalProfit),
      icon: "net-profit",
      trend: lastSummary.totalProfit > 0 ? "up" : "down",
      change: +profitChange.toFixed(1),
    },
    {
      label: "Cumulative Revenue",
      value: CURRENCY_FORMATTER.format(cumulative.totalRevenue),
      icon: "revenue",
      trend: "up",
    },
    {
      label: "Market Share",
      value: `${lastSummary.avgMarketShare}%`,
      icon: "market-share",
      trend: lastSummary.avgMarketShare > 3 ? "up" : "neutral",
      change: prevQ ? +(lastSummary.avgMarketShare - prevQ.result.summary.avgMarketShare).toFixed(1) : undefined,
    },
    {
      label: "ESG Score",
      value: lastSummary.esgScore,
      suffix: "/100",
      icon: "esg",
      trend: lastSummary.esgScore >= 65 ? "up" : lastSummary.esgScore >= 45 ? "neutral" : "down",
    },
    {
      label: "Risk Index",
      value: lastSummary.riskIndex,
      suffix: "/100",
      icon: "risk",
      trend: lastSummary.riskIndex <= 35 ? "up" : lastSummary.riskIndex <= 60 ? "neutral" : "down",
    },
  ];

  return (
    <div ref={containerRef} className="space-y-8">
      {/* ── Header ────────────────────────────────────── */}
      <div className="scroll-reveal flex items-start justify-between gap-4">
        <SectionHeader
          title="Performance Overview"
          subtitle={game.isComplete ? "Final results across all quarters." : `Live metrics through Q${lastQ.quarter}.`}
        />
        <div className="flex items-center gap-3">
          {game.isComplete && (
            <Link href="/results">
              <GlassButton variant="primary" size="sm">
                View Full Results
              </GlassButton>
            </Link>
          )}
          {game.isComplete && (
            <GlassButton variant="secondary" size="sm" onClick={handleNewGame}>
              New Game
            </GlassButton>
          )}
        </div>
      </div>

      {/* ── Game Complete Banner ───────────────────────── */}
      {game.isComplete && (
        <div className="scroll-reveal">
          <div className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-r from-emerald-500/[0.06] via-cyan-500/[0.04] to-blue-500/[0.06] p-5">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-emerald-500/40 via-cyan-500/30 to-blue-500/40" />
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/15">
                <svg className="h-6 w-6 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9H4.5a2.5 2.5 0 010-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 000-5H18" />
                  <path d="M4 22h16" />
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 19.24 7 20h10c0-.76-.85-1.25-2.03-1.79C14.47 17.98 14 17.55 14 17v-2.34" />
                  <path d="M18 2H6v7a6 6 0 0012 0V2z" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-emerald-400">Simulation Complete</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-white/45">
                  All {game.totalQuarters} quarters are finished. Your data is saved permanently.
                  Start a <button onClick={handleNewGame} className="text-cyan-400 underline underline-offset-2 hover:text-cyan-300 transition-colors">new game</button> or review
                  your <Link href="/results" className="text-cyan-400 underline underline-offset-2 hover:text-cyan-300 transition-colors">full results</Link>.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Quarter Progress ──────────────────────────── */}
      <div className="scroll-reveal">
        <GlassCard className="relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-cyan-500/40 via-blue-500/40 to-emerald-500/40" />
          <div className="flex items-center justify-between mb-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/35">
              Quarter Progression
            </p>
            <p className="text-[13px] font-semibold text-white/60">
              {game.isComplete ? "All quarters complete" : `Q${game.currentQuarter} of ${game.totalQuarters}`}
            </p>
          </div>
          <div className="flex items-center gap-2 mb-3">
            {Array.from({ length: game.totalQuarters }).map((_, i) => (
              <div
                key={i}
                className={`relative flex-1 h-3 rounded-full transition-all duration-500 ${
                  i < game.history.length
                    ? "bg-gradient-to-r from-cyan-500 to-blue-500 shadow-[0_0_8px_rgba(6,182,212,0.3)]"
                    : i === game.history.length && !game.isComplete
                      ? "bg-gradient-to-r from-amber-500/80 to-amber-400/60 animate-pulse"
                      : "bg-white/[0.06]"
                }`}
              />
            ))}
          </div>
          <div className="flex justify-between px-0.5">
            {Array.from({ length: game.totalQuarters }).map((_, i) => (
              <span
                key={i}
                className={`text-[9px] font-medium ${
                  i < game.history.length ? "text-cyan-400/70" : i === game.history.length && !game.isComplete ? "text-amber-400/80" : "text-white/20"
                }`}
              >
                Q{i + 1}
              </span>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* ── Primary Metrics Grid ──────────────────────── */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m, i) => (
          <div key={m.label} className={`scroll-reveal delay-${i + 1}`}>
            <MetricCard data={m} />
          </div>
        ))}
      </div>

      {/* ── Market Conditions ─────────────────────────── */}
      <div className="scroll-reveal">
        <MarketConditionsPanel marketState={getCurrentMarketState()} />
      </div>

      {/* ── Quarter-by-Quarter Table ─────────────────── */}
      <div className="scroll-reveal">
        <GlassCard>
          <div className="flex items-center justify-between">
            <SectionHeader
              title="Quarter History"
              subtitle="Performance comparison across all completed quarters."
              className="mb-0"
            />
            <GlassButton
              variant="secondary"
              size="sm"
              onClick={() => setTableOpen((o) => !o)}
            >
              {tableOpen ? "Collapse" : "Expand"}
            </GlassButton>
          </div>

          {tableOpen && (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-[0.1em] text-white/30">
                    <th className="px-3 py-3 font-semibold">Quarter</th>
                    <th className="px-3 py-3 font-semibold">Revenue</th>
                    <th className="px-3 py-3 font-semibold">Profit</th>
                    <th className="px-3 py-3 font-semibold">Share Price</th>
                    <th className="px-3 py-3 font-semibold">Mkt Share</th>
                    <th className="px-3 py-3 font-semibold">ESG</th>
                    <th className="px-3 py-3 font-semibold">Risk</th>
                    <th className="px-3 py-3 font-semibold">Trend</th>
                  </tr>
                </thead>
                <tbody>
                  {game.history.map((q, i) => {
                    const prev = i > 0 ? game.history[i - 1] : null;
                    const profitDelta = prev
                      ? q.result.summary.totalProfit - prev.result.summary.totalProfit
                      : 0;
                    return (
                      <tr
                        key={q.quarter}
                        className={`border-b border-white/[0.03] text-white/55 transition-colors duration-200 hover:bg-white/[0.03] ${
                          i % 2 === 0 ? "bg-white/[0.01]" : ""
                        }`}
                      >
                        <td className="px-3 py-2.5 font-semibold text-cyan-400">Q{q.quarter}</td>
                        <td className="px-3 py-2.5">{CURRENCY_FORMATTER.format(q.result.summary.totalRevenue)}</td>
                        <td className={`px-3 py-2.5 font-semibold ${q.result.summary.totalProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                          {CURRENCY_FORMATTER.format(q.result.summary.totalProfit)}
                        </td>
                        <td className="px-3 py-2.5">${q.result.summary.sharePrice.toFixed(2)}</td>
                        <td className="px-3 py-2.5">{q.result.summary.avgMarketShare}%</td>
                        <td className="px-3 py-2.5">{q.result.summary.esgScore}</td>
                        <td className="px-3 py-2.5">{q.result.summary.riskIndex}</td>
                        <td className="px-3 py-2.5">
                          {prev ? (
                            <span className={`text-xs font-semibold ${profitDelta >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                              {profitDelta >= 0 ? "\u25B2" : "\u25BC"} {CURRENCY_FORMATTER.format(Math.abs(profitDelta))}
                            </span>
                          ) : (
                            <span className="text-xs text-white/25">&mdash;</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      </div>

      {/* ── Cumulative Totals + Break-Even ────────────── */}
      <div className="scroll-reveal grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard>
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">Cumulative Profit</p>
          <p className={`mt-3 text-2xl font-bold tracking-tight ${cumulative.totalProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {CURRENCY_FORMATTER.format(cumulative.totalProfit)}
          </p>
          <p className="mt-1 text-[11px] text-white/30">Across {game.history.length} quarter{game.history.length !== 1 ? "s" : ""}</p>
        </GlassCard>

        <GlassCard>
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">Avg Share Price</p>
          <p className="mt-3 text-2xl font-bold tracking-tight text-cyan-400">
            ${cumulative.avgSharePrice.toFixed(2)}
          </p>
          <p className="mt-1 text-[11px] text-white/30">Latest: ${cumulative.latestSharePrice.toFixed(2)}</p>
        </GlassCard>

        <GlassCard>
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">Avg ESG Score</p>
          <p className={`mt-3 text-2xl font-bold tracking-tight ${cumulative.avgESG >= 65 ? "text-emerald-400" : "text-amber-400"}`}>
            {cumulative.avgESG}/100
          </p>
          <p className="mt-1 text-[11px] text-white/30">Latest: {lastSummary.esgScore}/100</p>
        </GlassCard>

        <GlassCard>
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">Ending Cash</p>
          <p className={`mt-3 text-2xl font-bold tracking-tight ${lastPeriod.cumulativeCash >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {CURRENCY_FORMATTER.format(lastPeriod.cumulativeCash)}
          </p>
          <p className="mt-1 text-[11px] text-white/30">After Q{lastQ.quarter}</p>
        </GlassCard>
      </div>
    </div>
  );
}
