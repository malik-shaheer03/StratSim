"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import type {
  MarketingInputs,
  OperationsInputs,
  PersonnelInputs,
  FinanceInputs,
  SimulationConfig,
  SimulationStatus,
  QuarterData,
} from "@/lib/types";
import {
  DEFAULT_MARKETING,
  DEFAULT_OPERATIONS,
  DEFAULT_PERSONNEL,
  DEFAULT_FINANCE,
  DEFAULT_CONFIG,
  CURRENCY_FORMATTER,
} from "@/lib/constants";
import { runSimulation } from "@/lib/simulationEngine";
import {
  applyMarketStateToInputs,
  applyMarketStateToConfig,
} from "@/lib/simulationEngine";
import { useGame } from "@/lib/gameContext";
import { useToast } from "@/components/ui/Toast";
import { IntegrityError } from "@/lib/validation/financialIntegrity";
import MarketConditionsPanel from "@/components/simulation/MarketConditionsPanel";
import MarketingForm from "@/components/simulation/MarketingForm";
import OperationsForm from "@/components/simulation/OperationsForm";
import PersonnelForm from "@/components/simulation/PersonnelForm";
import FinanceForm from "@/components/simulation/FinanceForm";
import SimulationControls from "@/components/simulation/SimulationControls";
import SectionHeader from "@/components/ui/SectionHeader";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function SimulationPage() {
  const router = useRouter();
  const { game, completeQuarter, getCarryForward, resetGame, getCurrentMarketState, isSaving, isLoading } = useGame();
  const { showToast } = useToast();

  const [marketing, setMarketing] = useState<MarketingInputs>(DEFAULT_MARKETING);
  const [operations, setOperations] = useState<OperationsInputs>(DEFAULT_OPERATIONS);
  const [personnel, setPersonnel] = useState<PersonnelInputs>(DEFAULT_PERSONNEL);
  const [finance, setFinance] = useState<FinanceInputs>(DEFAULT_FINANCE);
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);
  const [status, setStatus] = useState<SimulationStatus>("idle");
  const [showResetModal, setShowResetModal] = useState(false);
  const containerRef = useScrollReveal();

  // Get the current quarter's market state (macro conditions + event)
  const marketState = useMemo(() => getCurrentMarketState(), [getCurrentMarketState]);

  useEffect(() => {
    const carried = getCarryForward();
    if (carried) {
      setFinance((prev) => ({ ...prev, initialCapital: Math.round(carried.initialCapital) }));
      setMarketing((prev) => ({ ...prev, brandAwareness: Math.round(carried.brandAwareness) }));
    } else {
      setFinance(DEFAULT_FINANCE);
      setMarketing(DEFAULT_MARKETING);
    }
    setOperations(DEFAULT_OPERATIONS);
    setPersonnel(DEFAULT_PERSONNEL);
    setConfig(DEFAULT_CONFIG);
    setStatus("idle");
  }, [game.currentQuarter, getCarryForward]);

  const handleRun = useCallback(async () => {
    if (game.isComplete || isSaving) return;
    setStatus("running");

    // Small delay for UI feedback
    await new Promise((r) => setTimeout(r, 400));

    try {
      const rawInputs = { marketing, operations, personnel, finance };
      // Apply macroeconomic conditions & active events to inputs + config
      const adjustedInputs = applyMarketStateToInputs(rawInputs, marketState);
      const adjustedConfig = applyMarketStateToConfig(config, marketState);
      const result = runSimulation(adjustedInputs, adjustedConfig);

      // Save to context + Firestore (awaits Firestore confirmation)
      setStatus("saving");
      await completeQuarter(rawInputs, adjustedConfig, result);

      setStatus("complete");

      const isLastQuarter = game.currentQuarter >= game.totalQuarters;
      if (isLastQuarter) {
        showToast("🏆 Simulation Complete! All quarters finished. Your data is saved permanently.", "success", 5000);
      } else {
        showToast(`Quarter ${game.currentQuarter} saved successfully.`, "success");
      }

      // Only redirect AFTER Firestore confirms the write
      router.push("/results");
    } catch (err) {
      console.error("[Simulation] Run failed:", err);
      setStatus("error");

      // Surface structured validation errors to the user
      if (err instanceof IntegrityError) {
        const summary = err.violations.slice(0, 3).join("; ");
        const more = err.violations.length > 3 ? ` (+${err.violations.length - 3} more)` : "";
        showToast(`Data integrity check failed: ${summary}${more}`, "error", 8000);
      } else {
        showToast("Failed to save quarter. Please try again.", "error");
      }
    }
  }, [marketing, operations, personnel, finance, config, router, game.isComplete, game.currentQuarter, completeQuarter, marketState, isSaving, showToast]);

  const handleReset = useCallback(() => {
    const carried = getCarryForward();
    if (carried) {
      setFinance(() => ({ ...DEFAULT_FINANCE, initialCapital: Math.round(carried.initialCapital) }));
      setMarketing(() => ({ ...DEFAULT_MARKETING, brandAwareness: Math.round(carried.brandAwareness) }));
    } else {
      setMarketing(DEFAULT_MARKETING);
      setFinance(DEFAULT_FINANCE);
    }
    setOperations(DEFAULT_OPERATIONS);
    setPersonnel(DEFAULT_PERSONNEL);
    setConfig(DEFAULT_CONFIG);
    setStatus("idle");
  }, [getCarryForward]);

  const handleNewGame = useCallback(() => {
    resetGame();
    showToast("New game started! Your previous game has been archived.", "success");
  }, [resetGame, showToast]);

  const handleResetConfirmed = useCallback(() => {
    setShowResetModal(false);
    resetGame();
    showToast("Game reset! Your previous progress has been archived.", "success");
  }, [resetGame, showToast]);

  const preview = useMemo(() => {
    if (game.isComplete) return null;
    try {
      const rawInputs = { marketing, operations, personnel, finance };
      const adjustedInputs = applyMarketStateToInputs(rawInputs, marketState);
      const adjustedConfig = applyMarketStateToConfig(config, marketState);
      return runSimulation(adjustedInputs, adjustedConfig);
    }
    catch { return null; }
  }, [marketing, operations, personnel, finance, config, game.isComplete, marketState]);

  /* ── Loading State ───────────────────────────────────────── */
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <svg className="h-10 w-10 animate-spin text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx="12" cy="12" r="10" opacity={0.15} />
          <path d="M12 2a10 10 0 019.95 9" />
        </svg>
        <p className="text-sm text-white/40">Loading simulation data…</p>
      </div>
    );
  }

  if (game.isComplete) {
    const cumRev = game.history.reduce((s: number, q: QuarterData) => s + q.result.summary.totalRevenue, 0);
    const cumProfit = game.history.reduce((s: number, q: QuarterData) => s + q.result.summary.totalProfit, 0);
    const firstSP = game.history[0].result.summary.sharePrice;
    const lastSP = game.history[game.history.length - 1].result.summary.sharePrice;
    const spGrowth = firstSP > 0 ? ((lastSP - firstSP) / firstSP) * 100 : 0;
    return (
      <div ref={containerRef} className="flex flex-col items-center justify-center gap-8 py-16">
        <div className="scroll-reveal relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500/10 to-cyan-500/10 border border-emerald-500/20">
          <svg className="h-12 w-12 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 010-5H6" /><path d="M18 9h1.5a2.5 2.5 0 000-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 19.24 7 20h10c0-.76-.85-1.25-2.03-1.79C14.47 17.98 14 17.55 14 17v-2.34" /><path d="M18 2H6v7a6 6 0 0012 0V2z" /></svg>
        </div>
        <div className="scroll-reveal text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white/92">Simulation Complete</h2>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/40">All {game.totalQuarters} quarters are done. Review your performance below.</p>
        </div>
        <div className="scroll-reveal grid w-full max-w-2xl gap-4 sm:grid-cols-3">
          {[
            { label: "Total Revenue", value: CURRENCY_FORMATTER.format(cumRev), color: "text-cyan-400" },
            { label: "Total Profit", value: CURRENCY_FORMATTER.format(cumProfit), color: cumProfit >= 0 ? "text-emerald-400" : "text-red-400" },
            { label: "Share Price Growth", value: `${spGrowth >= 0 ? "+" : ""}${spGrowth.toFixed(1)}%`, color: spGrowth >= 0 ? "text-emerald-400" : "text-red-400" },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 text-center backdrop-blur-xl">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">{s.label}</p>
              <p className={`mt-2 text-2xl font-bold tracking-tight ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>
        <div className="scroll-reveal flex gap-4">
          <GlassButton variant="primary" size="lg" onClick={() => router.push("/results")}>View Full Results</GlassButton>
          <GlassButton variant="secondary" size="lg" onClick={handleNewGame}>New Game</GlassButton>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="pb-28">
      <div className="scroll-reveal">
        <div className="flex items-start justify-between gap-4 mb-2">
          <SectionHeader title="Simulation Setup" subtitle={`Configure business parameters for Quarter ${game.currentQuarter}.`} className="mb-0" />
          <div className="flex items-center gap-3">
            {game.history.length > 0 && (
              <GlassButton variant="danger" size="sm" onClick={() => setShowResetModal(true)}>
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 4v6h6M23 20v-6h-6" />
                  <path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15" />
                </svg>
                Reset
              </GlassButton>
            )}
            <div className="flex shrink-0 items-center gap-2 rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] px-4 py-2">
              <span className="text-2xl font-black tracking-tight text-cyan-400">Q{game.currentQuarter}</span>
              <div className="text-right">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">Quarter</p>
                <p className="text-[11px] font-medium text-white/50">{game.currentQuarter} of {game.totalQuarters}</p>
              </div>
            </div>
          </div>
        </div>
        <div className="mb-6 mt-4">
          <div className="flex items-center gap-2">
            {Array.from({ length: game.totalQuarters }).map((_, i) => (<div key={i} className={`relative flex-1 h-2 rounded-full transition-all duration-500 ${i < game.history.length ? "bg-gradient-to-r from-cyan-500 to-blue-500 shadow-[0_0_8px_rgba(6,182,212,0.3)]" : i === game.history.length ? "bg-gradient-to-r from-amber-500/80 to-amber-400/60 animate-pulse" : "bg-white/[0.06]"}`} />))}
          </div>
          <div className="mt-1.5 flex justify-between px-0.5">
            {Array.from({ length: game.totalQuarters }).map((_, i) => (<span key={i} className={`text-[9px] font-medium ${i < game.history.length ? "text-cyan-400/60" : i === game.history.length ? "text-amber-400/80" : "text-white/20"}`}>Q{i + 1}</span>))}
          </div>
        </div>
        {game.history.length > 0 && (
          <div className="mb-6 rounded-xl border border-blue-500/10 bg-blue-500/[0.04] px-5 py-3.5">
            <div className="flex items-center gap-3">
              <svg className="h-4 w-4 shrink-0 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
              <p className="text-[13px] text-white/55"><span className="font-semibold text-blue-400">Carry-forward:</span> Starting capital <span className="font-semibold text-white/75">{CURRENCY_FORMATTER.format(finance.initialCapital)}</span> (Q{game.currentQuarter - 1} ending cash), brand awareness <span className="font-semibold text-white/75">{marketing.brandAwareness}%</span>.</p>
            </div>
          </div>
        )}
      </div>
      <div className="scroll-reveal mb-8">
        <MarketConditionsPanel marketState={marketState} />
      </div>
      <div className="scroll-reveal mb-8"><SimulationControls config={config} status={status} onConfigChange={setConfig} onRun={handleRun} onReset={handleReset} /></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="scroll-reveal delay-1"><MarketingForm values={marketing} onChange={setMarketing} /></div>
        <div className="scroll-reveal delay-2"><OperationsForm values={operations} onChange={setOperations} /></div>
        <div className="scroll-reveal delay-3"><PersonnelForm values={personnel} onChange={setPersonnel} /></div>
        <div className="scroll-reveal delay-4"><FinanceForm values={finance} onChange={setFinance} /></div>
      </div>
      {preview && (
        <div className="scroll-reveal mt-8">
          <GlassCard className="relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent" />
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 ring-1 ring-emerald-500/10"><svg className="h-4 w-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" /></svg></div>
              <SectionHeader title={`Q${game.currentQuarter} Live Preview`} subtitle="Projected results update in real time." className="mb-0" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Projected Revenue", value: CURRENCY_FORMATTER.format(preview.summary.totalRevenue), color: "text-cyan-400" },
                { label: "Projected Profit", value: CURRENCY_FORMATTER.format(preview.summary.totalProfit), color: preview.summary.totalProfit >= 0 ? "text-emerald-400" : "text-red-400" },
                { label: "Share Price", value: `$${preview.summary.sharePrice.toFixed(2)}`, color: "text-cyan-400" },
                { label: "ROI", value: `${preview.summary.roi.toFixed(1)}%`, color: preview.summary.roi >= 0 ? "text-emerald-400" : "text-red-400" },
                { label: "Market Share", value: `${preview.summary.avgMarketShare}%`, color: "text-blue-400" },
                { label: "ESG Score", value: `${preview.summary.esgScore}/100`, color: preview.summary.esgScore >= 65 ? "text-emerald-400" : "text-amber-400" },
                { label: "Risk Index", value: `${preview.summary.riskIndex}/100`, color: preview.summary.riskIndex <= 35 ? "text-emerald-400" : preview.summary.riskIndex <= 60 ? "text-amber-400" : "text-red-400" },
                { label: "Break-Even", value: preview.summary.breakEvenMonth !== null ? `Month ${preview.summary.breakEvenMonth}` : "N/A", color: preview.summary.breakEvenMonth !== null ? "text-emerald-400" : "text-white/40" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-white/[0.04] bg-white/[0.02] px-4 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">{item.label}</p>
                  <p className={`mt-1 text-lg font-bold tracking-tight ${item.color}`}>{item.value}</p>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}
      <div className="run-quarter-bar fixed inset-x-0 bottom-0 z-50">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
        <div className="border-t border-white/[0.04] bg-[#0B0F19]/80 backdrop-blur-2xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8 lg:px-10">
            <div className="flex items-center gap-3">
              <span className={`h-2 w-2 rounded-full ${status === "complete" ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]" : status === "running" || status === "saving" ? "bg-amber-400 animate-pulse shadow-[0_0_6px_rgba(251,191,36,0.5)]" : status === "error" ? "bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.5)]" : "bg-white/20"}`} />
              <span className="hidden text-xs font-medium text-white/40 sm:inline">{status === "idle" ? `Ready - Q${game.currentQuarter} of ${game.totalQuarters}` : status === "running" ? "Processing..." : status === "saving" ? "Saving to cloud..." : status === "complete" ? "Quarter complete" : "Error occurred"}</span>
            </div>
            <button onClick={handleRun} disabled={status === "running" || status === "saving"} className="run-quarter-btn btn-glow group relative inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-8 py-3 text-sm font-semibold text-white shadow-xl shadow-cyan-500/15 transition-all duration-300 hover:shadow-cyan-500/25 hover:brightness-110 disabled:opacity-30 disabled:cursor-not-allowed">
              {status === "running" || status === "saving" ? (<><svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10" opacity={0.25} /><path d="M12 2a10 10 0 019.95 9" /></svg>{status === "saving" ? "Saving..." : "Running..."}</>) : (<><svg className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3" /></svg>Run Q{game.currentQuarter}</>)}
              <span className="absolute -inset-1 -z-10 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 opacity-20 blur-lg transition-opacity duration-300 group-hover:opacity-40" />
            </button>
          </div>
        </div>
      </div>

      {/* Reset Game Confirmation Modal */}
      <ConfirmModal
        open={showResetModal}
        title="Reset Game"
        message="Are you sure you want to reset this game? Your current progress will be archived and you'll start fresh from Quarter 1. This action cannot be undone."
        confirmLabel="Reset Game"
        variant="danger"
        onConfirm={handleResetConfirmed}
        onCancel={() => setShowResetModal(false)}
      />
    </div>
  );
}
