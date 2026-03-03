"use client";

import type { FinanceInputs } from "@/lib/types";
import GlassCard from "@/components/ui/GlassCard";
import GlassInput from "@/components/ui/GlassInput";
import SectionHeader from "@/components/ui/SectionHeader";

/* ── Section Icon ──────────────────────────────────────── */

function FinanceIcon() {
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/15 to-blue-500/10 ring-1 ring-cyan-500/10">
      <svg className="h-4.5 w-4.5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="14" rx="2" />
        <path d="M16 3H8l-2 4h12l-2-4z" />
        <circle cx="12" cy="14" r="3" />
      </svg>
    </div>
  );
}

/* ── Component ─────────────────────────────────────────── */

interface FinanceFormProps {
  values: FinanceInputs;
  onChange: (values: FinanceInputs) => void;
}

export default function FinanceForm({ values, onChange }: FinanceFormProps) {
  const update = (field: keyof FinanceInputs, raw: string) => {
    const parsed = Number(raw);
    if (isNaN(parsed)) return;
    const clamped = field === "interestRate"
      ? Math.min(100, Math.max(0, parsed))
      : Math.max(0, parsed);
    onChange({ ...values, [field]: clamped });
  };

  return (
    <GlassCard className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <div className="flex items-start gap-4 mb-6">
        <FinanceIcon />
        <SectionHeader
          title="Finance"
          subtitle="Configure dividends, debt structure, and equity position."
          className="mb-0"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <GlassInput
          label="Dividend / Initial Capital ($)"
          type="number"
          min={0}
          value={values.initialCapital}
          onChange={(e) => update("initialCapital", e.target.value)}
          helperText="Starting cash position & payout pool"
        />
        <GlassInput
          label="Monthly Fixed Costs ($)"
          type="number"
          min={0}
          value={values.monthlyFixedCosts}
          onChange={(e) => update("monthlyFixedCosts", e.target.value)}
          helperText="Rent, utilities, insurance"
        />
        <GlassInput
          label="Price Per Unit ($)"
          type="number"
          min={0}
          value={values.pricePerUnit}
          onChange={(e) => update("pricePerUnit", e.target.value)}
          helperText="Revenue per unit sold"
        />
        <GlassInput
          label="Cost Per Unit ($)"
          type="number"
          min={0}
          value={values.costPerUnit}
          onChange={(e) => update("costPerUnit", e.target.value)}
          helperText="COGS per unit (equity efficiency)"
        />
        <GlassInput
          label="Debt Level ($)"
          type="number"
          min={0}
          value={values.debtLevel}
          onChange={(e) => update("debtLevel", e.target.value)}
          helperText="Outstanding loans & liabilities"
        />
        <GlassInput
          label="Interest Rate (%)"
          type="number"
          min={0}
          step={0.1}
          value={values.interestRate}
          onChange={(e) => update("interestRate", e.target.value)}
          helperText="Annual rate on debt"
        />
      </div>
    </GlassCard>
  );
}
