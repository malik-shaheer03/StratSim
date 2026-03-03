"use client";

import type { PersonnelInputs } from "@/lib/types";
import GlassCard from "@/components/ui/GlassCard";
import GlassInput from "@/components/ui/GlassInput";
import SectionHeader from "@/components/ui/SectionHeader";

/* ── Section Icon ──────────────────────────────────────── */

function PersonnelIcon() {
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 ring-1 ring-emerald-500/10">
      <svg className="h-4.5 w-4.5 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
      </svg>
    </div>
  );
}

/* ── Component ─────────────────────────────────────────── */

interface PersonnelFormProps {
  values: PersonnelInputs;
  onChange: (values: PersonnelInputs) => void;
}

export default function PersonnelForm({ values, onChange }: PersonnelFormProps) {
  const update = (field: keyof PersonnelInputs, raw: string) => {
    const parsed = Number(raw);
    if (isNaN(parsed)) return;
    const percentFields: (keyof PersonnelInputs)[] = ["employeeSatisfaction", "turnoverRate"];
    const clamped = percentFields.includes(field)
      ? Math.min(100, Math.max(0, parsed))
      : Math.max(0, parsed);
    onChange({ ...values, [field]: clamped });
  };

  return (
    <GlassCard className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent" />

      <div className="flex items-start gap-4 mb-6">
        <PersonnelIcon />
        <SectionHeader
          title="Personnel"
          subtitle="Manage hiring, training budgets, and employee wages."
          className="mb-0"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <GlassInput
          label="Hiring (Headcount)"
          type="number"
          min={0}
          value={values.headcount}
          onChange={(e) => update("headcount", e.target.value)}
          helperText="Total number of employees"
        />
        <GlassInput
          label="Wages ($/year per employee)"
          type="number"
          min={0}
          value={values.avgSalary}
          onChange={(e) => update("avgSalary", e.target.value)}
          helperText="Average annual salary"
        />
        <GlassInput
          label="Training Budget ($/mo)"
          type="number"
          min={0}
          value={values.trainingBudget}
          onChange={(e) => update("trainingBudget", e.target.value)}
          helperText="Monthly development & upskilling spend"
        />
        <GlassInput
          label="Employee Satisfaction (0-100)"
          type="number"
          min={0}
          max={100}
          value={values.employeeSatisfaction}
          onChange={(e) => update("employeeSatisfaction", e.target.value)}
          helperText="Staff morale & engagement index"
        />
        <GlassInput
          label="Turnover Rate (%)"
          type="number"
          min={0}
          max={100}
          value={values.turnoverRate}
          onChange={(e) => update("turnoverRate", e.target.value)}
          helperText="Annual employee churn percentage"
          className="sm:col-span-2"
        />
      </div>
    </GlassCard>
  );
}
