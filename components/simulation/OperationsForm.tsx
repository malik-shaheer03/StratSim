"use client";

import type { OperationsInputs } from "@/lib/types";
import GlassCard from "@/components/ui/GlassCard";
import GlassInput from "@/components/ui/GlassInput";
import SectionHeader from "@/components/ui/SectionHeader";

/* ── Section Icon ──────────────────────────────────────── */

function OperationsIcon() {
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/15 to-blue-500/5 ring-1 ring-blue-500/10">
      <svg className="h-4.5 w-4.5 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    </div>
  );
}

/* ── Component ─────────────────────────────────────────── */

interface OperationsFormProps {
  values: OperationsInputs;
  onChange: (values: OperationsInputs) => void;
}

export default function OperationsForm({ values, onChange }: OperationsFormProps) {
  const update = (field: keyof OperationsInputs, raw: string) => {
    const parsed = Number(raw);
    if (isNaN(parsed)) return;
    const scoredFields: (keyof OperationsInputs)[] = ["qualityScore", "supplyChainEfficiency", "automationLevel"];
    const clamped = scoredFields.includes(field)
      ? Math.min(100, Math.max(0, parsed))
      : Math.max(0, parsed);
    onChange({ ...values, [field]: clamped });
  };

  return (
    <GlassCard className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/30 to-transparent" />

      <div className="flex items-start gap-4 mb-6">
        <OperationsIcon />
        <SectionHeader
          title="Operations"
          subtitle="Control production volume, capacity, and inventory management."
          className="mb-0"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <GlassInput
          label="Production Volume (units/mo)"
          type="number"
          min={0}
          value={values.productionCapacity}
          onChange={(e) => update("productionCapacity", e.target.value)}
          helperText="Target monthly production output"
        />
        <GlassInput
          label="Quality Score (0-100)"
          type="number"
          min={0}
          max={100}
          value={values.qualityScore}
          onChange={(e) => update("qualityScore", e.target.value)}
          helperText="Product quality control index"
        />
        <GlassInput
          label="Supply Chain Capacity (0-100)"
          type="number"
          min={0}
          max={100}
          value={values.supplyChainEfficiency}
          onChange={(e) => update("supplyChainEfficiency", e.target.value)}
          helperText="Logistics reliability & throughput"
        />
        <GlassInput
          label="Automation Level (0-100)"
          type="number"
          min={0}
          max={100}
          value={values.automationLevel}
          onChange={(e) => update("automationLevel", e.target.value)}
          helperText="Degree of process automation"
        />
        <GlassInput
          label="Inventory Turnover Ratio"
          type="number"
          min={0}
          step={0.1}
          value={values.inventoryTurnover}
          onChange={(e) => update("inventoryTurnover", e.target.value)}
          helperText="Inventory sold & replaced per period"
          className="sm:col-span-2"
        />
      </div>
    </GlassCard>
  );
}
