/* ──────────────────────────────────────────────────────────
 *  types.ts — Single source of truth for all domain types
 * ────────────────────────────────────────────────────────── */

// ── Simulation Input Sections ─────────────────────────────

export interface MarketingInputs {
  adSpend: number;           // monthly ad budget ($)
  socialMediaBudget: number; // social media spend ($)
  contentMarketing: number;  // content creation spend ($)
  brandAwareness: number;    // 0-100 score
  targetMarketSize: number;  // total addressable market
}

export interface OperationsInputs {
  productionCapacity: number;  // units per month
  qualityScore: number;        // 0-100
  supplyChainEfficiency: number; // 0-100
  automationLevel: number;    // 0-100
  inventoryTurnover: number;  // ratio
}

export interface PersonnelInputs {
  headcount: number;
  avgSalary: number;          // annual per employee ($)
  trainingBudget: number;     // monthly ($)
  employeeSatisfaction: number; // 0-100
  turnoverRate: number;       // 0-100 percentage
}

export interface FinanceInputs {
  initialCapital: number;     // starting cash ($)
  monthlyFixedCosts: number;  // rent, utilities, etc. ($)
  pricePerUnit: number;       // selling price ($)
  costPerUnit: number;        // COGS ($)
  debtLevel: number;          // outstanding debt ($)
  interestRate: number;       // annual % (0-100)
}

// ── Combined Simulation Input ─────────────────────────────

export interface SimulationInputs {
  marketing: MarketingInputs;
  operations: OperationsInputs;
  personnel: PersonnelInputs;
  finance: FinanceInputs;
}

// ── Simulation Configuration ──────────────────────────────

export interface SimulationConfig {
  months: number;              // how many months to simulate
  marketVolatility: number;    // 0-100
  competitorStrength: number;  // 0-100
  economicCondition: "boom" | "stable" | "recession";
}

// ── Period (monthly) Results ──────────────────────────────

export interface PeriodResult {
  month: number;
  revenue: number;
  costs: number;
  profit: number;
  cashFlow: number;
  cumulativeCash: number;
  unitsSold: number;
  marketShare: number;        // 0-100
  customerSatisfaction: number; // 0-100
  employeeProductivity: number; // index
  brandValue: number;          // index 0-100
}

// ── Full Simulation Output ────────────────────────────────

export interface SimulationResult {
  periods: PeriodResult[];
  summary: SimulationSummary;
}

export interface SimulationSummary {
  totalRevenue: number;
  totalCosts: number;
  totalProfit: number;
  avgMarketShare: number;
  avgCustomerSatisfaction: number;
  finalCashPosition: number;
  roi: number;                 // percentage
  breakEvenMonth: number | null;
  peakRevenue: number;
  peakRevenueMonth: number;
  sharePrice: number;          // computed share price
  esgScore: number;            // composite ESG score (0-100)
  riskIndex: number;           // composite risk index (0-100)
}

// ── Quarter / Game State ──────────────────────────────────

/** Snapshot of a single completed quarter. */
export interface QuarterData {
  quarter: number;               // 1-8
  inputs: SimulationInputs;
  config: SimulationConfig;
  result: SimulationResult;
}

/** Global game state for the multi-quarter progression (single-player). */
export interface GameState {
  currentQuarter: number;        // next quarter to play (1-8, then 9 = game over)
  totalQuarters: number;         // always 8
  history: QuarterData[];        // completed quarters
  isComplete: boolean;           // true when currentQuarter > totalQuarters
  marketHistory: QuarterMarketState[]; // macro conditions & events each quarter
}

// ── Player & Multiplayer Models ───────────────────────────

/** A single player in a multiplayer game session. */
export interface Player {
  id: string;
  name: string;
  decisions: SimulationInputs;
  history: QuarterData[];
  cumulativeScore: number;       // running competitive score
}

/** Result of one player's quarter including competitive adjustments. */
export interface PlayerQuarterResult {
  playerId: string;
  result: SimulationResult;
  competitiveMarketShare: number; // adjusted based on all players
  ranking: number;                // 1 = best
  adjustedSharePrice: number;     // share price after ranking bonus/penalty
}

/** Multiplayer game state — backend-ready architecture. */
export interface MultiplayerGame {
  gameId: string;
  players: Player[];
  currentQuarter: number;
  totalQuarters: number;
  status: "waiting" | "running" | "completed";
  quarterResults: Record<number, PlayerQuarterResult[]>; // keyed by quarter number
}

// ── AI Competitor Models ──────────────────────────────────

/** Strategy profile that drives all AI decision-making. */
export interface AIStrategyProfile {
  aggressiveness: number;        // 0-100: how boldly the AI invests/expands
  pricingStrategy: "premium" | "penetration" | "balanced";
  marketingFocus: number;        // 0-100: weight given to marketing spend
  riskTolerance: number;         // 0-100: willingness to carry debt / invest
  innovationFocus: number;       // 0-100: investment in quality, automation, R&D
}

/** Named archetype that pairs a label with its strategy weights. */
export type AIArchetype =
  | "aggressive-growth"
  | "cost-leader"
  | "esg-innovator";

/** Snapshot of current market conditions fed to AI decision logic. */
export interface MarketConditions {
  economicCondition: "boom" | "stable" | "recession";
  marketVolatility: number;      // 0-100
  competitorStrength: number;    // 0-100
  avgCompetitorPrice: number;    // average price across all players
  avgCompetitorMarketShare: number;
  totalMarketDemand: number;     // fixed market size
}

/** A fully-described AI competitor ready for multiplayer games. */
export interface AICompetitor extends Player {
  isAI: true;
  archetype: AIArchetype;
  strategyProfile: AIStrategyProfile;
}

// ── Dynamic Market Events ─────────────────────────────────

/** Macroeconomic state that evolves quarter-to-quarter. */
export interface MacroConditions {
  inflationRate: number;           // percentage (e.g. 2.5 = 2.5%)
  interestRateMacro: number;       // central bank rate (%)
  consumerDemandIndex: number;     // 0-100 index
  supplyShock: boolean;            // true = active supply disruption
  recession: boolean;              // true = recessionary conditions
}

/** Enumeration of all possible market event types. */
export type MarketEventType =
  | "inflation-surge"
  | "recession"
  | "supply-chain-disruption"
  | "tech-boom"
  | "regulatory-change";

/** Severity determines how strongly the event impacts the simulation. */
export type EventSeverity = "mild" | "moderate" | "severe";

/** A single market event that fires in a given quarter. */
export interface MarketEvent {
  type: MarketEventType;
  label: string;                   // human-readable name
  description: string;             // short narrative for UI
  severity: EventSeverity;
  quarter: number;                 // the quarter it occurred in
  impacts: MarketEventImpact;      // numerical impact modifiers
}

/** Quantified impact modifiers applied to the simulation. */
export interface MarketEventImpact {
  costMultiplier: number;          // 1.0 = no change, 1.15 = +15% costs
  wageMultiplier: number;          // multiplied into avg salary
  demandMultiplier: number;        // multiplied into consumer demand index
  capacityMultiplier: number;      // multiplied into production capacity
  riskModifier: number;            // additive adjustment to risk index
  innovationBonus: number;         // additive bonus for high-innovation players
}

/** Snapshot of market state for a given quarter, persisted in game state. */
export interface QuarterMarketState {
  quarter: number;
  conditions: MacroConditions;
  activeEvent: MarketEvent | null;
}

// ── UI / Dashboard ────────────────────────────────────────

export interface MetricCardData {
  label: string;
  value: string | number;
  change?: number;             // percentage change
  prefix?: string;
  suffix?: string;
  trend?: "up" | "down" | "neutral";
  icon?: string;               // icon identifier for the metric
}

export type SimulationStatus = "idle" | "configuring" | "running" | "saving" | "complete" | "error";

// ── Navigation ────────────────────────────────────────────

export interface NavItem {
  label: string;
  href: string;
  icon: string;       // icon identifier key (e.g. "home", "dashboard")
  description?: string; // optional tooltip / subtitle
}

// ── Firebase / Auth / Firestore Models ────────────────────

/** User profile persisted in Firestore users/ collection. */
export interface FirestoreUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  createdAt: number;             // Unix timestamp (ms)
  lastLoginAt: number;           // Unix timestamp (ms)
}

/** Firestore game document: games/{gameId} */
export interface FirestoreGame {
  gameId: string;
  hostId: string;                // uid of the user who created the game
  hostName: string;
  status: "waiting" | "running" | "completed";
  currentQuarter: number;
  totalQuarters: number;
  config: SimulationConfig;
  createdAt: number;             // Unix timestamp (ms)
  updatedAt: number;
  playerIds: string[];           // uids of all participants (for security rules)
  playerCount: number;
}

/** Firestore player sub-document: games/{gameId}/players/{playerId} */
export interface FirestorePlayer {
  userId: string;                // matches auth uid
  displayName: string;
  decisions: SimulationInputs;
  submitted: boolean;            // true when decisions locked for this quarter
  cumulativeScore: number;
  history: QuarterData[];
  joinedAt: number;
}

/** Firestore quarter result sub-document (optional denormalized read) */
export interface FirestoreQuarterResult {
  quarter: number;
  results: PlayerQuarterResult[];
  computedAt: number;
}
