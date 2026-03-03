/* ──────────────────────────────────────────────────────────
 *  marketEventEngine.ts — Dynamic macroeconomic event system
 *
 *  Introduces realistic economic volatility:
 *    1. Macro conditions (inflation, interest, demand) evolve
 *    2. Random events fire with ~20% chance each quarter
 *    3. Events impact ALL players' simulations uniformly
 *    4. Uses deterministic seeded randomness (reproducible)
 *
 *  Pure logic — no React imports. Backend-integration ready.
 * ────────────────────────────────────────────────────────── */

import type {
  MacroConditions,
  MarketEvent,
  MarketEventType,
  MarketEventImpact,
  EventSeverity,
  QuarterMarketState,
  SimulationInputs,
  SimulationConfig,
} from "../types";

// ═══════════════════════════════════════════════════════════
//  1. DEFAULT MACRO CONDITIONS (Q1 baseline)
// ═══════════════════════════════════════════════════════════

export const DEFAULT_MACRO_CONDITIONS: MacroConditions = {
  inflationRate: 2.5,
  interestRateMacro: 4.0,
  consumerDemandIndex: 65,
  supplyShock: false,
  recession: false,
};

// ═══════════════════════════════════════════════════════════
//  2. EVENT DEFINITIONS — catalog of all possible events
// ═══════════════════════════════════════════════════════════

interface EventDefinition {
  type: MarketEventType;
  label: string;
  descriptions: Record<EventSeverity, string>;
  impacts: Record<EventSeverity, MarketEventImpact>;
}

const EVENT_CATALOG: EventDefinition[] = [
  {
    type: "inflation-surge",
    label: "Inflation Surge",
    descriptions: {
      mild: "Moderate inflation uptick — production and labor costs inch upward.",
      moderate: "Significant inflation pressure — costs rise across the board.",
      severe: "Severe inflationary spiral — costs surge, margins under heavy pressure.",
    },
    impacts: {
      mild:     { costMultiplier: 1.08, wageMultiplier: 1.05, demandMultiplier: 0.97, capacityMultiplier: 1.0, riskModifier: 3,  innovationBonus: 0 },
      moderate: { costMultiplier: 1.15, wageMultiplier: 1.10, demandMultiplier: 0.93, capacityMultiplier: 1.0, riskModifier: 6,  innovationBonus: 0 },
      severe:   { costMultiplier: 1.25, wageMultiplier: 1.18, demandMultiplier: 0.85, capacityMultiplier: 1.0, riskModifier: 12, innovationBonus: 0 },
    },
  },
  {
    type: "recession",
    label: "Recession",
    descriptions: {
      mild: "Economic slowdown — consumer spending dips slightly.",
      moderate: "Recession takes hold — demand contracts, risk rises.",
      severe: "Deep recession — demand collapses, survival mode for all players.",
    },
    impacts: {
      mild:     { costMultiplier: 1.0,  wageMultiplier: 1.0,  demandMultiplier: 0.88, capacityMultiplier: 1.0,  riskModifier: 5,  innovationBonus: 0 },
      moderate: { costMultiplier: 1.03, wageMultiplier: 0.97, demandMultiplier: 0.75, capacityMultiplier: 1.0,  riskModifier: 10, innovationBonus: 0 },
      severe:   { costMultiplier: 1.05, wageMultiplier: 0.93, demandMultiplier: 0.60, capacityMultiplier: 0.95, riskModifier: 18, innovationBonus: 0 },
    },
  },
  {
    type: "supply-chain-disruption",
    label: "Supply Chain Disruption",
    descriptions: {
      mild: "Minor logistics delays — production capacity slightly reduced.",
      moderate: "Major supply chain bottleneck — capacity and costs hit hard.",
      severe: "Global supply crisis — production crippled, costs skyrocket.",
    },
    impacts: {
      mild:     { costMultiplier: 1.10, wageMultiplier: 1.0, demandMultiplier: 1.0,  capacityMultiplier: 0.90, riskModifier: 4,  innovationBonus: 0 },
      moderate: { costMultiplier: 1.20, wageMultiplier: 1.0, demandMultiplier: 0.95, capacityMultiplier: 0.78, riskModifier: 8,  innovationBonus: 0 },
      severe:   { costMultiplier: 1.35, wageMultiplier: 1.0, demandMultiplier: 0.90, capacityMultiplier: 0.60, riskModifier: 15, innovationBonus: 0 },
    },
  },
  {
    type: "tech-boom",
    label: "Tech Boom",
    descriptions: {
      mild: "Innovation trend emerging — tech-forward companies gain a small edge.",
      moderate: "Technology investment surge — high-innovation players see boosted demand.",
      severe: "Digital transformation wave — massive demand spike for innovators.",
    },
    impacts: {
      mild:     { costMultiplier: 1.0, wageMultiplier: 1.03, demandMultiplier: 1.08, capacityMultiplier: 1.0, riskModifier: -2, innovationBonus: 5  },
      moderate: { costMultiplier: 1.0, wageMultiplier: 1.06, demandMultiplier: 1.15, capacityMultiplier: 1.0, riskModifier: -3, innovationBonus: 12 },
      severe:   { costMultiplier: 1.0, wageMultiplier: 1.10, demandMultiplier: 1.25, capacityMultiplier: 1.0, riskModifier: -5, innovationBonus: 20 },
    },
  },
  {
    type: "regulatory-change",
    label: "Regulatory Change",
    descriptions: {
      mild: "New compliance requirements — minor cost overhead for all players.",
      moderate: "Significant regulatory overhaul — compliance costs rise, some capacity lost.",
      severe: "Sweeping regulation — heavy compliance burden, costs and risk spike.",
    },
    impacts: {
      mild:     { costMultiplier: 1.05, wageMultiplier: 1.0, demandMultiplier: 1.0,  capacityMultiplier: 0.97, riskModifier: 3,  innovationBonus: 2  },
      moderate: { costMultiplier: 1.12, wageMultiplier: 1.0, demandMultiplier: 0.96, capacityMultiplier: 0.92, riskModifier: 7,  innovationBonus: 5  },
      severe:   { costMultiplier: 1.22, wageMultiplier: 1.0, demandMultiplier: 0.90, capacityMultiplier: 0.85, riskModifier: 12, innovationBonus: 8  },
    },
  },
];

// ═══════════════════════════════════════════════════════════
//  3. DETERMINISTIC SEEDED RANDOM
// ═══════════════════════════════════════════════════════════

/**
 * Deterministic pseudo-random number generator.
 * Same seed always produces the same output — reproducible & testable.
 */
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12979 + 58271) * 43758.5453;
  return x - Math.floor(x);
}

// ═══════════════════════════════════════════════════════════
//  4. MACRO CONDITIONS EVOLUTION
// ═══════════════════════════════════════════════════════════

/**
 * Evolve macro conditions from one quarter to the next.
 * Conditions drift naturally and are then shocked by any active event.
 */
export function evolveMacroConditions(
  previous: MacroConditions,
  quarter: number
): MacroConditions {
  // Natural drift — small deterministic adjustments
  const drift = seededRandom(quarter * 7 + 3);
  const inflationDrift = (drift - 0.5) * 0.8; // ±0.4%
  const interestDrift = (seededRandom(quarter * 13 + 1) - 0.5) * 0.5;
  const demandDrift = (seededRandom(quarter * 19 + 7) - 0.5) * 6; // ±3 points

  const inflationRate = clamp(previous.inflationRate + inflationDrift, 0.5, 12.0);
  const interestRateMacro = clamp(previous.interestRateMacro + interestDrift, 1.0, 15.0);
  const consumerDemandIndex = clamp(
    Math.round(previous.consumerDemandIndex + demandDrift),
    20,
    100
  );

  return {
    inflationRate: Math.round(inflationRate * 10) / 10,
    interestRateMacro: Math.round(interestRateMacro * 10) / 10,
    consumerDemandIndex,
    supplyShock: false,   // reset — events set these
    recession: false,
  };
}

// ═══════════════════════════════════════════════════════════
//  5. EVENT GENERATION
// ═══════════════════════════════════════════════════════════

/**
 * Determine if a market event fires this quarter.
 *
 * Rules:
 *   - ~20% chance of a major event each quarter
 *   - Only ONE event per quarter
 *   - Deterministic: same quarter seed → same event
 *   - Q1 is always calm (no events)
 */
export function generateMarketEvent(
  quarter: number,
  previousConditions: MacroConditions
): MarketEvent | null {
  // Q1 is always stable — no surprises on the first quarter
  if (quarter <= 1) return null;

  // Roll for event (20% chance)
  const eventRoll = seededRandom(quarter * 31 + 17);
  if (eventRoll > 0.20) return null;

  // Select which event fires
  const eventIndex = Math.floor(
    seededRandom(quarter * 47 + 23) * EVENT_CATALOG.length
  );
  const eventDef = EVENT_CATALOG[eventIndex];

  // Select severity
  const severityRoll = seededRandom(quarter * 59 + 11);
  const severity: EventSeverity =
    severityRoll < 0.50 ? "mild" : severityRoll < 0.85 ? "moderate" : "severe";

  return {
    type: eventDef.type,
    label: eventDef.label,
    description: eventDef.descriptions[severity],
    severity,
    quarter,
    impacts: { ...eventDef.impacts[severity] },
  };
}

// ═══════════════════════════════════════════════════════════
//  6. APPLY EVENT TO MACRO CONDITIONS
// ═══════════════════════════════════════════════════════════

/**
 * Apply an event's impact to macro conditions.
 * This is called after evolution, so the event shocks the new baseline.
 */
export function applyEventToConditions(
  conditions: MacroConditions,
  event: MarketEvent
): MacroConditions {
  const { impacts } = event;

  let updated = { ...conditions };

  // Inflation events raise inflation rate
  if (event.type === "inflation-surge") {
    updated.inflationRate = clamp(
      updated.inflationRate + (impacts.costMultiplier - 1) * 20,
      0.5,
      15.0
    );
    updated.inflationRate = Math.round(updated.inflationRate * 10) / 10;
  }

  // Recession flag and demand reduction
  if (event.type === "recession") {
    updated.recession = true;
    updated.consumerDemandIndex = clamp(
      Math.round(updated.consumerDemandIndex * impacts.demandMultiplier),
      10,
      100
    );
  }

  // Supply chain disruptions
  if (event.type === "supply-chain-disruption") {
    updated.supplyShock = true;
  }

  // Tech boom raises demand
  if (event.type === "tech-boom") {
    updated.consumerDemandIndex = clamp(
      Math.round(updated.consumerDemandIndex * impacts.demandMultiplier),
      20,
      100
    );
  }

  // Regulatory change — small demand dampening
  if (event.type === "regulatory-change") {
    updated.consumerDemandIndex = clamp(
      Math.round(updated.consumerDemandIndex * impacts.demandMultiplier),
      20,
      100
    );
  }

  // Interest rate tracks inflation
  if (updated.inflationRate > 5) {
    updated.interestRateMacro = clamp(
      updated.interestRateMacro + (updated.inflationRate - 5) * 0.3,
      1.0,
      15.0
    );
    updated.interestRateMacro = Math.round(updated.interestRateMacro * 10) / 10;
  }

  return updated;
}

// ═══════════════════════════════════════════════════════════
//  7. GENERATE FULL QUARTER MARKET STATE
// ═══════════════════════════════════════════════════════════

/**
 * Generate the complete market state for a quarter.
 * Evolves conditions → checks for events → applies event impacts.
 *
 * @param quarter         — 1-indexed quarter number
 * @param previousState   — last quarter's market state (null for Q1)
 */
export function generateQuarterMarketState(
  quarter: number,
  previousState: QuarterMarketState | null
): QuarterMarketState {
  const prevConditions = previousState?.conditions ?? DEFAULT_MACRO_CONDITIONS;

  // Evolve baseline conditions
  const evolved =
    quarter <= 1
      ? { ...DEFAULT_MACRO_CONDITIONS }
      : evolveMacroConditions(prevConditions, quarter);

  // Roll for event
  const event = generateMarketEvent(quarter, evolved);

  // Apply event shock if one occurred
  const finalConditions = event
    ? applyEventToConditions(evolved, event)
    : evolved;

  return {
    quarter,
    conditions: finalConditions,
    activeEvent: event,
  };
}

// ═══════════════════════════════════════════════════════════
//  8. APPLY MARKET STATE TO SIMULATION INPUTS
// ═══════════════════════════════════════════════════════════

/**
 * Adjust a player's simulation inputs based on the current macro state.
 * This is called before `runSimulation` so the engine operates on
 * modified (event-impacted) inputs.
 *
 * Does NOT mutate the original — returns a new object.
 */
export function applyMarketStateToInputs(
  inputs: SimulationInputs,
  marketState: QuarterMarketState
): SimulationInputs {
  const event = marketState.activeEvent;

  // If no event, inputs pass through with minor macro adjustments
  if (!event) {
    return applyMacroBaseline(inputs, marketState.conditions);
  }

  const { impacts } = event;

  return {
    marketing: { ...inputs.marketing },
    operations: {
      ...inputs.operations,
      productionCapacity: Math.round(
        inputs.operations.productionCapacity * impacts.capacityMultiplier
      ),
    },
    personnel: {
      ...inputs.personnel,
      avgSalary: Math.round(inputs.personnel.avgSalary * impacts.wageMultiplier),
    },
    finance: {
      ...inputs.finance,
      costPerUnit: Math.round(inputs.finance.costPerUnit * impacts.costMultiplier),
    },
  };
}

/**
 * Apply subtle macro-level baseline adjustments even without an event.
 * High inflation → slightly higher costs; low demand → slightly lower target market.
 */
function applyMacroBaseline(
  inputs: SimulationInputs,
  conditions: MacroConditions
): SimulationInputs {
  // Inflation above baseline (2.5%) raises costs slightly
  const inflationPressure = Math.max(0, conditions.inflationRate - 2.5) * 0.01;

  // Consumer demand index below 65 dampens the target market
  const demandFactor = conditions.consumerDemandIndex / 65;

  return {
    marketing: {
      ...inputs.marketing,
      targetMarketSize: Math.round(
        inputs.marketing.targetMarketSize * clamp(demandFactor, 0.7, 1.3)
      ),
    },
    operations: { ...inputs.operations },
    personnel: { ...inputs.personnel },
    finance: {
      ...inputs.finance,
      costPerUnit: Math.round(
        inputs.finance.costPerUnit * (1 + inflationPressure)
      ),
    },
  };
}

/**
 * Adjust the simulation config's economic condition field
 * based on the current macro state.
 */
export function applyMarketStateToConfig(
  config: SimulationConfig,
  marketState: QuarterMarketState
): SimulationConfig {
  const cond = marketState.conditions;

  // Derive economic condition from macro signals
  let economicCondition: "boom" | "stable" | "recession" = "stable";

  if (cond.recession || cond.consumerDemandIndex < 40) {
    economicCondition = "recession";
  } else if (cond.consumerDemandIndex > 75 && cond.inflationRate < 4) {
    economicCondition = "boom";
  }

  // Event-driven overrides
  if (marketState.activeEvent?.type === "recession") {
    economicCondition = "recession";
  } else if (marketState.activeEvent?.type === "tech-boom") {
    economicCondition = "boom";
  }

  return {
    ...config,
    economicCondition,
  };
}

/**
 * Calculate an innovation bonus multiplier for a player.
 * High-innovation players benefit more from tech boom events.
 *
 * @returns bonus score 0–100 to add to demand/quality calculations
 */
export function getInnovationEventBonus(
  marketState: QuarterMarketState,
  qualityScore: number,
  automationLevel: number
): number {
  if (!marketState.activeEvent) return 0;
  const { innovationBonus } = marketState.activeEvent.impacts;
  if (innovationBonus <= 0) return 0;

  // Innovation score: average of quality + automation (0-100)
  const playerInnovation = (qualityScore + automationLevel) / 2;

  // Scale the event bonus by the player's innovation level
  return Math.round((innovationBonus * playerInnovation) / 100);
}

// ═══════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
