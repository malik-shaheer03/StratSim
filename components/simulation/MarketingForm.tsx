"use client";

import type { MarketingInputs } from "@/lib/types";
import GlassCard from "@/components/ui/GlassCard";
import GlassInput from "@/components/ui/GlassInput";
import SectionHeader from "@/components/ui/SectionHeader";

/* ── Section Icon ──────────────────────────────────────── */

function MarketingIcon() {
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/15 to-cyan-500/5 ring-1 ring-cyan-500/10">
      <svg className="h-4.5 w-4.5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
      </svg>
    </div>
  );
}

/* ── Component ─────────────────────────────────────────── */

interface MarketingFormProps {
  values: MarketingInputs;
  onChange: (values: MarketingInputs) => void;
}

export default function MarketingForm({ values, onChange }: MarketingFormProps) {
  const update = (field: keyof MarketingInputs, raw: string) => {
    const parsed = Number(raw);
    if (isNaN(parsed)) return;
    const clamped = field === "brandAwareness"
      ? Math.min(100, Math.max(0, parsed))
      : Math.max(0, parsed);
    onChange({ ...values, [field]: clamped });
  };

  return (
    <GlassCard className="relative overflow-hidden">
      {/* Top accent line */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />

      <div className="flex items-start gap-4 mb-6">
        <MarketingIcon />
        <SectionHeader
          title="Marketing Decisions"
          subtitle="Set pricing, budget allocation, and product investment."
          className="mb-0"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <GlassInput
          label="Price Per Unit ($)"
          type="number"
          min={0}
          step={1}
          value={values.adSpend}
          onChange={(e) => update("adSpend", e.target.value)}
          helperText="Unit selling price → drives ad-based demand"
        />
        <GlassInput
          label="Marketing Budget ($/mo)"
          type="number"
          min={0}
          value={values.socialMediaBudget}
          onChange={(e) => update("socialMediaBudget", e.target.value)}
          helperText="Total monthly marketing spend"
        />
        <GlassInput
          label="Product Investment ($/mo)"
          type="number"
          min={0}
          value={values.contentMarketing}
          onChange={(e) => update("contentMarketing", e.target.value)}
          helperText="R&D, packaging, and product innovation"
        />
        <GlassInput
          label="Brand Awareness (0-100)"
          type="number"
          min={0}
          max={100}
          value={values.brandAwareness}
          onChange={(e) => update("brandAwareness", e.target.value)}
          helperText="Current brand recognition index"
        />
        <GlassInput
          label="Target Market Size"
          type="number"
          min={0}
          value={values.targetMarketSize}
          onChange={(e) => update("targetMarketSize", e.target.value)}
          helperText="Total addressable market (units)"
          className="sm:col-span-2"
        />
      </div>
    </GlassCard>
  );
}
