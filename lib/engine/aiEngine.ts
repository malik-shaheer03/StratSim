/* ──────────────────────────────────────────────────────────
 *  aiEngine.ts — Strategic AI competitor decision engine
 *
 *  Every AI decision is DETERMINISTIC — driven entirely by:
 *    1. The AI's strategy profile (archetype weights)
 *    2. Last quarter's own performance
 *    3. Current market conditions (economic, competitor data)
 *
 *  No randomness. No Math.random(). A given state always
 *  produces the same output — reproducible & testable.
 *
 *  Pure logic — no React imports. Backend-integration ready.
 * ────────────────────────────────────────────────────────── */

import type {
  AIStrategyProfile,
  AIArchetype,
  AICompetitor,
  MarketConditions,
  SimulationInputs,
  QuarterData,
} from "../types";

// ═══════════════════════════════════════════════════════════
//  1. ARCHETYPE STRATEGY PROFILES
// ═══════════════════════════════════════════════════════════

const STRATEGY_PROFILES: Record<AIArchetype, AIStrategyProfile> = {
  /** Maximize revenue growth & market share — heavy spend, low prices. */
  "aggressive-growth": {
    aggressiveness: 85,
    pricingStrategy: "penetration",
    marketingFocus: 90,
    riskTolerance: 75,
    innovationFocus: 40,
  },
  /** Minimize costs & undercut on price — lean operations. */
  "cost-leader": {
    aggressiveness: 40,
    pricingStrategy: "penetration",
    marketingFocus: 35,
    riskTolerance: 30,
    innovationFocus: 50,
  },
  /** Invest in quality, employee welfare, brand — premium pricing. */
  "esg-innovator": {
    aggressiveness: 55,
    pricingStrategy: "premium",
    marketingFocus: 65,
    riskTolerance: 45,
    innovationFocus: 95,
  },
};

export function getStrategyProfile(archetype: AIArchetype): AIStrategyProfile {
  return { ...STRATEGY_PROFILES[archetype] };
}

// ═══════════════════════════════════════════════════════════
//  2. AI DECISION GENERATION
// ═══════════════════════════════════════════════════════════

/**
 * Generate a complete set of business decisions for an AI competitor.
 *
 * On Q1 (no previous data) the AI uses archetype-baseline decisions.
 * On Q2+ the AI reacts strategically to its own performance and
 * the competitive landscape.
 *
 * Every calculation is deterministic.
 */
export function generateAIDecisions(
  profile: AIStrategyProfile,
  previousQuarter: QuarterData | null,
  marketContext: MarketConditions
): SimulationInputs {
  // ── Q1 — cold start from archetype baselines ───────────
  if (!previousQuarter) {
    return buildBaselineDecisions(profile, marketContext);
  }

  // ── Q2+ — strategic reaction to performance ────────────
  return buildReactiveDecisions(profile, previousQuarter, marketContext);
}

// ═══════════════════════════════════════════════════════════
//  3. BASELINE DECISIONS (Q1 — no history)
// ═══════════════════════════════════════════════════════════

function buildBaselineDecisions(
  profile: AIStrategyProfile,
  ctx: MarketConditions
): SimulationInputs {
  const agg = profile.aggressiveness / 100;   // 0-1
  const mktFocus = profile.marketingFocus / 100;
  const innov = profile.innovationFocus / 100;
  const risk = profile.riskTolerance / 100;

  // Economic dampener/booster
  const econFactor = ctx.economicCondition === "boom" ? 1.15
    : ctx.economicCondition === "recession" ? 0.80 : 1.0;

  // ── Marketing ──────────────────────────────────────────
  const baseAdSpend = 15_000;
  const adSpend = Math.round(baseAdSpend * (0.6 + mktFocus * 0.8) * econFactor);
  const socialMediaBudget = Math.round(adSpend * (0.25 + mktFocus * 0.15));
  const contentMarketing = Math.round(adSpend * (0.15 + innov * 0.1));
  const brandAwareness = Math.round(25 + agg * 20 + mktFocus * 15);
  const targetMarketSize = ctx.totalMarketDemand;

  // ── Operations ─────────────────────────────────────────
  const productionCapacity = Math.round(4_000 + agg * 3_000);
  const qualityScore = Math.round(60 + innov * 30);
  const supplyChainEfficiency = Math.round(60 + innov * 20);
  const automationLevel = Math.round(30 + innov * 40);
  const inventoryTurnover = Math.round(5 + agg * 3);

  // ── Personnel ──────────────────────────────────────────
  const headcount = Math.round(40 + agg * 30);
  const avgSalary = Math.round(50_000 + innov * 20_000);
  const trainingBudget = Math.round(1_500 + innov * 3_500);
  const employeeSatisfaction = Math.round(55 + innov * 25);
  const turnoverRate = Math.round(20 - innov * 12);

  // ── Finance ────────────────────────────────────────────
  const pricePerUnit = profile.pricingStrategy === "premium" ? 150
    : profile.pricingStrategy === "penetration" ? 90
    : 120;
  const costPerUnit = Math.round(45 - innov * 10); // innovation lowers COGS
  const initialCapital = 500_000; // standard starting capital
  const monthlyFixedCosts = Math.round(70_000 + agg * 20_000);
  const debtLevel = Math.round(200_000 * risk);
  const interestRate = 6;

  return {
    marketing: { adSpend, socialMediaBudget, contentMarketing, brandAwareness: clamp(brandAwareness, 0, 100), targetMarketSize },
    operations: { productionCapacity, qualityScore: clamp(qualityScore, 0, 100), supplyChainEfficiency: clamp(supplyChainEfficiency, 0, 100), automationLevel: clamp(automationLevel, 0, 100), inventoryTurnover },
    personnel: { headcount, avgSalary, trainingBudget, employeeSatisfaction: clamp(employeeSatisfaction, 0, 100), turnoverRate: clamp(turnoverRate, 1, 100) },
    finance: { initialCapital, monthlyFixedCosts, pricePerUnit, costPerUnit: Math.max(10, costPerUnit), debtLevel: Math.max(0, debtLevel), interestRate },
  };
}

// ═══════════════════════════════════════════════════════════
//  4. REACTIVE DECISIONS (Q2+ — analyze & adapt)
// ═══════════════════════════════════════════════════════════

function buildReactiveDecisions(
  profile: AIStrategyProfile,
  prev: QuarterData,
  ctx: MarketConditions
): SimulationInputs {
  const prevInputs = prev.inputs;
  const prevSummary = prev.result.summary;
  const prevPeriods = prev.result.periods;
  const lastPeriod = prevPeriods[prevPeriods.length - 1];

  const agg = profile.aggressiveness / 100;
  const mktFocus = profile.marketingFocus / 100;
  const innov = profile.innovationFocus / 100;
  const risk = profile.riskTolerance / 100;

  // ── Performance signals ────────────────────────────────
  const wasProfitable = prevSummary.totalProfit > 0;
  const isLosingShare = prevSummary.avgMarketShare < ctx.avgCompetitorMarketShare;
  const revenueDeclined = prevPeriods.length >= 2
    && prevPeriods[prevPeriods.length - 1].revenue < prevPeriods[0].revenue;
  const highRisk = prevSummary.riskIndex > 60;
  const strongCash = lastPeriod.cumulativeCash > prevInputs.finance.initialCapital * 1.2;
  const weakCash = lastPeriod.cumulativeCash < prevInputs.finance.initialCapital * 0.5;
  const overpriced = prevInputs.finance.pricePerUnit > ctx.avgCompetitorPrice * 1.15;
  const underpriced = prevInputs.finance.pricePerUnit < ctx.avgCompetitorPrice * 0.85;

  // Economic condition modifier
  const econFactor = ctx.economicCondition === "boom" ? 1.10
    : ctx.economicCondition === "recession" ? 0.85 : 1.0;

  // ── PRICING STRATEGY ──────────────────────────────────
  // Rule: Lower price if losing share & overpriced.
  //        Raise price if profitable & underpriced (unless penetration).
  let pricePerUnit = prevInputs.finance.pricePerUnit;

  if (isLosingShare && overpriced) {
    // Cut price aggressively
    pricePerUnit = Math.round(pricePerUnit * (0.88 + (1 - agg) * 0.05));
  } else if (isLosingShare && profile.pricingStrategy === "penetration") {
    // Penetration archetype undercuts further
    pricePerUnit = Math.round(pricePerUnit * 0.93);
  } else if (wasProfitable && underpriced && profile.pricingStrategy === "premium") {
    // Premium archetype captures value
    pricePerUnit = Math.round(pricePerUnit * 1.08);
  } else if (wasProfitable && !isLosingShare) {
    // Small price increase when winning
    pricePerUnit = Math.round(pricePerUnit * (1.0 + agg * 0.03));
  }
  // Guard rails
  pricePerUnit = clamp(pricePerUnit, 50, 300);

  // ── MARKETING BUDGET ──────────────────────────────────
  // Rule: Increase marketing if revenue declined or losing share.
  //        Scale back if cash is weak.
  let adSpend = prevInputs.marketing.adSpend;
  let socialMediaBudget = prevInputs.marketing.socialMediaBudget;
  let contentMarketing = prevInputs.marketing.contentMarketing;

  if (revenueDeclined || isLosingShare) {
    const boostFactor = 1 + mktFocus * 0.20;
    adSpend = Math.round(adSpend * boostFactor);
    socialMediaBudget = Math.round(socialMediaBudget * boostFactor);
    contentMarketing = Math.round(contentMarketing * (1 + innov * 0.15));
  } else if (wasProfitable && strongCash) {
    // Invest surplus into marketing
    adSpend = Math.round(adSpend * (1 + agg * 0.10));
    socialMediaBudget = Math.round(socialMediaBudget * (1 + agg * 0.08));
  }
  if (weakCash) {
    // Emergency cut
    adSpend = Math.round(adSpend * 0.75);
    socialMediaBudget = Math.round(socialMediaBudget * 0.75);
    contentMarketing = Math.round(contentMarketing * 0.80);
  }
  adSpend = Math.max(2_000, adSpend);
  socialMediaBudget = Math.max(500, socialMediaBudget);
  contentMarketing = Math.max(500, contentMarketing);

  // Brand awareness grows with investment, decays slightly without
  let brandAwareness = lastPeriod.brandValue;
  if (revenueDeclined) {
    brandAwareness = Math.round(brandAwareness - 3);
  } else if (wasProfitable) {
    brandAwareness = Math.round(brandAwareness + 2 + mktFocus * 3);
  }
  brandAwareness = clamp(brandAwareness, 5, 100);

  // ── OPERATIONS ────────────────────────────────────────
  let productionCapacity = prevInputs.operations.productionCapacity;
  let qualityScore = prevInputs.operations.qualityScore;
  let supplyChainEfficiency = prevInputs.operations.supplyChainEfficiency;
  let automationLevel = prevInputs.operations.automationLevel;
  let inventoryTurnover = prevInputs.operations.inventoryTurnover;

  // Scale capacity if profitable & demand exceeds current capacity
  const totalUnitsSold = prevPeriods.reduce((s, p) => s + p.unitsSold, 0);
  const avgUnitsSold = totalUnitsSold / prevPeriods.length;
  if (wasProfitable && avgUnitsSold > productionCapacity * 0.85) {
    productionCapacity = Math.round(productionCapacity * (1 + agg * 0.12));
  } else if (!wasProfitable && avgUnitsSold < productionCapacity * 0.5) {
    // Reduce overcapacity
    productionCapacity = Math.round(productionCapacity * 0.90);
  }
  productionCapacity = Math.max(1_000, productionCapacity);

  // ESG-innovator ratchets up quality over time
  if (innov > 0.7 && wasProfitable) {
    qualityScore = clamp(qualityScore + 3, 0, 100);
    automationLevel = clamp(automationLevel + 4, 0, 100);
    supplyChainEfficiency = clamp(supplyChainEfficiency + 2, 0, 100);
  }

  // ── PERSONNEL ─────────────────────────────────────────
  let headcount = prevInputs.personnel.headcount;
  let avgSalary = prevInputs.personnel.avgSalary;
  let trainingBudget = prevInputs.personnel.trainingBudget;
  let employeeSatisfaction = prevInputs.personnel.employeeSatisfaction;
  let turnoverRate = prevInputs.personnel.turnoverRate;

  // Hire if growing, trim if shrinking
  if (wasProfitable && strongCash) {
    headcount = Math.round(headcount * (1 + agg * 0.08));
    trainingBudget = Math.round(trainingBudget * (1 + innov * 0.15));
    avgSalary = Math.round(avgSalary * (1 + innov * 0.03));
    employeeSatisfaction = clamp(employeeSatisfaction + 3, 0, 100);
    turnoverRate = clamp(turnoverRate - 2, 1, 100);
  } else if (!wasProfitable || weakCash) {
    headcount = Math.max(10, Math.round(headcount * 0.93));
    trainingBudget = Math.max(500, Math.round(trainingBudget * 0.80));
    employeeSatisfaction = clamp(employeeSatisfaction - 4, 0, 100);
    turnoverRate = clamp(turnoverRate + 3, 1, 100);
  }

  // ── DEBT MANAGEMENT ───────────────────────────────────
  // Rule: Reduce debt if risk is high. Take on debt if profitable & risk-tolerant.
  let debtLevel = prevInputs.finance.debtLevel;
  const interestRate = prevInputs.finance.interestRate;

  if (highRisk || !wasProfitable) {
    // Pay down debt — the higher the risk, the more aggressive the reduction
    const paydownRate = highRisk ? 0.20 : 0.10;
    debtLevel = Math.round(debtLevel * (1 - paydownRate));
  } else if (wasProfitable && strongCash && risk > 0.5) {
    // Leverage up to invest (risk-tolerant archetypes only)
    debtLevel = Math.round(debtLevel * (1 + risk * 0.10));
  }
  debtLevel = Math.max(0, debtLevel);

  // ── COST STRUCTURE ────────────────────────────────────
  let costPerUnit = prevInputs.finance.costPerUnit;
  let monthlyFixedCosts = prevInputs.finance.monthlyFixedCosts;

  // Innovation gradually lowers COGS
  if (innov > 0.5 && wasProfitable) {
    costPerUnit = Math.max(15, Math.round(costPerUnit * 0.97));
  }
  // Fixed costs track headcount changes roughly
  monthlyFixedCosts = Math.round(monthlyFixedCosts * (headcount / prevInputs.personnel.headcount));
  monthlyFixedCosts = Math.max(30_000, monthlyFixedCosts);

  // Carry forward cash position as starting capital
  const initialCapital = Math.round(lastPeriod.cumulativeCash);

  // Apply economic multiplier to marketing budgets
  adSpend = Math.round(adSpend * econFactor);
  socialMediaBudget = Math.round(socialMediaBudget * econFactor);

  return {
    marketing: {
      adSpend,
      socialMediaBudget,
      contentMarketing,
      brandAwareness,
      targetMarketSize: ctx.totalMarketDemand,
    },
    operations: {
      productionCapacity,
      qualityScore,
      supplyChainEfficiency,
      automationLevel,
      inventoryTurnover,
    },
    personnel: {
      headcount,
      avgSalary,
      trainingBudget,
      employeeSatisfaction,
      turnoverRate,
    },
    finance: {
      initialCapital: Math.max(10_000, initialCapital),
      monthlyFixedCosts,
      pricePerUnit,
      costPerUnit,
      debtLevel,
      interestRate,
    },
  };
}

// ═══════════════════════════════════════════════════════════
//  5. AI COMPETITOR FACTORY
// ═══════════════════════════════════════════════════════════

/** Human-readable names for each archetype. */
const ARCHETYPE_NAMES: Record<AIArchetype, string> = {
  "aggressive-growth": "TitanX Corp",
  "cost-leader": "ValueEdge Industries",
  "esg-innovator": "GreenVista Solutions",
};

/**
 * Create a fully-initialized AI competitor ready for multiplayer games.
 *
 * @param archetype — which strategy profile to use
 * @param marketContext — current market conditions for baseline decisions
 * @param idSuffix — optional unique suffix (useful for multiple AIs of same type)
 */
export function createAICompetitor(
  archetype: AIArchetype,
  marketContext: MarketConditions,
  idSuffix: string = ""
): AICompetitor {
  const profile = getStrategyProfile(archetype);
  const name = ARCHETYPE_NAMES[archetype] + (idSuffix ? ` ${idSuffix}` : "");
  const id = `ai-${archetype}${idSuffix ? `-${idSuffix}` : ""}`;

  const decisions = generateAIDecisions(profile, null, marketContext);

  return {
    id,
    name,
    decisions,
    history: [],
    cumulativeScore: 0,
    isAI: true,
    archetype,
    strategyProfile: profile,
  };
}

/**
 * Update an AI competitor's decisions for the next quarter.
 * Reads its own last quarter + market conditions → new decisions.
 */
export function updateAIDecisions(
  ai: AICompetitor,
  marketContext: MarketConditions
): AICompetitor {
  const lastQuarter = ai.history.length > 0
    ? ai.history[ai.history.length - 1]
    : null;

  const newDecisions = generateAIDecisions(
    ai.strategyProfile,
    lastQuarter,
    marketContext
  );

  return {
    ...ai,
    decisions: newDecisions,
  };
}

/**
 * Build a MarketConditions snapshot from the current game state.
 * Useful for feeding context into AI decision-making.
 */
export function buildMarketConditions(
  config: import("../types").SimulationConfig,
  players: import("../types").Player[],
  totalMarketDemand: number = 100_000
): MarketConditions {
  const prices = players.map((p) => p.decisions.finance.pricePerUnit);
  const avgPrice = prices.length > 0
    ? prices.reduce((s, p) => s + p, 0) / prices.length
    : 120;

  const shares = players
    .filter((p) => p.history.length > 0)
    .map((p) => p.history[p.history.length - 1].result.summary.avgMarketShare);
  const avgShare = shares.length > 0
    ? shares.reduce((s, v) => s + v, 0) / shares.length
    : 10;

  return {
    economicCondition: config.economicCondition,
    marketVolatility: config.marketVolatility,
    competitorStrength: config.competitorStrength,
    avgCompetitorPrice: Math.round(avgPrice),
    avgCompetitorMarketShare: Math.round(avgShare * 100) / 100,
    totalMarketDemand,
  };
}

// ═══════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
