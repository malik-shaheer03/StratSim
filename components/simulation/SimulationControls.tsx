"use client";

import { useState, useRef, useEffect } from "react";
import type { SimulationConfig, SimulationStatus } from "@/lib/types";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import GlassInput from "@/components/ui/GlassInput";
import SectionHeader from "@/components/ui/SectionHeader";

/* ── Section Icon ──────────────────────────────────────── */

function ControlsIcon() {
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-white/[0.08] to-white/[0.02] ring-1 ring-white/[0.08]">
      <svg className="h-4.5 w-4.5 text-white/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v1m0 16v1m8.66-13.66l-.71.71M4.05 19.95l-.71.71M21 12h-1M4 12H3m16.66 7.66l-.71-.71M4.05 4.05l-.71-.71" />
        <circle cx="12" cy="12" r="4" />
      </svg>
    </div>
  );
}

/* ── Component ─────────────────────────────────────────── */

interface SimulationControlsProps {
  config: SimulationConfig;
  status: SimulationStatus;
  onConfigChange: (config: SimulationConfig) => void;
  onRun: () => void;
  onReset: () => void;
}

export default function SimulationControls({
  config,
  status,
  onConfigChange,
  onRun,
  onReset,
}: SimulationControlsProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  /* Close on outside click */
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const economicOptions: { value: SimulationConfig["economicCondition"]; label: string }[] = [
    { value: "boom", label: "Boom" },
    { value: "stable", label: "Stable" },
    { value: "recession", label: "Recession" },
  ];

  const updateConfig = (field: keyof SimulationConfig, raw: string) => {
    if (field === "economicCondition") {
      onConfigChange({ ...config, [field]: raw as SimulationConfig["economicCondition"] });
    } else {
      const parsed = Number(raw);
      if (isNaN(parsed)) return;
      let clamped = Math.max(0, parsed);
      if (field === "months") clamped = Math.min(60, Math.max(1, clamped));
      if (field === "marketVolatility" || field === "competitorStrength") clamped = Math.min(100, clamped);
      onConfigChange({ ...config, [field]: clamped });
    }
  };

  return (
    <GlassCard className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <div className="flex items-start gap-4 mb-6">
        <ControlsIcon />
        <SectionHeader
          title="Simulation Controls"
          subtitle="Configure market environment and run parameters."
          className="mb-0"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <GlassInput
          label="Simulation Period (months)"
          type="number"
          min={1}
          max={60}
          value={config.months}
          onChange={(e) => updateConfig("months", e.target.value)}
        />
        <GlassInput
          label="Market Volatility (0-100)"
          type="number"
          min={0}
          max={100}
          value={config.marketVolatility}
          onChange={(e) => updateConfig("marketVolatility", e.target.value)}
        />
        <GlassInput
          label="Competitor Strength (0-100)"
          type="number"
          min={0}
          max={100}
          value={config.competitorStrength}
          onChange={(e) => updateConfig("competitorStrength", e.target.value)}
        />

        {/* Economic Condition Dropdown */}
        <div className="flex flex-col gap-1.5" ref={dropdownRef}>
          <label className="text-xs font-medium text-white/40 tracking-wide">
            Economic Condition
          </label>
          <div className="relative">
            {/* Trigger button */}
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className={`flex w-full items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm text-white/90 backdrop-blur-xl transition-all duration-300 focus:outline-none ${
                dropdownOpen
                  ? "border-cyan-500/40 ring-1 ring-cyan-500/20 shadow-[0_0_16px_rgba(6,182,212,0.1)]"
                  : "border-white/[0.08] bg-white/[0.03] hover:border-white/[0.15]"
              }`}
            >
              <span className="flex-1 text-left capitalize">
                {config.economicCondition}
              </span>
              {/* Arrow on the right */}
              <svg
                className={`h-3 w-3 text-white/40 transition-transform duration-300 ${dropdownOpen ? "rotate-180" : "rotate-0"}`}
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

            {/* Options panel */}
            <div
              className={`absolute left-0 right-0 top-full z-50 mt-1.5 origin-top rounded-xl border border-white/[0.08] bg-[#0F1420]/95 p-1 shadow-2xl backdrop-blur-2xl transition-all duration-200 ${
                dropdownOpen
                  ? "scale-y-100 opacity-100 pointer-events-auto"
                  : "scale-y-90 opacity-0 pointer-events-none"
              }`}
            >
              {economicOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    updateConfig("economicCondition", opt.value);
                    setDropdownOpen(false);
                  }}
                  className={`flex w-full items-center rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${
                    config.economicCondition === opt.value
                      ? "bg-cyan-500/[0.1] text-cyan-400"
                      : "text-white/60 hover:bg-white/[0.05] hover:text-white/90"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-6 flex items-center gap-3">
        <GlassButton
          variant="primary"
          size="md"
          onClick={onRun}
          disabled={status === "running"}
        >
          {status === "running" ? (
            <>
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M12 2v4m0 12v4m10-10h-4M6 12H2m15.07-5.07l-2.83 2.83M9.76 14.24l-2.83 2.83m11.14 0l-2.83-2.83M9.76 9.76L6.93 6.93" />
              </svg>
              Running…
            </>
          ) : (
            <>
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              Run Simulation
            </>
          )}
        </GlassButton>

        <GlassButton variant="secondary" size="md" onClick={onReset}>
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 4v6h6M23 20v-6h-6" />
            <path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15" />
          </svg>
          Reset
        </GlassButton>

        {/* Status indicator */}
        <div className="ml-auto flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              status === "complete"
                ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]"
                : status === "running"
                  ? "bg-amber-400 animate-pulse shadow-[0_0_6px_rgba(251,191,36,0.5)]"
                  : status === "error"
                    ? "bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.5)]"
                    : "bg-white/20"
            }`}
          />
          <span className="text-xs font-medium text-white/30">
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        </div>
      </div>
    </GlassCard>
  );
}
