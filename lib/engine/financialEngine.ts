/* ──────────────────────────────────────────────────────────
 *  financialEngine.ts — Pure deterministic financial math
 *
 *  Every function in this module is a pure function:
 *    • No side effects
 *    • No Firestore / React / DOM imports
 *    • Deterministic: same inputs → same outputs
 *    • Division-safe: handles zero denominators gracefully
 *
 *  These formulas are the authoritative source for all
 *  financial computations in the StratSim platform.
 * ────────────────────────────────────────────────────────── */

// ═══════════════════════════════════════════════════════════
//  REVENUE
// ═══════════════════════════════════════════════════════════

/**
 * Revenue = unitsSold × pricePerUnit
 *
 * Both inputs must be non-negative. If either is ≤ 0 the
 * result is clamped to 0 — a business cannot earn negative
 * top-line revenue from normal operations.
 */
export function calculateRevenue(
  unitsSold: number,
  pricePerUnit: number
): number {
  if (unitsSold < 0 || pricePerUnit < 0) return 0;
  return unitsSold * pricePerUnit;
}

// ═══════════════════════════════════════════════════════════
//  COSTS
// ═══════════════════════════════════════════════════════════

export interface CostInputs {
  /** Units produced / sold in the period. */
  unitsSold: number;
  /** Variable cost per unit (COGS). */
  costPerUnit: number;
  /** Monthly fixed costs (rent, utilities, SaaS, etc.). */
  fixedCosts: number;
  /** Total marketing spend for the period. */
  marketingSpend: number;
  /** Monthly personnel cost (salaries + benefits). */
  personnelCost: number;
  /** Monthly debt-service payment (interest). */
  debtService: number;
}

/**
 * Total Costs = variableCosts + fixedCosts + marketingSpend
 *             + personnelCost + debtService
 *
 * Every component is clamped ≥ 0 individually to prevent
 * accidental negative cost offsets.
 */
export function calculateCosts(inputs: CostInputs): number {
  const variableCosts = Math.max(0, inputs.unitsSold) * Math.max(0, inputs.costPerUnit);
  const fixed = Math.max(0, inputs.fixedCosts);
  const marketing = Math.max(0, inputs.marketingSpend);
  const personnel = Math.max(0, inputs.personnelCost);
  const debt = Math.max(0, inputs.debtService);

  return variableCosts + fixed + marketing + personnel + debt;
}

// ═══════════════════════════════════════════════════════════
//  NET PROFIT
// ═══════════════════════════════════════════════════════════

/**
 * Net Profit = Revenue − Total Costs
 *
 * Can be negative (a loss). This is intentional — losses are
 * a valid simulation outcome.
 */
export function calculateNetProfit(
  revenue: number,
  totalCosts: number
): number {
  return revenue - totalCosts;
}

// ═══════════════════════════════════════════════════════════
//  MARKET SHARE
// ═══════════════════════════════════════════════════════════

/**
 * Market Share = (unitsSold / totalMarketDemand) × 100
 *
 * Division-safe: returns 0 when totalMarketDemand ≤ 0.
 * Clamped to [0, 100].
 */
export function calculateMarketShare(
  unitsSold: number,
  totalMarketDemand: number
): number {
  if (totalMarketDemand <= 0) return 0;
  if (unitsSold <= 0) return 0;
  const raw = (unitsSold / totalMarketDemand) * 100;
  return Math.min(100, Math.round(raw * 100) / 100);
}

// ═══════════════════════════════════════════════════════════
//  GROWTH RATE
// ═══════════════════════════════════════════════════════════

/**
 * Growth Rate = ((current − previous) / |previous|) × 100
 *
 * Division-safe: returns 0 when previous is 0.
 * Uses absolute value of previous to handle negative-to-positive
 * transitions correctly (e.g. share price recovery).
 */
export function calculateGrowthRate(
  previousValue: number,
  currentValue: number
): number {
  if (previousValue === 0) return 0;
  return Math.round(((currentValue - previousValue) / Math.abs(previousValue)) * 100 * 100) / 100;
}

// ═══════════════════════════════════════════════════════════
//  PROFIT MARGIN
// ═══════════════════════════════════════════════════════════

/**
 * Profit Margin = (netProfit / revenue) × 100
 *
 * Division-safe: returns 0 when revenue is 0.
 * Can be negative (operating at a loss).
 */
export function calculateProfitMargin(
  netProfit: number,
  revenue: number
): number {
  if (revenue === 0) return 0;
  return Math.round((netProfit / revenue) * 100 * 100) / 100;
}

// ═══════════════════════════════════════════════════════════
//  RETURN ON INVESTMENT (ROI)
// ═══════════════════════════════════════════════════════════

/**
 * ROI = (netProfit / initialInvestment) × 100
 *
 * Division-safe: returns 0 when initialInvestment ≤ 0.
 */
export function calculateROI(
  netProfit: number,
  initialInvestment: number
): number {
  if (initialInvestment <= 0) return 0;
  return Math.round((netProfit / initialInvestment) * 100 * 100) / 100;
}

// ═══════════════════════════════════════════════════════════
//  DEBT SERVICE
// ═══════════════════════════════════════════════════════════

/**
 * Monthly Debt Service = (debtLevel × annualInterestRate%) / 12
 *
 * annualInterestRate is in percentage points (e.g. 8 = 8%).
 * Returns 0 if either input is ≤ 0.
 */
export function calculateDebtService(
  debtLevel: number,
  annualInterestRate: number
): number {
  if (debtLevel <= 0 || annualInterestRate <= 0) return 0;
  return (debtLevel * (annualInterestRate / 100)) / 12;
}

// ═══════════════════════════════════════════════════════════
//  BREAK-EVEN ANALYSIS
// ═══════════════════════════════════════════════════════════

/**
 * Break-Even Units = fixedCosts / (pricePerUnit − costPerUnit)
 *
 * Division-safe: returns null when margin per unit ≤ 0
 * (impossible to break even if selling below cost).
 */
export function calculateBreakEvenUnits(
  fixedCosts: number,
  pricePerUnit: number,
  costPerUnit: number
): number | null {
  const marginPerUnit = pricePerUnit - costPerUnit;
  if (marginPerUnit <= 0) return null;
  return Math.ceil(fixedCosts / marginPerUnit);
}
