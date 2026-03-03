/* ──────────────────────────────────────────────────────────
 *  engine/index.ts — Barrel export for simulation engines
 *
 *  Clean public API:
 *    import { runSimulation } from "@/lib/engine"
 *    import { runMultiplayerSimulation } from "@/lib/engine"
 *    import { createAICompetitor } from "@/lib/engine"
 * ────────────────────────────────────────────────────────── */

// Single-player engine
export { runSimulation } from "./singlePlayerEngine";

// Multiplayer engine
export {
  runMultiplayerSimulation,
  createPlayer,
  getLeaderboard,
  allPlayersReady,
  createMultiplayerGame,
  advanceMultiplayerQuarter,
  isAICompetitor,
} from "./multiplayerEngine";

// AI competitor engine
export {
  generateAIDecisions,
  getStrategyProfile,
  createAICompetitor,
  updateAIDecisions,
  buildMarketConditions,
} from "./aiEngine";

// Market event engine
export {
  DEFAULT_MACRO_CONDITIONS,
  evolveMacroConditions,
  generateMarketEvent,
  applyEventToConditions,
  generateQuarterMarketState,
  applyMarketStateToInputs,
  applyMarketStateToConfig,
  getInnovationEventBonus,
} from "./marketEventEngine";
