/* ──────────────────────────────────────────────────────────
 *  calculations.ts — Pure business-logic calculation helpers
 *  No React / UI imports allowed in this file.
 * ────────────────────────────────────────────────────────── */

import type {
  MarketingInputs,
  OperationsInputs,
  PersonnelInputs,
  FinanceInputs,
  SimulationConfig,
} from "./types";

// ── Demand Estimation ─────────────────────────────────────

/** Estimate unit demand for a given month based on marketing & market conditions. */
export function estimateDemand(
  marketing: MarketingInputs,
  config: SimulationConfig,
  month: number
): number {
  const totalMarketingSpend =
    marketing.adSpend + marketing.socialMediaBudget + marketing.contentMarketing;

  // Base conversion: every $10 in marketing → ~1 potential customer
  const baseLeads = totalMarketingSpend / 10;

  // Brand awareness multiplier (0.5 – 1.5)
  const brandMultiplier = 0.5 + marketing.brandAwareness / 100;

  // Market saturation dampener over time
  const saturationFactor = 1 / (1 + month * 0.02);

  // Economic condition modifier
  const econModifier = econMultiplier(config.economicCondition);

  // Competitor pressure (higher competitor strength → less demand)
  const competitorFactor = 1 - config.competitorStrength / 200;

  // Volatility noise (deterministic for reproducibility using month as seed)
  const noise = 1 + (seededRandom(month) - 0.5) * (config.marketVolatility / 100);

  return Math.max(
    0,
    Math.round(baseLeads * brandMultiplier * saturationFactor * econModifier * competitorFactor * noise)
  );
}

// ── Revenue & Cost Projections ────────────────────────────

export function calculateRevenue(unitsSold: number, pricePerUnit: number): number {
  return unitsSold * pricePerUnit;
}

export function calculateVariableCosts(unitsSold: number, costPerUnit: number): number {
  return unitsSold * costPerUnit;
}

export function calculatePersonnelCosts(personnel: PersonnelInputs): number {
  const monthlySalary = (personnel.headcount * personnel.avgSalary) / 12;
  const trainingCost = personnel.trainingBudget;
  // High turnover adds 15% recruitment overhead per point above 10%
  const turnoverOverhead = Math.max(0, personnel.turnoverRate - 10) * 0.0015 * monthlySalary;
  return monthlySalary + trainingCost + turnoverOverhead;
}

export function calculateMarketingCosts(marketing: MarketingInputs): number {
  return marketing.adSpend + marketing.socialMediaBudget + marketing.contentMarketing;
}

export function calculateDebtService(finance: FinanceInputs): number {
  return (finance.debtLevel * (finance.interestRate / 100)) / 12;
}

export function calculateTotalMonthlyCosts(
  unitsSold: number,
  marketing: MarketingInputs,
  operations: OperationsInputs,
  personnel: PersonnelInputs,
  finance: FinanceInputs
): number {
  const variable = calculateVariableCosts(unitsSold, finance.costPerUnit);
  const marketingCost = calculateMarketingCosts(marketing);
  const personnelCost = calculatePersonnelCosts(personnel);
  const fixed = finance.monthlyFixedCosts;
  const debt = calculateDebtService(finance);
  // Low automation increases ops overhead
  const opsOverhead = fixed * (1 - operations.automationLevel / 200);

  return variable + marketingCost + personnelCost + fixed + debt + opsOverhead;
}

// ── Efficiency & Satisfaction Indexes ─────────────────────

export function calculateProductivity(
  personnel: PersonnelInputs,
  operations: OperationsInputs
): number {
  const satisfactionFactor = personnel.employeeSatisfaction / 100;
  const trainingFactor = Math.min(1, personnel.trainingBudget / 5_000);
  const automationBoost = operations.automationLevel / 100;
  return Math.round((satisfactionFactor * 0.4 + trainingFactor * 0.3 + automationBoost * 0.3) * 100);
}

export function calculateCustomerSatisfaction(
  operations: OperationsInputs,
  personnel: PersonnelInputs
): number {
  const qualityWeight = operations.qualityScore * 0.5;
  const supplyWeight = operations.supplyChainEfficiency * 0.25;
  const staffWeight = personnel.employeeSatisfaction * 0.25;
  return Math.min(100, Math.round(qualityWeight + supplyWeight + staffWeight));
}

export function calculateBrandValue(
  marketing: MarketingInputs,
  customerSatisfaction: number,
  previousBrand: number,
  month: number
): number {
  const marketingImpact = (marketing.brandAwareness / 100) * 30;
  const satisfactionImpact = (customerSatisfaction / 100) * 40;
  const momentumImpact = previousBrand * 0.3;
  // Brand builds over time
  const timeBonus = Math.min(10, month * 0.5);
  return Math.min(100, Math.round(marketingImpact + satisfactionImpact + momentumImpact + timeBonus));
}

export function calculateMarketShare(
  unitsSold: number,
  targetMarketSize: number,
  competitorStrength: number
): number {
  if (targetMarketSize === 0) return 0;
  const rawShare = (unitsSold / targetMarketSize) * 100;
  const competitorDamper = 1 - competitorStrength / 200;
  return Math.min(100, Math.round(rawShare * competitorDamper * 100) / 100);
}

// ── Derived Aggregate Metrics ─────────────────────────────

/** Simplified share-price model based on profitability, revenue, and market position. */
export function calculateSharePrice(
  totalProfit: number,
  totalRevenue: number,
  avgMarketShare: number
): number {
  const base = 10;
  const earningsComponent = Math.max(0, totalProfit / 50_000);
  const revenueMultiple = (totalRevenue / 1_000_000) * 2;
  const marketPremium = avgMarketShare * 0.5;
  return Math.round((base + earningsComponent + revenueMultiple + marketPremium) * 100) / 100;
}

/** Composite ESG score: 40% customer satisfaction + 30% employee productivity + 30% quality. */
export function calculateEsgScore(
  customerSatisfaction: number,
  employeeProductivity: number,
  qualityScore: number
): number {
  return Math.min(
    100,
    Math.round(
      customerSatisfaction * 0.4 +
        employeeProductivity * 0.3 +
        qualityScore * 0.3
    )
  );
}

/** Risk composite: leverage ratio + market volatility + competitor pressure. */
export function calculateRiskIndex(
  debtLevel: number,
  initialCapital: number,
  marketVolatility: number,
  competitorStrength: number
): number {
  const leverageRisk = Math.min(40, (debtLevel / Math.max(1, initialCapital)) * 30);
  const volatilityRisk = marketVolatility * 0.3;
  const competitorRisk = competitorStrength * 0.2;
  return Math.min(100, Math.round(leverageRisk + volatilityRisk + competitorRisk));
}

// ── Helpers ───────────────────────────────────────────────

function econMultiplier(condition: "boom" | "stable" | "recession"): number {
  switch (condition) {
    case "boom":
      return 1.25;
    case "recession":
      return 0.7;
    default:
      return 1.0;
  }
}

/** Deterministic pseudo-random using a simple hash of the seed. */
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}

// ── Competitive Multiplayer Helpers ───────────────────────

/**
 * Calculate a player's competitive market share based on all players' units sold.
 * In a multiplayer game, market share is relative to all competitors.
 *
 *   PlayerMarketShare = PlayerUnitsSold / SumOfAllPlayersUnitsSold × 100
 */
export function calculateCompetitiveMarketShare(
  playerUnitsSold: number,
  allPlayersUnitsSold: number[]
): number {
  const totalUnits = allPlayersUnitsSold.reduce((sum, u) => sum + u, 0);
  if (totalUnits === 0) return 0;
  return Math.round((playerUnitsSold / totalUnits) * 100 * 100) / 100;
}

/**
 * Adjust a player's share price based on their competitive ranking.
 *
 * Ranking bonus:
 *   1st place → +15%
 *   2nd place → +5%
 *   Last place → −10%
 *   Others → proportional interpolation
 */
export function calculateRankedSharePrice(
  baseSharePrice: number,
  ranking: number,
  totalPlayers: number
): number {
  if (totalPlayers <= 1) return baseSharePrice;

  // Normalized position: 0 (best) to 1 (worst)
  const normalizedPosition = (ranking - 1) / (totalPlayers - 1);

  // Bonus curve: +15% for 1st, −10% for last, linear interpolation
  const bonusMultiplier = 1.15 - normalizedPosition * 0.25;

  return Math.round(baseSharePrice * bonusMultiplier * 100) / 100;
}

/**
 * Score a player's overall performance for competitive ranking.
 * Weighted composite of profit, market share, share price, ESG, and inverse risk.
 */
export function calculateCompetitiveScore(
  totalProfit: number,
  avgMarketShare: number,
  sharePrice: number,
  esgScore: number,
  riskIndex: number
): number {
  // Normalize each dimension to roughly 0-100 scale
  const profitScore = Math.max(0, Math.min(100, totalProfit / 10_000));
  const marketScore = avgMarketShare;
  const priceScore = Math.min(100, sharePrice * 2);
  const esg = esgScore;
  const riskInverse = 100 - riskIndex;

  // Weighted composite
  return Math.round(
    profitScore * 0.30 +
    marketScore * 0.25 +
    priceScore * 0.20 +
    esg * 0.15 +
    riskInverse * 0.10
  );
}
