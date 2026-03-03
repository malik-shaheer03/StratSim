"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";
import {
  loadArchivedGames,
  deleteArchivedGame,
  type ArchivedGame,
} from "@/lib/firestoreHistoryService";
import { generateReport } from "@/lib/reports/generateReport";
import { CURRENCY_FORMATTER, NUMBER_FORMATTER } from "@/lib/constants";
import type { PeriodResult } from "@/lib/types";

/* ═══════════════════════════════════════════════════════════
   GAME DETAIL — Production-Grade Analytics View
   ═══════════════════════════════════════════════════════════ */

function fmt(n: number): string {
  return CURRENCY_FORMATTER.format(n);
}

function pct(n: number, d = 1): string {
  return `${n.toFixed(d)}%`;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* ── Trend Arrow ──────────────────────────────────────── */

function TrendIndicator({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const last = values[values.length - 1];
  const prev = values[values.length - 2];
  const diff = prev !== 0 ? ((last - prev) / Math.abs(prev)) * 100 : 0;
  const isUp = diff >= 0;

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
        isUp
          ? "bg-emerald-500/10 text-emerald-400"
          : "bg-red-500/10 text-red-400"
      }`}
    >
      <svg
        className={`h-3 w-3 ${isUp ? "" : "rotate-180"}`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
      {Math.abs(diff).toFixed(1)}%
    </span>
  );
}

/* ── Mini bar chart ───────────────────────────────────── */

function MiniBarChart({
  data,
  label,
  color = "cyan",
}: {
  data: number[];
  label: string;
  color?: "cyan" | "emerald" | "red" | "blue" | "teal";
}) {
  const max = Math.max(...data.map(Math.abs), 1);
  const colorMap = {
    cyan: "bg-cyan-400",
    emerald: "bg-emerald-400",
    red: "bg-red-400",
    blue: "bg-blue-400",
    teal: "bg-teal-400",
  };

  return (
    <div>
      <p className="text-[11px] uppercase tracking-widest text-white/30 mb-3 font-medium">
        {label}
      </p>
      <div className="flex items-end gap-[3px] h-20">
        {data.map((v, i) => {
          const height = Math.max(6, (Math.abs(v) / max) * 100);
          return (
            <div
              key={i}
              className={`flex-1 rounded-t-sm transition-all duration-500 ${
                v >= 0 ? colorMap[color] : "bg-red-400"
              }`}
              style={{
                height: `${height}%`,
                opacity: 0.35 + (i / data.length) * 0.65,
              }}
              title={`Q${i + 1}: ${fmt(v)}`}
            />
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between text-[10px] text-white/20">
        <span>Q1</span>
        <span>Q{data.length}</span>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════ */

export default function GameDetailPage() {
  const params = useParams();
  const router = useRouter();
  const gameId = params.gameId as string;
  const { user } = useAuth();
  const { showToast } = useToast();
  const containerRef = useScrollReveal();

  const [game, setGame] = useState<ArchivedGame | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [expandedQuarter, setExpandedQuarter] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  /* ── Load game data ──────────────────────────────────── */
  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    async function load() {
      try {
        const all = await loadArchivedGames(user!.uid);
        const found = all.find((g) => g.id === gameId);
        setGame(found ?? null);
      } catch (err) {
        console.error("[GameDetail] Load error:", err);
      } finally {
        setIsLoading(false);
      }
    }

    load();
  }, [user, gameId]);

  /* ── Derived stats ───────────────────────────────────── */
  const stats = useMemo(() => {
    if (!game || game.quarters.length === 0) return null;

    const quarters = game.quarters;
    const totalRevenue = quarters.reduce((s, q) => s + q.result.summary.totalRevenue, 0);
    const totalCosts = quarters.reduce((s, q) => s + q.result.summary.totalCosts, 0);
    const totalProfit = quarters.reduce((s, q) => s + q.result.summary.totalProfit, 0);
    const avgMarketShare =
      quarters.reduce((s, q) => s + q.result.summary.avgMarketShare, 0) / quarters.length;
    const avgESG =
      quarters.reduce((s, q) => s + q.result.summary.esgScore, 0) / quarters.length;
    const avgRisk =
      quarters.reduce((s, q) => s + q.result.summary.riskIndex, 0) / quarters.length;
    const finalSharePrice = quarters[quarters.length - 1].result.summary.sharePrice;
    const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

    const revenueByQ = quarters.map((q) => q.result.summary.totalRevenue);
    const profitByQ = quarters.map((q) => q.result.summary.totalProfit);
    const sharePriceByQ = quarters.map((q) => q.result.summary.sharePrice);
    const marketShareByQ = quarters.map((q) => q.result.summary.avgMarketShare);

    return {
      totalRevenue,
      totalCosts,
      totalProfit,
      avgMarketShare,
      avgESG,
      avgRisk,
      finalSharePrice,
      profitMargin,
      revenueByQ,
      profitByQ,
      sharePriceByQ,
      marketShareByQ,
    };
  }, [game]);

  /* ── Delete handler ──────────────────────────────────── */
  const handleDelete = useCallback(async () => {
    if (!user || !game) return;
    try {
      await deleteArchivedGame(user.uid, game.id);
      showToast("Game deleted successfully.", "success");
      router.push("/history");
    } catch (err) {
      console.error("[GameDetail] Delete failed:", err);
      showToast("Failed to delete game.", "error");
    } finally {
      setShowDeleteModal(false);
    }
  }, [user, game, showToast, router]);

  /* ── Export PDF handler ────────────────────────────── */
  const handleExport = useCallback(async () => {
    if (!game || isExporting) return;
    setIsExporting(true);
    try {
      await generateReport(game);
      showToast("PDF report downloaded.", "success");
    } catch (err) {
      console.error("[GameDetail] Export failed:", err);
      showToast("Failed to generate report.", "error");
    } finally {
      setIsExporting(false);
    }
  }, [game, isExporting, showToast]);

  /* ── Loading ─────────────────────────────────────────── */
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-32">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-2 border-white/[0.06]" />
          <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-2 border-transparent border-t-cyan-400" />
        </div>
        <p className="text-sm text-white/30 font-medium">Loading game analytics…</p>
      </div>
    );
  }

  /* ── Not found / Unavailable ─────────────────────────── */
  if (!game || !stats) {
    return (
      <div className="flex flex-col items-center justify-center gap-8 py-32">
        <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.02]">
          <svg
            className="h-10 w-10 text-white/10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 17H7A5 5 0 017 7h2" />
            <path d="M15 7h2a5 5 0 010 10h-2" />
            <line x1="8" y1="12" x2="16" y2="12" />
          </svg>
        </div>
        <div className="text-center space-y-2">
          <p className="text-xl font-semibold text-white/50">
            Game data unavailable or deleted.
          </p>
          <p className="text-sm text-white/25">
            This game may have been removed or the link is no longer valid.
          </p>
        </div>
        <Link href="/history">
          <GlassButton variant="secondary" size="md">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            Back to History
          </GlassButton>
        </Link>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════
     RENDER — Analytics Dashboard Layout
     ═══════════════════════════════════════════════════════ */
  return (
    <div ref={containerRef} className="space-y-8">
      {/* ═══════════════════════════════════════════════════
          SECTION 1: HEADER BAR
          ═══════════════════════════════════════════════════ */}
      <div className="scroll-reveal">
        <div className="flex items-start justify-between gap-4">
          {/* Left: Title + Badge */}
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-white/95">
                Game Review
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  game.isComplete
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/15"
                    : "bg-amber-500/10 text-amber-400 border border-amber-500/15"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    game.isComplete ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                {game.isComplete ? "Completed" : "In Progress"}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-white/35">
              {formatDate(game.createdAt)}&ensp;·&ensp;{game.quarters.length} of{" "}
              {game.totalQuarters} quarters played
            </p>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {game.isComplete && (
              <GlassButton
                variant="primary"
                size="sm"
                onClick={handleExport}
                disabled={isExporting}
              >
                {isExporting ? (
                  <svg
                    className="h-3.5 w-3.5 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <circle cx="12" cy="12" r="10" opacity={0.15} />
                    <path d="M12 2a10 10 0 019.95 9" />
                  </svg>
                ) : (
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="12" y1="18" x2="12" y2="12" />
                    <polyline points="9 15 12 18 15 15" />
                  </svg>
                )}
                {isExporting ? "Generating…" : "Export PDF Report"}
              </GlassButton>
            )}
            <GlassButton
              variant="danger"
              size="sm"
              onClick={() => setShowDeleteModal(true)}
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
              </svg>
              Delete Game
            </GlassButton>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════
          SECTION 2: KEY PERFORMANCE INDICATORS
          ═══════════════════════════════════════════════════ */}
      <div className="scroll-reveal grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Share Price",
            value: `$${stats.finalSharePrice.toFixed(2)}`,
            color: "text-cyan-400",
            trend: stats.sharePriceByQ,
            glow: "shadow-[0_0_30px_rgba(6,182,212,0.06)]",
          },
          {
            label: "Total Revenue",
            value: fmt(stats.totalRevenue),
            color: "text-blue-400",
            trend: stats.revenueByQ,
            glow: "shadow-[0_0_30px_rgba(59,130,246,0.06)]",
          },
          {
            label: "Net Profit",
            value: fmt(stats.totalProfit),
            color:
              stats.totalProfit >= 0 ? "text-emerald-400" : "text-red-400",
            trend: stats.profitByQ,
            glow:
              stats.totalProfit >= 0
                ? "shadow-[0_0_30px_rgba(52,211,153,0.06)]"
                : "shadow-[0_0_30px_rgba(248,113,113,0.05)]",
          },
          {
            label: "Market Share",
            value: pct(stats.avgMarketShare),
            color: "text-teal-400",
            trend: stats.marketShareByQ,
            glow: "shadow-[0_0_30px_rgba(45,212,191,0.06)]",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-2xl border border-white/[0.06] bg-white/[0.03] px-5 py-5 backdrop-blur-xl ${kpi.glow}`}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] uppercase tracking-widest text-white/30 font-medium">
                {kpi.label}
              </p>
              <TrendIndicator values={kpi.trend} />
            </div>
            <p className={`text-3xl font-bold tracking-tight ${kpi.color}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* ═══════════════════════════════════════════════════
          SECTION 3: PERFORMANCE OVERVIEW
          ═══════════════════════════════════════════════════ */}
      <div className="scroll-reveal space-y-4">
        <h2 className="text-lg font-bold text-white/85 tracking-tight">
          Performance Overview
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Financial Summary */}
          <GlassCard>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white/30 mb-5">
              Financials
            </h3>
            <div className="space-y-4">
              {[
                { label: "Total Revenue", value: fmt(stats.totalRevenue), color: "text-white/75" },
                { label: "Total Costs", value: fmt(stats.totalCosts), color: "text-white/75" },
                {
                  label: "Net Profit",
                  value: fmt(stats.totalProfit),
                  color: stats.totalProfit >= 0 ? "text-emerald-400" : "text-red-400",
                },
                { label: "Profit Margin", value: pct(stats.profitMargin), color: "text-white/75" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="text-sm text-white/35">{row.label}</span>
                  <span className={`text-sm font-semibold ${row.color}`}>
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Performance Indices */}
          <GlassCard>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white/30 mb-5">
              Indices
            </h3>
            <div className="space-y-5">
              {[
                {
                  label: "ESG Score",
                  value: `${Math.round(stats.avgESG)}/100`,
                  bar: stats.avgESG,
                  color: "bg-emerald-400",
                  track: "bg-emerald-500/10",
                },
                {
                  label: "Risk Index",
                  value: `${Math.round(stats.avgRisk)}/100`,
                  bar: stats.avgRisk,
                  color: "bg-red-400",
                  track: "bg-red-500/10",
                },
                {
                  label: "Market Share",
                  value: pct(stats.avgMarketShare),
                  bar: stats.avgMarketShare,
                  color: "bg-cyan-400",
                  track: "bg-cyan-500/10",
                },
              ].map((row) => (
                <div key={row.label}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-white/35">{row.label}</span>
                    <span className="text-sm font-semibold text-white/60">
                      {row.value}
                    </span>
                  </div>
                  <div className={`h-2 rounded-full ${row.track} overflow-hidden`}>
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${row.color}`}
                      style={{ width: `${Math.min(100, row.bar)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Market Events */}
          <GlassCard>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white/30 mb-5">
              Market Events
            </h3>
            <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
              {game.marketHistory &&
              game.marketHistory.filter((m) => m.activeEvent).length > 0 ? (
                game.marketHistory
                  .filter((m) => m.activeEvent)
                  .map((m) => (
                    <div
                      key={m.quarter}
                      className="rounded-xl border border-white/[0.04] bg-white/[0.02] px-4 py-3"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-cyan-400">
                          Q{m.quarter}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            m.activeEvent!.severity === "severe"
                              ? "bg-red-500/10 text-red-400"
                              : m.activeEvent!.severity === "moderate"
                                ? "bg-amber-500/10 text-amber-400"
                                : "bg-white/[0.04] text-white/40"
                          }`}
                        >
                          {m.activeEvent!.severity}
                        </span>
                      </div>
                      <p className="text-xs text-white/45 leading-relaxed">
                        {m.activeEvent!.label}
                      </p>
                    </div>
                  ))
              ) : (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <svg
                    className="h-8 w-8 text-white/8 mb-2"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-xs text-white/20">No market events occurred</p>
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════
          SECTION 4: QUARTERLY TRENDS
          ═══════════════════════════════════════════════════ */}
      <div className="scroll-reveal space-y-4">
        <h2 className="text-lg font-bold text-white/85 tracking-tight">
          Quarterly Trends
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <GlassCard>
            <MiniBarChart data={stats.revenueByQ} label="Revenue by Quarter" color="cyan" />
          </GlassCard>
          <GlassCard>
            <MiniBarChart data={stats.profitByQ} label="Profit by Quarter" color="emerald" />
          </GlassCard>
          <GlassCard>
            <MiniBarChart data={stats.sharePriceByQ} label="Share Price" color="blue" />
          </GlassCard>
          <GlassCard>
            <MiniBarChart data={stats.marketShareByQ} label="Market Share" color="teal" />
          </GlassCard>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════
          SECTION 5: QUARTER BREAKDOWN
          ═══════════════════════════════════════════════════ */}
      <div className="scroll-reveal space-y-4">
        <h2 className="text-lg font-bold text-white/85 tracking-tight">
          Quarter Breakdown
        </h2>

        <div className="space-y-2.5">
          {game.quarters.map((q) => {
            const s = q.result.summary;
            const isOpen = expandedQuarter === q.quarter;

            return (
              <div
                key={q.quarter}
                className="rounded-2xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-xl overflow-hidden"
              >
                {/* Header row — clickable */}
                <button
                  onClick={() =>
                    setExpandedQuarter(isOpen ? null : q.quarter)
                  }
                  className="flex w-full items-center gap-4 px-6 py-5 text-left transition-colors hover:bg-white/[0.02]"
                >
                  {/* Quarter badge */}
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/[0.08] border border-cyan-500/[0.1] text-sm font-bold text-cyan-400">
                    Q{q.quarter}
                  </div>

                  {/* Quick stats */}
                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-white/25 mb-0.5">
                        Revenue
                      </p>
                      <p className="text-sm font-semibold text-white/70">
                        {fmt(s.totalRevenue)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-white/25 mb-0.5">
                        Profit
                      </p>
                      <p
                        className={`text-sm font-semibold ${
                          s.totalProfit >= 0
                            ? "text-emerald-400"
                            : "text-red-400"
                        }`}
                      >
                        {fmt(s.totalProfit)}
                      </p>
                    </div>
                    <div className="hidden sm:block">
                      <p className="text-[10px] uppercase tracking-wider text-white/25 mb-0.5">
                        Share Price
                      </p>
                      <p className="text-sm font-semibold text-cyan-400">
                        ${s.sharePrice.toFixed(2)}
                      </p>
                    </div>
                    <div className="hidden sm:block">
                      <p className="text-[10px] uppercase tracking-wider text-white/25 mb-0.5">
                        Market Share
                      </p>
                      <p className="text-sm font-semibold text-white/65">
                        {pct(s.avgMarketShare)}
                      </p>
                    </div>
                  </div>

                  {/* Market event badge (inline) */}
                  {game.marketHistory?.find(
                    (m) => m.quarter === q.quarter && m.activeEvent
                  ) && (
                    <span className="hidden md:inline-flex items-center gap-1 rounded-lg bg-amber-500/8 border border-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-400">
                      <svg
                        className="h-3 w-3"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                      </svg>
                      Event
                    </span>
                  )}

                  {/* Expand arrow */}
                  <svg
                    className={`h-4 w-4 shrink-0 text-white/20 transition-transform duration-300 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    viewBox="0 0 10 6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M1 1l4 4 4-4" />
                  </svg>
                </button>

                {/* Expanded details */}
                <div
                  className={`overflow-hidden transition-all duration-300 ${
                    isOpen
                      ? "max-h-[800px] opacity-100"
                      : "max-h-0 opacity-0"
                  }`}
                >
                  <div className="border-t border-white/[0.04] px-6 py-5">
                    {/* Monthly breakdown */}
                    <p className="text-xs font-semibold uppercase tracking-wider text-white/35 mb-4">
                      Monthly Breakdown
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-white/25 border-b border-white/[0.06]">
                            <th className="text-left py-2.5 pr-4 font-medium">
                              Month
                            </th>
                            <th className="text-right py-2.5 px-3 font-medium">
                              Revenue
                            </th>
                            <th className="text-right py-2.5 px-3 font-medium">
                              Costs
                            </th>
                            <th className="text-right py-2.5 px-3 font-medium">
                              Profit
                            </th>
                            <th className="text-right py-2.5 px-3 font-medium">
                              Units Sold
                            </th>
                            <th className="text-right py-2.5 pl-3 font-medium">
                              Cash
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {q.result.periods.map(
                            (p: PeriodResult, idx: number) => (
                              <tr
                                key={p.month}
                                className={`border-b border-white/[0.03] text-white/50 ${
                                  idx % 2 === 0
                                    ? "bg-white/[0.01]"
                                    : ""
                                }`}
                              >
                                <td className="py-2 pr-4 font-medium text-white/55">
                                  M{p.month}
                                </td>
                                <td className="text-right py-2 px-3">
                                  {fmt(p.revenue)}
                                </td>
                                <td className="text-right py-2 px-3">
                                  {fmt(p.costs)}
                                </td>
                                <td
                                  className={`text-right py-2 px-3 font-medium ${
                                    p.profit >= 0
                                      ? "text-emerald-400/70"
                                      : "text-red-400/70"
                                  }`}
                                >
                                  {fmt(p.profit)}
                                </td>
                                <td className="text-right py-2 px-3">
                                  {NUMBER_FORMATTER.format(p.unitsSold)}
                                </td>
                                <td className="text-right py-2 pl-3">
                                  {fmt(p.cumulativeCash)}
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Config tags */}
                    <div className="mt-5 flex flex-wrap gap-2">
                      {[
                        `${q.config.months}mo period`,
                        `Volatility: ${q.config.marketVolatility}`,
                        `Economy: ${q.config.economicCondition}`,
                        `ESG: ${Math.round(s.esgScore)}`,
                        `Risk: ${Math.round(s.riskIndex)}`,
                      ].map((tag) => (
                        <span
                          key={tag}
                          className="rounded-lg bg-white/[0.03] border border-white/[0.04] px-2.5 py-1 text-[10px] font-medium text-white/30"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════
          SECTION 6: QUARTER-OVER-QUARTER TABLE
          ═══════════════════════════════════════════════════ */}
      <div className="scroll-reveal space-y-4">
        <h2 className="text-lg font-bold text-white/85 tracking-tight">
          Quarter-over-Quarter
        </h2>

        <GlassCard className="!p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                  <th className="text-left py-4 px-6 text-xs font-semibold uppercase tracking-wider text-white/30">
                    Quarter
                  </th>
                  <th className="text-right py-4 px-4 text-xs font-semibold uppercase tracking-wider text-white/30">
                    Revenue
                  </th>
                  <th className="text-right py-4 px-4 text-xs font-semibold uppercase tracking-wider text-white/30">
                    Profit
                  </th>
                  <th className="text-right py-4 px-4 text-xs font-semibold uppercase tracking-wider text-white/30">
                    Share Price
                  </th>
                  <th className="text-right py-4 px-4 text-xs font-semibold uppercase tracking-wider text-white/30">
                    Mkt Share
                  </th>
                  <th className="text-right py-4 px-6 text-xs font-semibold uppercase tracking-wider text-white/30">
                    Δ Profit
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.revenueByQ.map((rev, i) => {
                  const profitChange =
                    i > 0
                      ? stats.profitByQ[i] - stats.profitByQ[i - 1]
                      : 0;

                  return (
                    <tr
                      key={i}
                      className={`border-b border-white/[0.03] transition-colors hover:bg-white/[0.02] ${
                        i % 2 === 0 ? "bg-white/[0.01]" : ""
                      }`}
                    >
                      <td className="py-3.5 px-6 font-semibold text-white/60">
                        Q{i + 1}
                      </td>
                      <td className="text-right py-3.5 px-4 text-white/50">
                        {fmt(rev)}
                      </td>
                      <td
                        className={`text-right py-3.5 px-4 font-medium ${
                          stats.profitByQ[i] >= 0
                            ? "text-emerald-400/80"
                            : "text-red-400/80"
                        }`}
                      >
                        {fmt(stats.profitByQ[i])}
                      </td>
                      <td className="text-right py-3.5 px-4 text-cyan-400/80">
                        ${stats.sharePriceByQ[i].toFixed(2)}
                      </td>
                      <td className="text-right py-3.5 px-4 text-white/50">
                        {pct(stats.marketShareByQ[i])}
                      </td>
                      <td
                        className={`text-right py-3.5 px-6 font-medium ${
                          i === 0
                            ? "text-white/15"
                            : profitChange >= 0
                              ? "text-emerald-400/80"
                              : "text-red-400/80"
                        }`}
                      >
                        {i === 0
                          ? "—"
                          : `${profitChange >= 0 ? "+" : ""}${fmt(profitChange)}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>

      {/* ── Delete Modal ─────────────────────────────────── */}
      <ConfirmModal
        open={showDeleteModal}
        title="Delete Game"
        message="Are you sure you want to permanently delete this archived game? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}
