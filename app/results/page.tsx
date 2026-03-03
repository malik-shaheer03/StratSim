"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import type { PeriodResult, SimulationSummary } from "@/lib/types";
import { CURRENCY_FORMATTER, NUMBER_FORMATTER } from "@/lib/constants";
import GlassButton from "@/components/ui/GlassButton";
import GlassCard from "@/components/ui/GlassCard";
import { useGame } from "@/lib/gameContext";
import { useToast } from "@/components/ui/Toast";

/* ═══════════════════════════════════════════════════════════
   PURE HELPERS — derived analytics (no React)
   ═══════════════════════════════════════════════════════════ */

function fmt(n: number): string {
  return CURRENCY_FORMATTER.format(n);
}

function pct(n: number, decimals = 1): string {
  return `${n.toFixed(decimals)}%`;
}

function sharePriceBreakdown(s: SimulationSummary) {
  const base = 10;
  const earnings = Math.max(0, s.totalProfit / 50_000);
  const revMultiple = (s.totalRevenue / 1_000_000) * 2;
  const marketPrem = s.avgMarketShare * 0.5;
  const total = s.sharePrice;
  return { base, earnings, revMultiple, marketPrem, total };
}

function profitMargin(s: SimulationSummary): number {
  return s.totalRevenue > 0 ? (s.totalProfit / s.totalRevenue) * 100 : 0;
}

function avgMonthlyCashBurn(periods: PeriodResult[]): number {
  const negMonths = periods.filter((p) => p.profit < 0);
  if (negMonths.length === 0) return 0;
  return negMonths.reduce((s, p) => s + Math.abs(p.profit), 0) / negMonths.length;
}

function revenueGrowthRate(periods: PeriodResult[]): number {
  if (periods.length < 2) return 0;
  const first = periods[0].revenue;
  const last = periods[periods.length - 1].revenue;
  return first > 0 ? ((last - first) / first) * 100 : 0;
}

function bestMonth(periods: PeriodResult[]): PeriodResult {
  return periods.reduce((a, b) => (b.profit > a.profit ? b : a), periods[0]);
}

function worstMonth(periods: PeriodResult[]): PeriodResult {
  return periods.reduce((a, b) => (b.profit < a.profit ? b : a), periods[0]);
}

/* ═══════════════════════════════════════════════════════════
   SVG ICONS
   ═══════════════════════════════════════════════════════════ */

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`h-4 w-4 text-white/40 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

function TabIcon({ id }: { id: string }) {
  const cls = "h-4 w-4";
  switch (id) {
    case "summary":
      return (<svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>);
    case "financial":
      return (<svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>);
    case "share-price":
      return (<svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" /></svg>);
    case "performance":
      return (<svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605" /></svg>);
    case "quarters":
      return (<svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>);
    default:
      return null;
  }
}

/* ═══════════════════════════════════════════════════════════
   ACCORDION PANEL
   ═══════════════════════════════════════════════════════════ */

function Accordion({
  title, defaultOpen = false, accentColor = "cyan", children, delay = 0,
}: {
  title: string; defaultOpen?: boolean; accentColor?: "cyan" | "blue" | "emerald"; children: React.ReactNode; delay?: number;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>(defaultOpen ? undefined : 0);

  useEffect(() => {
    if (!bodyRef.current) return;
    if (open) {
      setHeight(bodyRef.current.scrollHeight);
      const timer = setTimeout(() => setHeight(undefined), 350);
      return () => clearTimeout(timer);
    } else {
      setHeight(bodyRef.current.scrollHeight);
      requestAnimationFrame(() => setHeight(0));
    }
  }, [open]);

  const accentMap = { cyan: "from-cyan-500 to-cyan-400", blue: "from-blue-500 to-blue-400", emerald: "from-emerald-500 to-emerald-400" };

  return (
    <div className="result-card rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden" style={{ animationDelay: `${delay}ms` }}>
      <div className={`h-[2px] bg-gradient-to-r ${accentMap[accentColor]} opacity-40`} />
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between px-6 py-5 text-left transition-colors duration-200 hover:bg-white/[0.02]">
        <span className="text-[13px] font-semibold tracking-wide text-white/85">{title}</span>
        <ChevronIcon open={open} />
      </button>
      <div className="overflow-hidden transition-[height] duration-350 ease-[cubic-bezier(0.4,0,0.2,1)]" style={{ height: height !== undefined ? `${height}px` : "auto" }}>
        <div ref={bodyRef} className="px-6 pb-6">{children}</div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   STAT ROW
   ═══════════════════════════════════════════════════════════ */

function StatRow({ label, value, sub, accent }: {
  label: string; value: string; sub?: string; accent?: "cyan" | "emerald" | "red" | "blue" | "amber";
}) {
  const colorMap = { cyan: "text-cyan-400", emerald: "text-emerald-400", red: "text-red-400", blue: "text-blue-400", amber: "text-amber-400" };
  return (
    <div className="flex items-baseline justify-between border-b border-white/[0.04] py-3 last:border-0">
      <span className="text-[13px] text-white/45">{label}</span>
      <div className="text-right">
        <span className={`text-[15px] font-semibold ${accent ? colorMap[accent] : "text-white/80"}`}>{value}</span>
        {sub && <p className="mt-0.5 text-[11px] text-white/30">{sub}</p>}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   FORMULA ROW
   ═══════════════════════════════════════════════════════════ */

function FormulaRow({ label, formula, value, barPct, color }: {
  label: string; formula: string; value: string; barPct: number; color: string;
}) {
  return (
    <div className="space-y-2 py-3 border-b border-white/[0.04] last:border-0">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-[13px] font-medium text-white/70">{label}</p>
          <p className="mt-0.5 text-[11px] font-mono text-white/30">{formula}</p>
        </div>
        <span className="text-[15px] font-bold text-white/80">{value}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.04]">
        <div className={`h-full rounded-full transition-all duration-700 ease-out ${color}`} style={{ width: `${Math.min(100, barPct)}%` }} />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MINI BAR
   ═══════════════════════════════════════════════════════════ */

function MiniBar({ label, value, pct: barPct, color, formattedValue }: {
  label: string; value: number; pct: number; color: string; formattedValue: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-10 text-right text-[11px] font-medium text-white/40">{label}</span>
      <div className="relative flex-1 h-7 rounded-lg bg-white/[0.03] overflow-hidden">
        <div className={`absolute inset-y-0 left-0 rounded-lg transition-all duration-700 ease-out ${color}`} style={{ width: `${barPct}%` }} />
        <span className="absolute inset-y-0 left-3 flex items-center text-[11px] font-semibold text-white/70">{formattedValue}</span>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   TAB DEFINITIONS
   ═══════════════════════════════════════════════════════════ */

const TABS = [
  { id: "summary", label: "Quarter Summary" },
  { id: "financial", label: "Financial Breakdown" },
  { id: "share-price", label: "Share Price" },
  { id: "performance", label: "Performance" },
  { id: "quarters", label: "Quarter History" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/* ═══════════════════════════════════════════════════════════
   RESULTS PAGE
   ═══════════════════════════════════════════════════════════ */

export default function ResultsPage() {
  const { game, getCumulativeTotals, resetGame, isLoading } = useGame();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<TabId>("summary");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(t);
  }, []);

  const handleTab = useCallback((id: TabId) => {
    setVisible(false);
    setActiveTab(id);
    setTimeout(() => setVisible(true), 60);
  }, []);

  const handleNewGame = useCallback(() => {
    resetGame();
    showToast("New game started! Your previous game has been archived.", "success");
  }, [resetGame, showToast]);

  /* ── Loading State ────────────────────────────────────── */
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 animate-fade-in">
        <svg className="h-10 w-10 animate-spin text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx="12" cy="12" r="10" opacity={0.15} />
          <path d="M12 2a10 10 0 019.95 9" />
        </svg>
        <p className="text-sm text-white/40">Loading results…</p>
      </div>
    );
  }

  /* ── Empty State ──────────────────────────────────────── */
  if (game.history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-6 py-24 animate-fade-in">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.04] border border-white/[0.06]">
          <svg className="h-7 w-7 text-white/20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-white/92">No Results Yet</h2>
        <p className="max-w-sm text-center text-sm leading-relaxed text-white/40">
          Run a quarter to see projected financials, share-price breakdown, and performance analysis.
        </p>
        <Link href="/simulation">
          <GlassButton variant="primary" size="lg">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
            </svg>
            Go to Simulation
          </GlassButton>
        </Link>
      </div>
    );
  }

  /* ── Derived data from latest quarter ─────────────────── */
  const lastQ = game.history[game.history.length - 1];
  const s = lastQ.result.summary;
  const periods = lastQ.result.periods;
  const sp = sharePriceBreakdown(s);
  const margin = profitMargin(s);
  const burn = avgMonthlyCashBurn(periods);
  const growthRate = revenueGrowthRate(periods);
  const best = bestMonth(periods);
  const worst = worstMonth(periods);
  const lastP = periods[periods.length - 1];
  const maxRev = Math.max(...periods.map((p) => p.revenue));
  const maxProfit = Math.max(...periods.map((p) => Math.abs(p.profit)));
  const costPerCustomer = s.totalCosts > 0 && periods.reduce((a, p) => a + p.unitsSold, 0) > 0
    ? s.totalCosts / periods.reduce((a, p) => a + p.unitsSold, 0) : 0;
  const cumulative = getCumulativeTotals();

  // Trend vs previous quarter
  const prevQ = game.history.length >= 2 ? game.history[game.history.length - 2] : null;

  return (
    <div className={`space-y-8 transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`}>
      {/* ── Header Row ─────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white/92">
            {game.isComplete ? "Final Game Results" : `Q${lastQ.quarter} Results`}
          </h1>
          <p className="mt-1 text-sm text-white/40">
            {periods.length}-month projection&ensp;&middot;&ensp;{NUMBER_FORMATTER.format(
              periods.reduce((a, p) => a + p.unitsSold, 0)
            )}{" "}total units&ensp;&middot;&ensp;Quarter {lastQ.quarter} of {game.totalQuarters}
          </p>
        </div>
        <div className="flex gap-3">
          {game.isComplete && (
            <GlassButton variant="secondary" size="sm" onClick={handleNewGame}>New Game</GlassButton>
          )}
        </div>
      </div>

      {/* ── Game Complete Banner ────────────────────────── */}
      {game.isComplete && (
        <GlassCard className="relative overflow-hidden border-emerald-500/20">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-emerald-500 to-cyan-500" />
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10">
              <svg className="h-6 w-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 002.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 012.916.52 6.003 6.003 0 01-5.395 4.972m0 0a6.726 6.726 0 01-2.749 1.35m0 0a6.772 6.772 0 01-3.044 0" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-400">Game Complete!</p>
              <p className="text-xs text-white/40">All {game.totalQuarters} quarters simulated. Cumulative profit: {fmt(cumulative.totalProfit)}</p>
            </div>
          </div>
        </GlassCard>
      )}

      {/* ── Tab Bar ────────────────────────────────────── */}
      <div className="results-tab-bar relative flex gap-1 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-1.5 backdrop-blur-xl overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTab(tab.id)}
            className={`results-tab relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-[13px] font-semibold transition-all duration-300 whitespace-nowrap ${
              activeTab === tab.id
                ? "bg-white/[0.06] text-cyan-400 shadow-[0_0_16px_rgba(6,182,212,0.06)]"
                : "text-white/40 hover:text-white/65 hover:bg-white/[0.02]"
            }`}
          >
            <TabIcon id={tab.id} />
            <span className="hidden sm:inline">{tab.label}</span>
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-1/2 h-[2px] w-8 -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500" />
            )}
          </button>
        ))}
      </div>

      {/* ── Tab Content ────────────────────────────────── */}
      <div className={`result-tab-content ${visible ? "is-visible" : ""}`}>

        {/* ═══════════════ QUARTER SUMMARY ═══════════════ */}
        {activeTab === "summary" && (
          <div className="space-y-5">
            {/* Hero metrics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Total Revenue", value: fmt(s.totalRevenue), accent: "cyan" as const, icon: "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
                { label: "Net Profit", value: fmt(s.totalProfit), accent: s.totalProfit >= 0 ? "emerald" as const : "red" as const, icon: "M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" },
                { label: "ROI", value: pct(s.roi), accent: s.roi >= 0 ? "emerald" as const : "red" as const, icon: "M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" },
                { label: "Share Price", value: `$${s.sharePrice.toFixed(2)}`, accent: "cyan" as const, icon: "M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605" },
              ].map((m, i) => {
                const colorMap = { cyan: "text-cyan-400", emerald: "text-emerald-400", red: "text-red-400", blue: "text-blue-400", amber: "text-amber-400" };
                const ringMap = { cyan: "ring-cyan-500/20", emerald: "ring-emerald-500/20", red: "ring-red-500/20", blue: "ring-blue-500/20", amber: "ring-amber-500/20" };
                return (
                  <div key={m.label} className="result-card group rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 backdrop-blur-xl transition-all duration-300 hover:bg-white/[0.04] hover:border-white/[0.1]" style={{ animationDelay: `${i * 80}ms` }}>
                    <div className="flex items-start justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40">{m.label}</p>
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.04] ring-1 ${ringMap[m.accent]} transition-all duration-300 group-hover:bg-white/[0.06]`}>
                        <svg className={`h-4 w-4 ${colorMap[m.accent]}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d={m.icon} /></svg>
                      </div>
                    </div>
                    <p className={`mt-3 text-2xl font-bold tracking-tight ${colorMap[m.accent]}`}>{m.value}</p>
                    {prevQ && m.label === "Net Profit" && (
                      <p className={`mt-1 text-[11px] font-semibold ${s.totalProfit >= prevQ.result.summary.totalProfit ? "text-emerald-400/70" : "text-red-400/70"}`}>
                        {s.totalProfit >= prevQ.result.summary.totalProfit ? "\u25B2" : "\u25BC"} vs Q{prevQ.quarter}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <Accordion title="Key Highlights" defaultOpen accentColor="cyan" delay={300}>
              <StatRow label="Quarter" value={`Q${lastQ.quarter} of ${game.totalQuarters}`} accent="cyan" />
              <StatRow label="Simulation Duration" value={`${periods.length} months`} />
              <StatRow label="Break-Even Month" value={s.breakEvenMonth !== null ? `Month ${s.breakEvenMonth}` : "Not reached"} accent={s.breakEvenMonth ? "emerald" : "red"} />
              <StatRow label="Peak Revenue" value={fmt(s.peakRevenue)} sub={`Month ${s.peakRevenueMonth}`} accent="cyan" />
              <StatRow label="Final Cash Position" value={fmt(s.finalCashPosition)} accent={s.finalCashPosition >= 0 ? "emerald" : "red"} />
              <StatRow label="Avg Market Share" value={pct(s.avgMarketShare)} accent="blue" />
              <StatRow label="Avg Customer Satisfaction" value={`${s.avgCustomerSatisfaction}/100`} accent={s.avgCustomerSatisfaction >= 70 ? "emerald" : "amber"} />
              <StatRow label="ESG Score" value={`${s.esgScore}/100`} accent={s.esgScore >= 65 ? "emerald" : "amber"} />
              <StatRow label="Risk Index" value={`${s.riskIndex}/100`} accent={s.riskIndex <= 35 ? "emerald" : s.riskIndex <= 60 ? "amber" : "red"} />
            </Accordion>

            <Accordion title="Revenue by Month" accentColor="blue" delay={400}>
              <div className="space-y-2">
                {periods.map((p) => (
                  <MiniBar key={p.month} label={`M${p.month}`} value={p.revenue} pct={maxRev > 0 ? (p.revenue / maxRev) * 100 : 0} color="bg-gradient-to-r from-cyan-600/80 to-blue-500/80" formattedValue={fmt(p.revenue)} />
                ))}
              </div>
            </Accordion>

            <Accordion title="Cumulative Cash Trajectory" accentColor="emerald" delay={500}>
              <div className="space-y-2">
                {periods.map((p) => {
                  const maxCash = Math.max(...periods.map((pp) => Math.abs(pp.cumulativeCash)));
                  return (
                    <MiniBar key={p.month} label={`M${p.month}`} value={p.cumulativeCash} pct={maxCash > 0 ? (Math.abs(p.cumulativeCash) / maxCash) * 100 : 0} color={p.cumulativeCash >= 0 ? "bg-gradient-to-r from-emerald-600/80 to-emerald-400/80" : "bg-gradient-to-r from-red-600/80 to-red-400/80"} formattedValue={fmt(p.cumulativeCash)} />
                  );
                })}
              </div>
            </Accordion>
          </div>
        )}

        {/* ═══════════════ FINANCIAL BREAKDOWN ═══════════════ */}
        {activeTab === "financial" && (
          <div className="space-y-5">
            <Accordion title="Revenue & Profit" defaultOpen accentColor="cyan" delay={0}>
              <StatRow label="Total Revenue" value={fmt(s.totalRevenue)} accent="cyan" />
              <StatRow label="Total Costs" value={fmt(s.totalCosts)} accent="red" />
              <StatRow label="Gross Profit" value={fmt(s.totalProfit)} accent={s.totalProfit >= 0 ? "emerald" : "red"} />
              <StatRow label="Profit Margin" value={pct(margin)} accent={margin >= 15 ? "emerald" : margin >= 0 ? "amber" : "red"} />
              <StatRow label="ROI" value={pct(s.roi)} accent={s.roi >= 0 ? "emerald" : "red"} />
            </Accordion>

            <Accordion title="Cash Flow Analysis" accentColor="blue" delay={100}>
              <StatRow label="Starting Capital" value={fmt(s.finalCashPosition - s.totalProfit)} />
              <StatRow label="Net Cash Inflow" value={fmt(s.totalProfit)} accent={s.totalProfit >= 0 ? "emerald" : "red"} />
              <StatRow label="Final Cash Position" value={fmt(s.finalCashPosition)} accent={s.finalCashPosition >= 0 ? "emerald" : "red"} />
              <StatRow label="Avg Monthly Cash Burn" value={burn > 0 ? fmt(burn) : "N/A"} sub={burn > 0 ? "months with negative profit" : "No negative months"} accent={burn > 0 ? "red" : "emerald"} />
              <StatRow label="Break-Even" value={s.breakEvenMonth ? `Month ${s.breakEvenMonth}` : "Not reached"} accent={s.breakEvenMonth ? "emerald" : "red"} />
            </Accordion>

            <Accordion title="Cost Structure (Est.)" accentColor="emerald" delay={200}>
              <StatRow label="Total Costs" value={fmt(s.totalCosts)} />
              <StatRow label="Avg Cost / Unit Sold" value={fmt(costPerCustomer)} sub="total costs / total units" accent="amber" />
              <StatRow label="Peak Revenue Month" value={`Month ${s.peakRevenueMonth}`} sub={fmt(s.peakRevenue)} accent="cyan" />
            </Accordion>

            <Accordion title="Full Period Data" accentColor="cyan" delay={300}>
              <div className="overflow-x-auto -mx-2">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-[0.1em] text-white/30">
                      <th className="px-3 py-3 font-semibold">Mon</th>
                      <th className="px-3 py-3 font-semibold">Revenue</th>
                      <th className="px-3 py-3 font-semibold">Costs</th>
                      <th className="px-3 py-3 font-semibold">Profit</th>
                      <th className="px-3 py-3 font-semibold">Cash</th>
                      <th className="px-3 py-3 font-semibold">Units</th>
                      <th className="px-3 py-3 font-semibold">Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {periods.map((p, i) => (
                      <tr key={p.month} className={`border-b border-white/[0.03] text-white/55 transition-colors duration-200 hover:bg-white/[0.03] ${i % 2 === 0 ? "bg-white/[0.01]" : ""}`}>
                        <td className="px-3 py-2.5 font-medium text-white/75">{p.month}</td>
                        <td className="px-3 py-2.5">{fmt(p.revenue)}</td>
                        <td className="px-3 py-2.5">{fmt(p.costs)}</td>
                        <td className={`px-3 py-2.5 font-semibold ${p.profit >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmt(p.profit)}</td>
                        <td className="px-3 py-2.5">{fmt(p.cumulativeCash)}</td>
                        <td className="px-3 py-2.5">{p.unitsSold.toLocaleString()}</td>
                        <td className="px-3 py-2.5">{p.marketShare}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Accordion>
          </div>
        )}

        {/* ═══════════════ SHARE PRICE FORMULA ═══════════════ */}
        {activeTab === "share-price" && (
          <div className="space-y-5">
            <div className="result-card flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] py-10 backdrop-blur-xl" style={{ animationDelay: "0ms" }}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-white/35">Q{lastQ.quarter} Share Price</p>
              <p className="text-5xl font-black tracking-tight text-cyan-400">${sp.total.toFixed(2)}</p>
              <p className="text-[12px] text-white/35">Base + Earnings + Revenue Multiple + Market Premium</p>
              {prevQ && (
                <p className={`text-sm font-semibold ${s.sharePrice >= prevQ.result.summary.sharePrice ? "text-emerald-400" : "text-red-400"}`}>
                  {s.sharePrice >= prevQ.result.summary.sharePrice ? "\u25B2" : "\u25BC"} {Math.abs(s.sharePrice - prevQ.result.summary.sharePrice).toFixed(2)} vs Q{prevQ.quarter}
                </p>
              )}
            </div>

            <Accordion title="Formula Components" defaultOpen accentColor="cyan" delay={100}>
              <FormulaRow label="Base Value" formula="CONSTANT = $10.00" value={`$${sp.base.toFixed(2)}`} barPct={(sp.base / sp.total) * 100} color="bg-gradient-to-r from-white/20 to-white/10" />
              <FormulaRow label="Earnings Component" formula={`max(0, totalProfit / 50,000) = max(0, ${fmt(s.totalProfit)} / 50k)`} value={`$${sp.earnings.toFixed(2)}`} barPct={(sp.earnings / sp.total) * 100} color="bg-gradient-to-r from-emerald-600/80 to-emerald-400/60" />
              <FormulaRow label="Revenue Multiple" formula={`(totalRevenue / 1M) x 2 = (${fmt(s.totalRevenue)} / 1M) x 2`} value={`$${sp.revMultiple.toFixed(2)}`} barPct={(sp.revMultiple / sp.total) * 100} color="bg-gradient-to-r from-blue-600/80 to-blue-400/60" />
              <FormulaRow label="Market Premium" formula={`avgMarketShare x 0.5 = ${s.avgMarketShare.toFixed(2)} x 0.5`} value={`$${sp.marketPrem.toFixed(2)}`} barPct={(sp.marketPrem / sp.total) * 100} color="bg-gradient-to-r from-cyan-600/80 to-cyan-400/60" />
            </Accordion>

            <Accordion title="Price Composition" accentColor="blue" delay={200}>
              <div className="space-y-4">
                <div className="flex h-10 w-full overflow-hidden rounded-xl bg-white/[0.03]">
                  {[
                    { pct: (sp.base / sp.total) * 100, color: "bg-white/[0.12]", label: "Base" },
                    { pct: (sp.earnings / sp.total) * 100, color: "bg-emerald-500/60", label: "Earnings" },
                    { pct: (sp.revMultiple / sp.total) * 100, color: "bg-blue-500/60", label: "Rev Multiple" },
                    { pct: (sp.marketPrem / sp.total) * 100, color: "bg-cyan-500/60", label: "Market Prem" },
                  ].map((seg) => (
                    <div key={seg.label} className={`${seg.color} flex items-center justify-center text-[10px] font-semibold text-white/70 transition-all duration-700`} style={{ width: `${seg.pct}%` }} title={`${seg.label}: ${seg.pct.toFixed(1)}%`}>
                      {seg.pct > 12 ? seg.label : ""}
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-4 text-[11px]">
                  {[
                    { color: "bg-white/[0.15]", label: "Base", pctVal: (sp.base / sp.total) * 100 },
                    { color: "bg-emerald-500/60", label: "Earnings", pctVal: (sp.earnings / sp.total) * 100 },
                    { color: "bg-blue-500/60", label: "Rev Multiple", pctVal: (sp.revMultiple / sp.total) * 100 },
                    { color: "bg-cyan-500/60", label: "Market Prem", pctVal: (sp.marketPrem / sp.total) * 100 },
                  ].map((l) => (
                    <div key={l.label} className="flex items-center gap-2">
                      <div className={`h-2.5 w-2.5 rounded-sm ${l.color}`} />
                      <span className="text-white/45">{l.label}</span>
                      <span className="font-semibold text-white/65">{l.pctVal.toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </Accordion>

            <Accordion title="Sensitivity Insights" accentColor="emerald" delay={300}>
              <div className="space-y-3 text-[13px] text-white/50 leading-relaxed">
                <p><span className="font-semibold text-white/70">Earnings weight:</span> The earnings component contributes <span className="font-semibold text-emerald-400">{((sp.earnings / sp.total) * 100).toFixed(1)}%</span> of the share price. Increasing net profit by $50K would add ~$1.00 per share.</p>
                <p><span className="font-semibold text-white/70">Revenue multiple:</span> Every additional $1M in revenue adds $2.00 to the share price. Currently at <span className="font-semibold text-blue-400">${sp.revMultiple.toFixed(2)}</span>.</p>
                <p><span className="font-semibold text-white/70">Market premium:</span> Avg market share of {s.avgMarketShare.toFixed(2)}% contributes <span className="font-semibold text-cyan-400">${sp.marketPrem.toFixed(2)}</span>. Doubling market share would add ~${(s.avgMarketShare * 0.5).toFixed(2)} more.</p>
              </div>
            </Accordion>
          </div>
        )}

        {/* ═══════════════ PERFORMANCE ANALYSIS ═══════════════ */}
        {activeTab === "performance" && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { label: "Revenue Growth", value: pct(growthRate), accent: growthRate >= 0 ? "emerald" as const : "red" as const, sub: "First to last month" },
                { label: "Best Month", value: `Month ${best.month}`, accent: "cyan" as const, sub: `Profit: ${fmt(best.profit)}` },
                { label: "Worst Month", value: `Month ${worst.month}`, accent: "amber" as const, sub: `Profit: ${fmt(worst.profit)}` },
              ].map((c, i) => {
                const colorMap = { cyan: "text-cyan-400", emerald: "text-emerald-400", red: "text-red-400", amber: "text-amber-400", blue: "text-blue-400" };
                return (
                  <div key={c.label} className="result-card rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 backdrop-blur-xl" style={{ animationDelay: `${i * 80}ms` }}>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/35">{c.label}</p>
                    <p className={`mt-2 text-2xl font-bold tracking-tight ${colorMap[c.accent]}`}>{c.value}</p>
                    <p className="mt-1 text-[11px] text-white/30">{c.sub}</p>
                  </div>
                );
              })}
            </div>

            <Accordion title="Operational KPIs" defaultOpen accentColor="cyan" delay={200}>
              <StatRow label="Avg Customer Satisfaction" value={`${s.avgCustomerSatisfaction}/100`} accent={s.avgCustomerSatisfaction >= 70 ? "emerald" : "amber"} />
              <StatRow label="Final Employee Productivity" value={`${lastP.employeeProductivity}/100`} accent={lastP.employeeProductivity >= 60 ? "emerald" : "amber"} />
              <StatRow label="Final Brand Value" value={`${lastP.brandValue}/100`} accent={lastP.brandValue >= 50 ? "cyan" : "amber"} />
              <StatRow label="Final Market Share" value={pct(lastP.marketShare)} accent="blue" />
              <StatRow label="Total Units Sold" value={NUMBER_FORMATTER.format(periods.reduce((a, p) => a + p.unitsSold, 0))} />
            </Accordion>

            <Accordion title="Profit by Month" accentColor="emerald" delay={300}>
              <div className="space-y-2">
                {periods.map((p) => (
                  <MiniBar key={p.month} label={`M${p.month}`} value={p.profit} pct={maxProfit > 0 ? (Math.abs(p.profit) / maxProfit) * 100 : 0} color={p.profit >= 0 ? "bg-gradient-to-r from-emerald-600/80 to-emerald-400/60" : "bg-gradient-to-r from-red-600/80 to-red-400/60"} formattedValue={fmt(p.profit)} />
                ))}
              </div>
            </Accordion>

            <Accordion title="Executive Summary" accentColor="cyan" delay={500}>
              <div className="space-y-3 text-[13px] text-white/50 leading-relaxed">
                <p>In <span className="font-semibold text-white/70">Q{lastQ.quarter}</span>, the simulation generated <span className="font-semibold text-cyan-400">{fmt(s.totalRevenue)}</span> in revenue with a net profit of <span className={`font-semibold ${s.totalProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmt(s.totalProfit)}</span>, yielding an ROI of <span className={`font-semibold ${s.roi >= 0 ? "text-emerald-400" : "text-red-400"}`}>{pct(s.roi)}</span>.</p>
                <p>{s.breakEvenMonth ? <>Break-even was achieved in <span className="font-semibold text-emerald-400">Month {s.breakEvenMonth}</span>, with peak revenue of <span className="font-semibold text-cyan-400">{fmt(s.peakRevenue)}</span> in Month {s.peakRevenueMonth}.</> : <>The business <span className="font-semibold text-red-400">did not reach break-even</span> within the quarter. Consider adjusting pricing, costs, or marketing spend.</>}</p>
                <p>Customer satisfaction averaged <span className={`font-semibold ${s.avgCustomerSatisfaction >= 70 ? "text-emerald-400" : "text-amber-400"}`}>{s.avgCustomerSatisfaction}/100</span>, and market share settled at <span className="font-semibold text-blue-400">{pct(lastP.marketShare)}</span> by the final month with a brand value index of <span className="font-semibold text-cyan-400">{lastP.brandValue}/100</span>.</p>
              </div>
            </Accordion>
          </div>
        )}

        {/* ═══════════════ QUARTER HISTORY ═══════════════ */}
        {activeTab === "quarters" && (
          <div className="space-y-5">
            {/* Cumulative summary cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Cumulative Revenue", value: fmt(cumulative.totalRevenue), accent: "cyan" },
                { label: "Cumulative Profit", value: fmt(cumulative.totalProfit), accent: cumulative.totalProfit >= 0 ? "emerald" : "red" },
                { label: "Latest Share Price", value: `$${cumulative.latestSharePrice.toFixed(2)}`, accent: "cyan" },
                { label: "Avg Market Share", value: pct(cumulative.avgMarketShare), accent: "blue" },
              ].map((c, i) => {
                const colorMap: Record<string, string> = { cyan: "text-cyan-400", emerald: "text-emerald-400", red: "text-red-400", blue: "text-blue-400" };
                return (
                  <div key={c.label} className="result-card rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 backdrop-blur-xl" style={{ animationDelay: `${i * 80}ms` }}>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/35">{c.label}</p>
                    <p className={`mt-3 text-2xl font-bold tracking-tight ${colorMap[c.accent]}`}>{c.value}</p>
                  </div>
                );
              })}
            </div>

            {/* Quarter comparison table */}
            <Accordion title="Quarter-by-Quarter Comparison" defaultOpen accentColor="cyan" delay={100}>
              <div className="overflow-x-auto -mx-2">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-[0.1em] text-white/30">
                      <th className="px-3 py-3 font-semibold">Qtr</th>
                      <th className="px-3 py-3 font-semibold">Revenue</th>
                      <th className="px-3 py-3 font-semibold">Profit</th>
                      <th className="px-3 py-3 font-semibold">ROI</th>
                      <th className="px-3 py-3 font-semibold">Share $</th>
                      <th className="px-3 py-3 font-semibold">Mkt %</th>
                      <th className="px-3 py-3 font-semibold">ESG</th>
                      <th className="px-3 py-3 font-semibold">Risk</th>
                      <th className="px-3 py-3 font-semibold">Trend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {game.history.map((q, i) => {
                      const prev = i > 0 ? game.history[i - 1] : null;
                      const profitDelta = prev ? q.result.summary.totalProfit - prev.result.summary.totalProfit : 0;
                      return (
                        <tr key={q.quarter} className={`border-b border-white/[0.03] text-white/55 transition-colors duration-200 hover:bg-white/[0.03] ${i % 2 === 0 ? "bg-white/[0.01]" : ""}`}>
                          <td className="px-3 py-2.5 font-semibold text-cyan-400">Q{q.quarter}</td>
                          <td className="px-3 py-2.5">{fmt(q.result.summary.totalRevenue)}</td>
                          <td className={`px-3 py-2.5 font-semibold ${q.result.summary.totalProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>{fmt(q.result.summary.totalProfit)}</td>
                          <td className="px-3 py-2.5">{pct(q.result.summary.roi)}</td>
                          <td className="px-3 py-2.5">${q.result.summary.sharePrice.toFixed(2)}</td>
                          <td className="px-3 py-2.5">{q.result.summary.avgMarketShare}%</td>
                          <td className="px-3 py-2.5">{q.result.summary.esgScore}</td>
                          <td className="px-3 py-2.5">{q.result.summary.riskIndex}</td>
                          <td className="px-3 py-2.5">
                            {prev ? (
                              <span className={`text-xs font-semibold ${profitDelta >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                                {profitDelta >= 0 ? "\u25B2" : "\u25BC"} {fmt(Math.abs(profitDelta))}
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
            </Accordion>

            {/* Share price trajectory */}
            <Accordion title="Share Price Trajectory" accentColor="blue" delay={200}>
              <div className="space-y-2">
                {game.history.map((q) => {
                  const maxSP = Math.max(...game.history.map((h) => h.result.summary.sharePrice));
                  return (
                    <MiniBar key={q.quarter} label={`Q${q.quarter}`} value={q.result.summary.sharePrice} pct={maxSP > 0 ? (q.result.summary.sharePrice / maxSP) * 100 : 0} color="bg-gradient-to-r from-cyan-600/80 to-blue-500/80" formattedValue={`$${q.result.summary.sharePrice.toFixed(2)}`} />
                  );
                })}
              </div>
            </Accordion>

            {/* Profit trajectory */}
            <Accordion title="Profit Trajectory" accentColor="emerald" delay={300}>
              <div className="space-y-2">
                {game.history.map((q) => {
                  const maxP = Math.max(...game.history.map((h) => Math.abs(h.result.summary.totalProfit)));
                  return (
                    <MiniBar key={q.quarter} label={`Q${q.quarter}`} value={q.result.summary.totalProfit} pct={maxP > 0 ? (Math.abs(q.result.summary.totalProfit) / maxP) * 100 : 0} color={q.result.summary.totalProfit >= 0 ? "bg-gradient-to-r from-emerald-600/80 to-emerald-400/60" : "bg-gradient-to-r from-red-600/80 to-red-400/60"} formattedValue={fmt(q.result.summary.totalProfit)} />
                  );
                })}
              </div>
            </Accordion>
          </div>
        )}
      </div>
    </div>
  );
}
