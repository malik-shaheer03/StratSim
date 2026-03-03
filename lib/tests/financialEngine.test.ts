/* ──────────────────────────────────────────────────────────
 *  financialEngine.test.ts — Financial formula validation
 *
 *  Structured test scenarios verifying that the pure
 *  financial engine produces mathematically correct and
 *  division-safe results across all edge cases.
 * ────────────────────────────────────────────────────────── */

import { describe, it, expect } from "vitest";
import {
  calculateRevenue,
  calculateCosts,
  calculateNetProfit,
  calculateMarketShare,
  calculateGrowthRate,
  calculateProfitMargin,
  calculateROI,
  calculateDebtService,
  calculateBreakEvenUnits,
  type CostInputs,
} from "../engine/financialEngine";

// ═══════════════════════════════════════════════════════════
//  TEST CASE 1 — Standard Profitable Quarter
// ═══════════════════════════════════════════════════════════

describe("Test Case 1: Standard Profitable Quarter", () => {
  const unitsSold = 1000;
  const pricePerUnit = 100;
  const revenue = 100_000;

  const costInputs: CostInputs = {
    unitsSold: 1000,
    costPerUnit: 30,
    fixedCosts: 10_000,
    marketingSpend: 5_000,
    personnelCost: 12_000,
    debtService: 3_000,
  };
  // variable = 30000, total = 30000 + 10000 + 5000 + 12000 + 3000 = 60000
  const expectedCosts = 60_000;
  const expectedProfit = 40_000;
  const expectedMargin = 40;

  it("calculates revenue correctly", () => {
    expect(calculateRevenue(unitsSold, pricePerUnit)).toBe(revenue);
  });

  it("calculates total costs correctly", () => {
    expect(calculateCosts(costInputs)).toBe(expectedCosts);
  });

  it("calculates net profit correctly", () => {
    expect(calculateNetProfit(revenue, expectedCosts)).toBe(expectedProfit);
  });

  it("calculates profit margin correctly", () => {
    expect(calculateProfitMargin(expectedProfit, revenue)).toBe(expectedMargin);
  });

  it("maintains accounting identity: Revenue - Costs = Profit", () => {
    const rev = calculateRevenue(unitsSold, pricePerUnit);
    const costs = calculateCosts(costInputs);
    const profit = calculateNetProfit(rev, costs);
    expect(profit).toBe(rev - costs);
  });
});

// ═══════════════════════════════════════════════════════════
//  TEST CASE 2 — Zero Revenue (Loss Scenario)
// ═══════════════════════════════════════════════════════════

describe("Test Case 2: Zero Revenue / Loss Scenario", () => {
  const revenue = 0;
  const costs = 50_000;
  const expectedProfit = -50_000;

  it("calculates zero revenue when no units sold", () => {
    expect(calculateRevenue(0, 100)).toBe(0);
  });

  it("calculates negative profit (a loss)", () => {
    expect(calculateNetProfit(revenue, costs)).toBe(expectedProfit);
  });

  it("handles profit margin with zero revenue (division-safe)", () => {
    const margin = calculateProfitMargin(expectedProfit, revenue);
    expect(margin).toBe(0); // division by zero → 0, not NaN/Infinity
  });

  it("margin result is not NaN", () => {
    expect(Number.isNaN(calculateProfitMargin(-50_000, 0))).toBe(false);
  });

  it("margin result is not Infinity", () => {
    expect(Number.isFinite(calculateProfitMargin(-50_000, 0))).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════
//  TEST CASE 3 — Growth Rate Calculation
// ═══════════════════════════════════════════════════════════

describe("Test Case 3: Growth Rate — Share Price", () => {
  it("calculates 20% growth from 10 → 12", () => {
    expect(calculateGrowthRate(10, 12)).toBe(20);
  });

  it("calculates negative growth (decline)", () => {
    expect(calculateGrowthRate(100, 80)).toBe(-20);
  });

  it("handles zero previous value (division-safe)", () => {
    expect(calculateGrowthRate(0, 12)).toBe(0);
  });

  it("growth rate result is not NaN for zero base", () => {
    expect(Number.isNaN(calculateGrowthRate(0, 50))).toBe(false);
  });

  it("calculates 100% growth (doubling)", () => {
    expect(calculateGrowthRate(50, 100)).toBe(100);
  });

  it("calculates decline to zero", () => {
    expect(calculateGrowthRate(50, 0)).toBe(-100);
  });
});

// ═══════════════════════════════════════════════════════════
//  EDGE CASE TESTS — Zero Revenue
// ═══════════════════════════════════════════════════════════

describe("Edge Case: Zero Revenue", () => {
  it("revenue is 0 when unitsSold is 0", () => {
    expect(calculateRevenue(0, 250)).toBe(0);
  });

  it("revenue is 0 when pricePerUnit is 0", () => {
    expect(calculateRevenue(5000, 0)).toBe(0);
  });

  it("ROI returns 0 when initial investment is 0", () => {
    expect(calculateROI(10_000, 0)).toBe(0);
    expect(Number.isFinite(calculateROI(10_000, 0))).toBe(true);
  });

  it("market share returns 0 when units sold is 0", () => {
    expect(calculateMarketShare(0, 100_000)).toBe(0);
  });

  it("break-even is null when margin per unit ≤ 0", () => {
    expect(calculateBreakEvenUnits(10_000, 5, 10)).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════
//  EDGE CASE TESTS — Extremely High Demand
// ═══════════════════════════════════════════════════════════

describe("Edge Case: Extremely High Demand", () => {
  const megaUnits = 10_000_000;
  const price = 50;

  it("handles large revenue without overflow", () => {
    const rev = calculateRevenue(megaUnits, price);
    expect(rev).toBe(500_000_000);
    expect(Number.isFinite(rev)).toBe(true);
  });

  it("handles large costs without overflow", () => {
    const costs = calculateCosts({
      unitsSold: megaUnits,
      costPerUnit: 20,
      fixedCosts: 1_000_000,
      marketingSpend: 500_000,
      personnelCost: 2_000_000,
      debtService: 100_000,
    });
    // variable = 200M, fixed = 1M, mktg = 500K, personnel = 2M, debt = 100K
    expect(costs).toBe(203_600_000);
    expect(Number.isFinite(costs)).toBe(true);
  });

  it("market share is clamped to 100% max", () => {
    // Selling more than the total market? Clamped.
    const share = calculateMarketShare(200_000, 100_000);
    expect(share).toBeLessThanOrEqual(100);
  });

  it("profit remains correct at scale", () => {
    const rev = calculateRevenue(megaUnits, price);
    const costs = 203_600_000;
    const profit = calculateNetProfit(rev, costs);
    expect(profit).toBe(296_400_000);
  });
});

// ═══════════════════════════════════════════════════════════
//  EDGE CASE TESTS — Zero Market Demand
// ═══════════════════════════════════════════════════════════

describe("Edge Case: Zero Market Demand", () => {
  it("market share returns 0 when demand is 0", () => {
    expect(calculateMarketShare(500, 0)).toBe(0);
  });

  it("market share result is not NaN when demand is 0", () => {
    expect(Number.isNaN(calculateMarketShare(500, 0))).toBe(false);
  });

  it("market share result is not Infinity when demand is 0", () => {
    expect(Number.isFinite(calculateMarketShare(500, 0))).toBe(true);
  });

  it("market share with negative demand returns 0", () => {
    expect(calculateMarketShare(100, -500)).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════════
//  EDGE CASE TESTS — Negative Profit
// ═══════════════════════════════════════════════════════════

describe("Edge Case: Negative Profit", () => {
  it("profit is negative when costs exceed revenue", () => {
    const profit = calculateNetProfit(30_000, 80_000);
    expect(profit).toBe(-50_000);
    expect(profit).toBeLessThan(0);
  });

  it("profit margin is negative when operating at a loss", () => {
    const margin = calculateProfitMargin(-50_000, 30_000);
    // -50000 / 30000 * 100 = -166.67%
    expect(margin).toBeCloseTo(-166.67, 1);
    expect(margin).toBeLessThan(0);
  });

  it("ROI is negative when investment produces loss", () => {
    const roi = calculateROI(-20_000, 100_000);
    expect(roi).toBe(-20);
    expect(roi).toBeLessThan(0);
  });

  it("growth rate is negative during decline", () => {
    const growth = calculateGrowthRate(120, 90);
    expect(growth).toBe(-25);
  });
});

// ═══════════════════════════════════════════════════════════
//  EDGE CASE TESTS — High Inflation Scenario
// ═══════════════════════════════════════════════════════════

describe("Edge Case: High Inflation Scenario", () => {
  // Simulates inflation: high costs, high debt service, squeezed margins

  const inflatedCosts: CostInputs = {
    unitsSold: 1000,
    costPerUnit: 85,     // inflated COGS (was 30)
    fixedCosts: 25_000,  // inflated fixed (was 10K)
    marketingSpend: 8_000,
    personnelCost: 20_000, // higher salaries
    debtService: 10_000,   // rising interest
  };
  // variable = 85000, total = 85000 + 25000 + 8000 + 20000 + 10000 = 148000
  const revenue = 100_000;

  it("calculates inflated total costs", () => {
    expect(calculateCosts(inflatedCosts)).toBe(148_000);
  });

  it("shows a loss under inflation", () => {
    const costs = calculateCosts(inflatedCosts);
    const profit = calculateNetProfit(revenue, costs);
    expect(profit).toBe(-48_000);
    expect(profit).toBeLessThan(0);
  });

  it("negative margin reflects the loss", () => {
    const profit = -48_000;
    const margin = calculateProfitMargin(profit, revenue);
    expect(margin).toBe(-48);
  });

  it("debt service scales with interest rate", () => {
    // $500K debt at 24% annual → $10K/month
    const service = calculateDebtService(500_000, 24);
    expect(service).toBe(10_000);
  });

  it("debt service is 0 when no debt", () => {
    expect(calculateDebtService(0, 24)).toBe(0);
  });

  it("debt service is 0 when interest rate is 0", () => {
    expect(calculateDebtService(500_000, 0)).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════════
//  REVENUE — Defensive Inputs
// ═══════════════════════════════════════════════════════════

describe("Revenue — Defensive Inputs", () => {
  it("returns 0 for negative units sold", () => {
    expect(calculateRevenue(-100, 50)).toBe(0);
  });

  it("returns 0 for negative price", () => {
    expect(calculateRevenue(100, -10)).toBe(0);
  });

  it("returns 0 when both are negative", () => {
    expect(calculateRevenue(-100, -50)).toBe(0);
  });

  it("returns correct value for fractional inputs", () => {
    expect(calculateRevenue(1.5, 200)).toBeCloseTo(300, 2);
  });
});

// ═══════════════════════════════════════════════════════════
//  COSTS — Defensive Inputs
// ═══════════════════════════════════════════════════════════

describe("Costs — Defensive Inputs", () => {
  it("treats negative component values as 0", () => {
    const costs = calculateCosts({
      unitsSold: 100,
      costPerUnit: 10,
      fixedCosts: -5_000,  // should clamp to 0
      marketingSpend: 2_000,
      personnelCost: -1_000, // should clamp to 0
      debtService: 500,
    });
    // variable = 1000, fixed = 0 (clamped), mktg = 2000, personnel = 0 (clamped), debt = 500
    expect(costs).toBe(3_500);
  });

  it("all-zero inputs produce zero costs", () => {
    const costs = calculateCosts({
      unitsSold: 0,
      costPerUnit: 0,
      fixedCosts: 0,
      marketingSpend: 0,
      personnelCost: 0,
      debtService: 0,
    });
    expect(costs).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════════
//  MARKET SHARE — Boundary Tests
// ═══════════════════════════════════════════════════════════

describe("Market Share — Boundary Tests", () => {
  it("100% share when units sold equals total demand", () => {
    expect(calculateMarketShare(10_000, 10_000)).toBe(100);
  });

  it("50% share at half the market", () => {
    expect(calculateMarketShare(5_000, 10_000)).toBe(50);
  });

  it("small share is precise to 2 decimal places", () => {
    const share = calculateMarketShare(1, 3);
    // 1/3 * 100 = 33.33...
    expect(share).toBeCloseTo(33.33, 1);
  });

  it("negative units sold returns 0", () => {
    expect(calculateMarketShare(-100, 10_000)).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════════
//  BREAK-EVEN ANALYSIS
// ═══════════════════════════════════════════════════════════

describe("Break-Even Units", () => {
  it("calculates correct break-even point", () => {
    // Fixed costs = 10,000, price = 100, cost = 60 → margin = 40
    // 10000 / 40 = 250 units
    expect(calculateBreakEvenUnits(10_000, 100, 60)).toBe(250);
  });

  it("returns null when selling below cost (no break-even possible)", () => {
    expect(calculateBreakEvenUnits(10_000, 50, 80)).toBeNull();
  });

  it("returns null when price equals cost (zero margin)", () => {
    expect(calculateBreakEvenUnits(10_000, 50, 50)).toBeNull();
  });

  it("rounds up to next whole unit", () => {
    // 10000 / 30 = 333.33... → 334
    expect(calculateBreakEvenUnits(10_000, 80, 50)).toBe(334);
  });

  it("break-even is 0 when fixed costs are 0", () => {
    expect(calculateBreakEvenUnits(0, 100, 50)).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════════
//  ROI — Return On Investment
// ═══════════════════════════════════════════════════════════

describe("ROI — Return On Investment", () => {
  it("calculates positive ROI", () => {
    expect(calculateROI(50_000, 200_000)).toBe(25);
  });

  it("calculates 100% ROI (doubled investment)", () => {
    expect(calculateROI(100_000, 100_000)).toBe(100);
  });

  it("returns 0 when investment is 0 (division-safe)", () => {
    expect(calculateROI(50_000, 0)).toBe(0);
    expect(Number.isFinite(calculateROI(50_000, 0))).toBe(true);
  });

  it("returns 0 when investment is negative", () => {
    expect(calculateROI(50_000, -10_000)).toBe(0);
  });

  it("handles negative profit (loss on investment)", () => {
    expect(calculateROI(-30_000, 100_000)).toBe(-30);
  });
});

// ═══════════════════════════════════════════════════════════
//  CROSS-VALIDATION — Full Quarter Simulation
// ═══════════════════════════════════════════════════════════

describe("Cross-Validation: Full Quarter Flow", () => {
  // Simulate a complete quarter through all functions
  const unitsSold = 2000;
  const pricePerUnit = 75;
  const costInputs: CostInputs = {
    unitsSold: 2000,
    costPerUnit: 25,
    fixedCosts: 15_000,
    marketingSpend: 10_000,
    personnelCost: 18_000,
    debtService: 2_000,
  };
  const totalMarketDemand = 8000;
  const initialInvestment = 200_000;

  it("end-to-end financial flow is internally consistent", () => {
    const revenue = calculateRevenue(unitsSold, pricePerUnit);
    expect(revenue).toBe(150_000);

    const costs = calculateCosts(costInputs);
    // variable = 50000, fixed = 15000, mktg = 10000, personnel = 18000, debt = 2000
    expect(costs).toBe(95_000);

    const profit = calculateNetProfit(revenue, costs);
    expect(profit).toBe(55_000);

    const margin = calculateProfitMargin(profit, revenue);
    expect(margin).toBeCloseTo(36.67, 1);

    const share = calculateMarketShare(unitsSold, totalMarketDemand);
    expect(share).toBe(25);

    const roi = calculateROI(profit, initialInvestment);
    expect(roi).toBe(27.5);

    // All results are finite numbers
    expect(Number.isFinite(revenue)).toBe(true);
    expect(Number.isFinite(costs)).toBe(true);
    expect(Number.isFinite(profit)).toBe(true);
    expect(Number.isFinite(margin)).toBe(true);
    expect(Number.isFinite(share)).toBe(true);
    expect(Number.isFinite(roi)).toBe(true);
  });

  it("accounting identity holds: profit = revenue - costs", () => {
    const revenue = calculateRevenue(unitsSold, pricePerUnit);
    const costs = calculateCosts(costInputs);
    const profit = calculateNetProfit(revenue, costs);
    expect(revenue - costs).toBe(profit);
  });

  it("margin identity holds: margin = (profit / revenue) * 100", () => {
    const revenue = calculateRevenue(unitsSold, pricePerUnit);
    const costs = calculateCosts(costInputs);
    const profit = calculateNetProfit(revenue, costs);
    const margin = calculateProfitMargin(profit, revenue);
    const manualMargin = (profit / revenue) * 100;
    expect(margin).toBeCloseTo(manualMargin, 1);
  });
});

// ═══════════════════════════════════════════════════════════
//  NO NaN / Infinity — Global Safety Net
// ═══════════════════════════════════════════════════════════

describe("Global Safety: No NaN or Infinity in outputs", () => {
  const dangerousInputs = [
    { name: "revenue(0, 0)", fn: () => calculateRevenue(0, 0) },
    { name: "profit(0, 0)", fn: () => calculateNetProfit(0, 0) },
    { name: "margin(0, 0)", fn: () => calculateProfitMargin(0, 0) },
    { name: "margin(-X, 0)", fn: () => calculateProfitMargin(-50_000, 0) },
    { name: "share(0, 0)", fn: () => calculateMarketShare(0, 0) },
    { name: "share(X, 0)", fn: () => calculateMarketShare(100, 0) },
    { name: "growth(0, X)", fn: () => calculateGrowthRate(0, 100) },
    { name: "growth(0, 0)", fn: () => calculateGrowthRate(0, 0) },
    { name: "roi(X, 0)", fn: () => calculateROI(50_000, 0) },
    { name: "roi(X, -Y)", fn: () => calculateROI(50_000, -1) },
    { name: "debtService(0, 0)", fn: () => calculateDebtService(0, 0) },
  ];

  dangerousInputs.forEach(({ name, fn }) => {
    it(`${name} is not NaN`, () => {
      expect(Number.isNaN(fn())).toBe(false);
    });
    it(`${name} is finite`, () => {
      expect(Number.isFinite(fn())).toBe(true);
    });
  });
});
