/* ──────────────────────────────────────────────────────────
 *  simulationEngine.ts — Backward-compatible barrel file
 *
 *  The actual engine logic now lives in:
 *    /lib/engine/singlePlayerEngine.ts  (single-player)
 *    /lib/engine/multiplayerEngine.ts   (multiplayer)
 *    /lib/engine/aiEngine.ts            (AI competitors)
 *
 *  This file re-exports everything so existing imports
 *  like `import { runSimulation } from "@/lib/simulationEngine"`
 *  continue to work without changes.
 * ────────────────────────────────────────────────────────── */

// Single-player (existing consumers)
export { runSimulation } from "./engine/singlePlayerEngine";

// Multiplayer (new consumers)
export {
  runMultiplayerSimulation,
  createPlayer,
  getLeaderboard,
  allPlayersReady,
  createMultiplayerGame,
  advanceMultiplayerQuarter,
  isAICompetitor,
} from "./engine/multiplayerEngine";

// AI competitor engine
export {
  generateAIDecisions,
  getStrategyProfile,
  createAICompetitor,
  updateAIDecisions,
  buildMarketConditions,
} from "./engine/aiEngine";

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
} from "./engine/marketEventEngine";
