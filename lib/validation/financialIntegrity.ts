/* ──────────────────────────────────────────────────────────
 *  financialIntegrity.ts — Data Integrity Auditing Layer
 *
 *  Pure validation functions that enforce correctness on
 *  every quarter simulation. No React / UI imports.
 *
 *  Three levels:
 *    1. validateQuarterInputs  — pre-simulation input guard
 *    2. validateQuarterResults — post-simulation output guard
 *    3. validateGameState      — full game state coherence
 *    4. runPreSaveAudit        — composite gate before write
 *    5. runPostSaveConsistencyCheck — verify Firestore match
 * ────────────────────────────────────────────────────────── */

import type {
  SimulationInputs,
  SimulationConfig,
  SimulationResult,
  SimulationSummary,
  PeriodResult,
  QuarterData,
  GameState,
} from "../types";

// ═══════════════════════════════════════════════════════════
//  STRUCTURED ERROR
// ═══════════════════════════════════════════════════════════

export class IntegrityError extends Error {
  public readonly code: string;
  public readonly violations: string[];

  constructor(code: string, violations: string[]) {
    const msg = `[IntegrityError:${code}] ${violations.length} violation(s):\n  • ${violations.join("\n  • ")}`;
    super(msg);
    this.name = "IntegrityError";
    this.code = code;
    this.violations = violations;
  }
}

// ═══════════════════════════════════════════════════════════
//  PRIMITIVE GUARDS
// ═══════════════════════════════════════════════════════════

/** Returns true if value is a finite, non-NaN number. */
function isCleanNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** Check every value in an object is a clean number (shallow). */
function auditNumberFields(
  obj: Record<string, unknown>,
  prefix: string,
  errors: string[]
): void {
  for (const [key, val] of Object.entries(obj)) {
    if (typeof val === "number") {
      if (!isCleanNumber(val)) {
        errors.push(`${prefix}.${key} is ${String(val)} (expected finite number)`);
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════
//  1️⃣  VALIDATE QUARTER INPUTS
// ═══════════════════════════════════════════════════════════

/**
 * Validates that all simulation inputs are well-formed before
 * the engine processes them.
 *
 * @throws IntegrityError if any violation is found.
 */
export function validateQuarterInputs(
  inputs: SimulationInputs,
  config: SimulationConfig
): void {
  const errors: string[] = [];

  // ── Marketing ───────────────────────────────────────
  auditNumberFields(inputs.marketing as unknown as Record<string, unknown>, "marketing", errors);
  if (isCleanNumber(inputs.marketing.adSpend) && inputs.marketing.adSpend < 0)
    errors.push("marketing.adSpend cannot be negative");
  if (isCleanNumber(inputs.marketing.socialMediaBudget) && inputs.marketing.socialMediaBudget < 0)
    errors.push("marketing.socialMediaBudget cannot be negative");
  if (isCleanNumber(inputs.marketing.contentMarketing) && inputs.marketing.contentMarketing < 0)
    errors.push("marketing.contentMarketing cannot be negative");
  if (isCleanNumber(inputs.marketing.brandAwareness) && (inputs.marketing.brandAwareness < 0 || inputs.marketing.brandAwareness > 100))
    errors.push(`marketing.brandAwareness out of range: ${inputs.marketing.brandAwareness} (expected 0–100)`);
  if (isCleanNumber(inputs.marketing.targetMarketSize) && inputs.marketing.targetMarketSize < 0)
    errors.push("marketing.targetMarketSize cannot be negative");

  // ── Operations ──────────────────────────────────────
  auditNumberFields(inputs.operations as unknown as Record<string, unknown>, "operations", errors);
  if (isCleanNumber(inputs.operations.productionCapacity) && inputs.operations.productionCapacity < 0)
    errors.push("operations.productionCapacity cannot be negative");
  if (isCleanNumber(inputs.operations.qualityScore) && (inputs.operations.qualityScore < 0 || inputs.operations.qualityScore > 100))
    errors.push(`operations.qualityScore out of range: ${inputs.operations.qualityScore}`);
  if (isCleanNumber(inputs.operations.supplyChainEfficiency) && (inputs.operations.supplyChainEfficiency < 0 || inputs.operations.supplyChainEfficiency > 100))
    errors.push(`operations.supplyChainEfficiency out of range: ${inputs.operations.supplyChainEfficiency}`);
  if (isCleanNumber(inputs.operations.automationLevel) && (inputs.operations.automationLevel < 0 || inputs.operations.automationLevel > 100))
    errors.push(`operations.automationLevel out of range: ${inputs.operations.automationLevel}`);

  // ── Personnel ───────────────────────────────────────
  auditNumberFields(inputs.personnel as unknown as Record<string, unknown>, "personnel", errors);
  if (isCleanNumber(inputs.personnel.headcount) && inputs.personnel.headcount < 0)
    errors.push("personnel.headcount cannot be negative");
  if (isCleanNumber(inputs.personnel.avgSalary) && inputs.personnel.avgSalary < 0)
    errors.push("personnel.avgSalary cannot be negative");
  if (isCleanNumber(inputs.personnel.turnoverRate) && (inputs.personnel.turnoverRate < 0 || inputs.personnel.turnoverRate > 100))
    errors.push(`personnel.turnoverRate out of range: ${inputs.personnel.turnoverRate}`);

  // ── Finance ─────────────────────────────────────────
  auditNumberFields(inputs.finance as unknown as Record<string, unknown>, "finance", errors);
  if (isCleanNumber(inputs.finance.pricePerUnit) && inputs.finance.pricePerUnit < 0)
    errors.push("finance.pricePerUnit cannot be negative");
  if (isCleanNumber(inputs.finance.costPerUnit) && inputs.finance.costPerUnit < 0)
    errors.push("finance.costPerUnit cannot be negative");
  if (isCleanNumber(inputs.finance.monthlyFixedCosts) && inputs.finance.monthlyFixedCosts < 0)
    errors.push("finance.monthlyFixedCosts cannot be negative");
  if (isCleanNumber(inputs.finance.interestRate) && (inputs.finance.interestRate < 0 || inputs.finance.interestRate > 100))
    errors.push(`finance.interestRate out of range: ${inputs.finance.interestRate}`);

  // ── Config ──────────────────────────────────────────
  auditNumberFields(config as unknown as Record<string, unknown>, "config", errors);
  if (isCleanNumber(config.months) && config.months <= 0)
    errors.push("config.months must be positive");
  if (isCleanNumber(config.marketVolatility) && (config.marketVolatility < 0 || config.marketVolatility > 100))
    errors.push(`config.marketVolatility out of range: ${config.marketVolatility}`);
  if (isCleanNumber(config.competitorStrength) && (config.competitorStrength < 0 || config.competitorStrength > 100))
    errors.push(`config.competitorStrength out of range: ${config.competitorStrength}`);
  if (!["boom", "stable", "recession"].includes(config.economicCondition))
    errors.push(`config.economicCondition invalid: "${config.economicCondition}"`);

  if (errors.length > 0) {
    throw new IntegrityError("INPUT_VALIDATION", errors);
  }
}

// ═══════════════════════════════════════════════════════════
//  2️⃣  VALIDATE QUARTER RESULTS
// ═══════════════════════════════════════════════════════════

/**
 * Validates that the simulation engine produced coherent output.
 * Checks every period and the summary for data corruption.
 *
 * @throws IntegrityError if any violation is found.
 */
export function validateQuarterResults(result: SimulationResult): void {
  const errors: string[] = [];

  if (!result || !result.periods || !result.summary) {
    throw new IntegrityError("RESULT_STRUCTURE", [
      "SimulationResult is missing periods or summary",
    ]);
  }

  // ── Period-level checks ─────────────────────────────
  result.periods.forEach((p: PeriodResult, i: number) => {
    const tag = `period[${i}]`;
    auditNumberFields(p as unknown as Record<string, unknown>, tag, errors);

    if (isCleanNumber(p.revenue) && p.revenue < 0)
      errors.push(`${tag}.revenue is negative: ${p.revenue}`);
    if (isCleanNumber(p.costs) && p.costs < 0)
      errors.push(`${tag}.costs is negative: ${p.costs}`);
    if (isCleanNumber(p.unitsSold) && p.unitsSold < 0)
      errors.push(`${tag}.unitsSold is negative: ${p.unitsSold}`);
    if (isCleanNumber(p.marketShare) && (p.marketShare < 0 || p.marketShare > 100))
      errors.push(`${tag}.marketShare out of range: ${p.marketShare}`);
    if (isCleanNumber(p.customerSatisfaction) && (p.customerSatisfaction < 0 || p.customerSatisfaction > 100))
      errors.push(`${tag}.customerSatisfaction out of range: ${p.customerSatisfaction}`);

    // Profit coherence: profit should equal revenue - costs
    if (isCleanNumber(p.revenue) && isCleanNumber(p.costs) && isCleanNumber(p.profit)) {
      const expectedProfit = p.revenue - p.costs;
      if (Math.abs(p.profit - expectedProfit) > 1) {
        errors.push(
          `${tag}.profit (${p.profit}) does not match revenue - costs (${expectedProfit}), delta: ${Math.abs(p.profit - expectedProfit).toFixed(2)}`
        );
      }
    }
  });

  // ── Summary-level checks ────────────────────────────
  const s: SimulationSummary = result.summary;
  auditNumberFields(s as unknown as Record<string, unknown>, "summary", errors);

  if (isCleanNumber(s.totalRevenue) && s.totalRevenue < 0)
    errors.push(`summary.totalRevenue is negative: ${s.totalRevenue}`);
  if (isCleanNumber(s.totalCosts) && s.totalCosts < 0)
    errors.push(`summary.totalCosts is negative: ${s.totalCosts}`);
  if (isCleanNumber(s.avgMarketShare) && (s.avgMarketShare < 0 || s.avgMarketShare > 100))
    errors.push(`summary.avgMarketShare out of range: ${s.avgMarketShare}`);
  if (isCleanNumber(s.esgScore) && (s.esgScore < 0 || s.esgScore > 100))
    errors.push(`summary.esgScore out of range: ${s.esgScore}`);
  if (isCleanNumber(s.riskIndex) && (s.riskIndex < 0 || s.riskIndex > 100))
    errors.push(`summary.riskIndex out of range: ${s.riskIndex}`);
  if (isCleanNumber(s.sharePrice) && s.sharePrice < 0)
    errors.push(`summary.sharePrice is negative: ${s.sharePrice}`);

  // Profit margin coherence: totalProfit must equal totalRevenue - totalCosts
  if (isCleanNumber(s.totalRevenue) && isCleanNumber(s.totalCosts) && isCleanNumber(s.totalProfit)) {
    const expectedProfit = s.totalRevenue - s.totalCosts;
    if (Math.abs(s.totalProfit - expectedProfit) > 1) {
      errors.push(
        `summary.totalProfit (${s.totalProfit}) ≠ totalRevenue - totalCosts (${expectedProfit})`
      );
    }
  }

  // Cross-check summary totals vs period sums
  if (result.periods.length > 0) {
    const sumRevenue = result.periods.reduce((a, p) => a + p.revenue, 0);
    const sumCosts = result.periods.reduce((a, p) => a + p.costs, 0);

    if (isCleanNumber(s.totalRevenue) && Math.abs(s.totalRevenue - sumRevenue) > 1) {
      errors.push(
        `summary.totalRevenue (${s.totalRevenue}) ≠ sum of period revenues (${sumRevenue.toFixed(2)})`
      );
    }
    if (isCleanNumber(s.totalCosts) && Math.abs(s.totalCosts - sumCosts) > 1) {
      errors.push(
        `summary.totalCosts (${s.totalCosts}) ≠ sum of period costs (${sumCosts.toFixed(2)})`
      );
    }
  }

  if (errors.length > 0) {
    throw new IntegrityError("RESULT_VALIDATION", errors);
  }
}

// ═══════════════════════════════════════════════════════════
//  3️⃣  VALIDATE GAME STATE
// ═══════════════════════════════════════════════════════════

/**
 * Validates that the full game state is internally consistent.
 *
 * @throws IntegrityError if any violation is found.
 */
export function validateGameState(game: GameState): void {
  const errors: string[] = [];

  if (!isCleanNumber(game.currentQuarter) || game.currentQuarter < 1)
    errors.push(`currentQuarter invalid: ${game.currentQuarter}`);
  if (!isCleanNumber(game.totalQuarters) || game.totalQuarters < 1)
    errors.push(`totalQuarters invalid: ${game.totalQuarters}`);
  if (!Array.isArray(game.history))
    errors.push("history is not an array");

  // Quarter numbers must be sequential and unique
  const seenQuarters = new Set<number>();
  game.history.forEach((q, i) => {
    if (!isCleanNumber(q.quarter)) {
      errors.push(`history[${i}].quarter is not a valid number`);
    } else {
      if (seenQuarters.has(q.quarter)) {
        errors.push(`Duplicate quarter number in history: ${q.quarter}`);
      }
      seenQuarters.add(q.quarter);

      if (i > 0 && isCleanNumber(game.history[i - 1].quarter)) {
        if (q.quarter !== game.history[i - 1].quarter + 1) {
          errors.push(
            `Non-sequential quarter: history[${i - 1}].quarter=${game.history[i - 1].quarter}, history[${i}].quarter=${q.quarter}`
          );
        }
      }
    }
  });

  // currentQuarter should be history.length + 1 (or 9 if complete)
  const expectedCurrent = game.history.length + 1;
  if (game.currentQuarter !== expectedCurrent) {
    errors.push(
      `currentQuarter (${game.currentQuarter}) ≠ expected (${expectedCurrent}) based on ${game.history.length} completed quarters`
    );
  }

  // isComplete coherence
  if (game.isComplete && game.history.length < game.totalQuarters) {
    errors.push(
      `Game marked complete but only ${game.history.length}/${game.totalQuarters} quarters played`
    );
  }
  if (!game.isComplete && game.history.length >= game.totalQuarters) {
    errors.push(
      `Game has ${game.history.length}/${game.totalQuarters} quarters but not marked complete`
    );
  }

  if (errors.length > 0) {
    throw new IntegrityError("GAME_STATE_VALIDATION", errors);
  }
}

// ═══════════════════════════════════════════════════════════
//  4️⃣  PRE-SAVE AUDIT (composite gate)
// ═══════════════════════════════════════════════════════════

export interface AuditPayload {
  inputs: SimulationInputs;
  config: SimulationConfig;
  computedResult: SimulationResult;
  newGameState: GameState;
}

/**
 * Comprehensive pre-save audit. Runs all three validators in
 * sequence. If any fails, the IntegrityError propagates and
 * the Firestore write must NOT proceed.
 *
 * @throws IntegrityError with combined violations.
 */
export function runPreSaveAudit(payload: AuditPayload): void {
  const allViolations: string[] = [];

  try {
    validateQuarterInputs(payload.inputs, payload.config);
  } catch (err) {
    if (err instanceof IntegrityError) allViolations.push(...err.violations);
    else throw err;
  }

  try {
    validateQuarterResults(payload.computedResult);
  } catch (err) {
    if (err instanceof IntegrityError) allViolations.push(...err.violations);
    else throw err;
  }

  try {
    validateGameState(payload.newGameState);
  } catch (err) {
    if (err instanceof IntegrityError) allViolations.push(...err.violations);
    else throw err;
  }

  if (allViolations.length > 0) {
    throw new IntegrityError("PRE_SAVE_AUDIT", allViolations);
  }
}

// ═══════════════════════════════════════════════════════════
//  5️⃣  POST-SAVE CONSISTENCY CHECK
// ═══════════════════════════════════════════════════════════

export interface ConsistencyCheckResult {
  passed: boolean;
  warnings: string[];
}

/**
 * Re-reads data after Firestore write and verifies that stored
 * cumulative values match recomputed values.
 *
 * Does NOT throw — returns warnings only. The UI should not
 * crash, but warnings are logged for monitoring.
 */
export function runPostSaveConsistencyCheck(
  storedHistory: QuarterData[],
  expectedHistory: QuarterData[]
): ConsistencyCheckResult {
  const warnings: string[] = [];

  // Length check
  if (storedHistory.length !== expectedHistory.length) {
    warnings.push(
      `Quarter count mismatch: stored=${storedHistory.length}, expected=${expectedHistory.length}`
    );
    return { passed: false, warnings };
  }

  // Per-quarter consistency
  storedHistory.forEach((stored, i) => {
    const expected = expectedHistory[i];
    if (!expected) return;

    const tag = `Q${stored.quarter}`;
    const ss = stored.result.summary;
    const es = expected.result.summary;

    if (Math.abs(ss.totalRevenue - es.totalRevenue) > 1)
      warnings.push(`${tag} totalRevenue: stored=${ss.totalRevenue}, expected=${es.totalRevenue}`);
    if (Math.abs(ss.totalCosts - es.totalCosts) > 1)
      warnings.push(`${tag} totalCosts: stored=${ss.totalCosts}, expected=${es.totalCosts}`);
    if (Math.abs(ss.totalProfit - es.totalProfit) > 1)
      warnings.push(`${tag} totalProfit: stored=${ss.totalProfit}, expected=${es.totalProfit}`);
    if (Math.abs(ss.sharePrice - es.sharePrice) > 0.01)
      warnings.push(`${tag} sharePrice: stored=${ss.sharePrice}, expected=${es.sharePrice}`);
  });

  // Cumulative totals check
  const storedCumRev = storedHistory.reduce((s, q) => s + q.result.summary.totalRevenue, 0);
  const expectedCumRev = expectedHistory.reduce((s, q) => s + q.result.summary.totalRevenue, 0);
  if (Math.abs(storedCumRev - expectedCumRev) > 1)
    warnings.push(`Cumulative revenue: stored=${storedCumRev}, expected=${expectedCumRev}`);

  const storedCumProfit = storedHistory.reduce((s, q) => s + q.result.summary.totalProfit, 0);
  const expectedCumProfit = expectedHistory.reduce((s, q) => s + q.result.summary.totalProfit, 0);
  if (Math.abs(storedCumProfit - expectedCumProfit) > 1)
    warnings.push(`Cumulative profit: stored=${storedCumProfit}, expected=${expectedCumProfit}`);

  return {
    passed: warnings.length === 0,
    warnings,
  };
}
