/* ──────────────────────────────────────────────────────────
 *  constants.ts — App-wide default values & configuration
 * ────────────────────────────────────────────────────────── */

import type {
  MarketingInputs,
  OperationsInputs,
  PersonnelInputs,
  FinanceInputs,
  SimulationConfig,
  NavItem,
} from "./types";

// ── Default Simulation Inputs ─────────────────────────────

export const DEFAULT_MARKETING: MarketingInputs = {
  adSpend: 15_000,
  socialMediaBudget: 5_000,
  contentMarketing: 3_000,
  brandAwareness: 30,
  targetMarketSize: 100_000,
};

export const DEFAULT_OPERATIONS: OperationsInputs = {
  productionCapacity: 5_000,
  qualityScore: 75,
  supplyChainEfficiency: 70,
  automationLevel: 40,
  inventoryTurnover: 6,
};

export const DEFAULT_PERSONNEL: PersonnelInputs = {
  headcount: 50,
  avgSalary: 60_000,
  trainingBudget: 2_000,
  employeeSatisfaction: 65,
  turnoverRate: 15,
};

export const DEFAULT_FINANCE: FinanceInputs = {
  initialCapital: 500_000,
  monthlyFixedCosts: 80_000,
  pricePerUnit: 120,
  costPerUnit: 45,
  debtLevel: 200_000,
  interestRate: 6,
};

export const DEFAULT_CONFIG: SimulationConfig = {
  months: 12,
  marketVolatility: 30,
  competitorStrength: 50,
  economicCondition: "stable",
};

// ── Navigation Items ──────────────────────────────────────

export const NAV_ITEMS: NavItem[] = [
  { label: "Home",       href: "/",           icon: "home",       description: "Landing page" },
  { label: "Overview",   href: "/dashboard",  icon: "dashboard",  description: "KPI overview" },
  { label: "Simulation", href: "/simulation", icon: "simulation", description: "Run scenarios" },
  { label: "Results",    href: "/results",    icon: "results",    description: "Analysis & reports" },
  { label: "History",    href: "/history",    icon: "history",    description: "Past games" },
  { label: "Lobby",      href: "/lobby",      icon: "lobby",      description: "Multiplayer games" },
];

// ── Formatting Helpers ────────────────────────────────────

export const CURRENCY_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export const PERCENT_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export const NUMBER_FORMATTER = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});
