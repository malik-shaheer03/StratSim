/* ──────────────────────────────────────────────────────────
 *  singlePlayerEngine.ts — Single-player simulation engine
 *
 *  Extracted from the original simulationEngine.ts for clean
 *  architectural separation. Pure logic — no React imports.
 * ────────────────────────────────────────────────────────── */

import type {
  SimulationInputs,
  SimulationConfig,
  PeriodResult,
  SimulationResult,
  SimulationSummary,
} from "../types";

import {
  estimateDemand,
  calculateRevenue,
  calculateTotalMonthlyCosts,
  calculateProductivity,
  calculateCustomerSatisfaction,
  calculateBrandValue,
  calculateMarketShare,
  calculateSharePrice,
  calculateEsgScore,
  calculateRiskIndex,
} from "../calculations";

// ── Public API ────────────────────────────────────────────

/** Run a full single-player simulation and return period-by-period results + summary. */
export function runSimulation(
  inputs: SimulationInputs,
  config: SimulationConfig
): SimulationResult {
  const periods = simulatePeriods(inputs, config);
  const summary = buildSummary(periods, inputs, config);
  return { periods, summary };
}

// ── Internal Helpers ──────────────────────────────────────

function simulatePeriods(
  inputs: SimulationInputs,
  config: SimulationConfig
): PeriodResult[] {
  const { marketing, operations, personnel, finance } = inputs;
  const periods: PeriodResult[] = [];
  let cumulativeCash = finance.initialCapital;
  let previousBrand = marketing.brandAwareness;

  for (let m = 1; m <= config.months; m++) {
    // 1. Estimate demand & cap by production capacity
    const rawDemand = estimateDemand(marketing, config, m);
    const unitsSold = Math.min(rawDemand, operations.productionCapacity);

    // 2. Financials
    const revenue = calculateRevenue(unitsSold, finance.pricePerUnit);
    const costs = calculateTotalMonthlyCosts(unitsSold, marketing, operations, personnel, finance);
    const profit = revenue - costs;
    const cashFlow = profit; // simplified: cash flow ≈ profit
    cumulativeCash += cashFlow;

    // 3. KPI indexes
    const employeeProductivity = calculateProductivity(personnel, operations);
    const customerSatisfaction = calculateCustomerSatisfaction(operations, personnel);
    const brandValue = calculateBrandValue(marketing, customerSatisfaction, previousBrand, m);
    const marketShare = calculateMarketShare(unitsSold, marketing.targetMarketSize, config.competitorStrength);

    previousBrand = brandValue;

    periods.push({
      month: m,
      revenue,
      costs,
      profit,
      cashFlow,
      cumulativeCash,
      unitsSold,
      marketShare,
      customerSatisfaction,
      employeeProductivity,
      brandValue,
    });
  }

  return periods;
}

function buildSummary(
  periods: PeriodResult[],
  inputs: SimulationInputs,
  config: SimulationConfig
): SimulationSummary {
  const totalRevenue = periods.reduce((s, p) => s + p.revenue, 0);
  const totalCosts = periods.reduce((s, p) => s + p.costs, 0);
  const totalProfit = totalRevenue - totalCosts;
  const avgMarketShare =
    periods.reduce((s, p) => s + p.marketShare, 0) / periods.length;
  const avgCustomerSatisfaction =
    periods.reduce((s, p) => s + p.customerSatisfaction, 0) / periods.length;
  const finalCashPosition = periods[periods.length - 1]?.cumulativeCash ?? 0;

  const totalInvestment =
    inputs.finance.initialCapital +
    inputs.marketing.adSpend * periods.length +
    inputs.marketing.socialMediaBudget * periods.length +
    inputs.marketing.contentMarketing * periods.length;

  const roi = totalInvestment > 0 ? (totalProfit / totalInvestment) * 100 : 0;

  // Break-even month: first month where cumulative cash exceeds initial capital
  const breakEvenMonth =
    periods.find((p) => p.cumulativeCash > inputs.finance.initialCapital)?.month ?? null;

  // Peak revenue
  const peakPeriod = periods.reduce(
    (best, p) => (p.revenue > best.revenue ? p : best),
    periods[0]
  );

  // Derived aggregate metrics
  const lastPeriod = periods[periods.length - 1];
  const sharePrice = calculateSharePrice(totalProfit, totalRevenue, avgMarketShare);
  const esgScore = calculateEsgScore(
    avgCustomerSatisfaction,
    lastPeriod.employeeProductivity,
    inputs.operations.qualityScore
  );
  const riskIndex = calculateRiskIndex(
    inputs.finance.debtLevel,
    inputs.finance.initialCapital,
    config.marketVolatility,
    config.competitorStrength
  );

  return {
    totalRevenue,
    totalCosts,
    totalProfit,
    avgMarketShare: Math.round(avgMarketShare * 100) / 100,
    avgCustomerSatisfaction: Math.round(avgCustomerSatisfaction),
    finalCashPosition,
    roi: Math.round(roi * 100) / 100,
    breakEvenMonth,
    peakRevenue: peakPeriod.revenue,
    peakRevenueMonth: peakPeriod.month,
    sharePrice,
    esgScore,
    riskIndex,
  };
}
