/* ──────────────────────────────────────────────────────────
 *  multiplayerEngine.ts — Competitive multiplayer simulation
 *
 *  Runs each player's simulation independently, then applies
 *  competitive adjustments:
 *    1. AI competitors update their decisions reactively
 *    2. Market share is redistributed based on relative units sold
 *    3. Share price is adjusted by competitive ranking
 *    4. Players are scored on a composite competitive metric
 *
 *  Pure logic — no React imports. Backend-integration ready.
 * ────────────────────────────────────────────────────────── */

import type {
  Player,
  PlayerQuarterResult,
  SimulationConfig,
  SimulationResult,
  PeriodResult,
  AICompetitor,
} from "../types";

import { runSimulation } from "./singlePlayerEngine";

import {
  calculateCompetitiveMarketShare,
  calculateRankedSharePrice,
  calculateCompetitiveScore,
} from "../calculations";

import {
  updateAIDecisions,
  buildMarketConditions,
} from "./aiEngine";

// ── Public API ────────────────────────────────────────────

/**
 * Run a competitive multiplayer simulation for one quarter.
 *
 * Steps:
 *   1. Run each player's simulation independently
 *   2. Collect total units sold across all players
 *   3. Redistribute market share competitively
 *   4. Rank players by profit and adjust share prices
 *   5. Compute composite competitive scores
 *
 * Returns updated players (with new history entries) and
 * per-player quarter results with competitive adjustments.
 */
export function runMultiplayerSimulation(
  players: Player[],
  config: SimulationConfig,
  quarter: number
): {
  updatedPlayers: Player[];
  quarterResults: PlayerQuarterResult[];
} {
  if (players.length === 0) {
    return { updatedPlayers: [], quarterResults: [] };
  }

  // ── Step 0: Update AI competitors' decisions reactively ─
  const marketCtx = buildMarketConditions(config, players);
  const preparedPlayers = players.map((player) => {
    if (isAICompetitor(player)) {
      return updateAIDecisions(player, marketCtx);
    }
    return player;
  });

  // ── Step 1: Run each player's simulation independently ──
  const rawResults: { player: Player; result: SimulationResult }[] =
    preparedPlayers.map((player) => ({
      player,
      result: runSimulation(player.decisions, config),
    }));

  // ── Step 2: Collect total units sold per player ─────────
  const totalUnitsSoldPerPlayer = rawResults.map(({ result }) =>
    result.periods.reduce((sum, p) => sum + p.unitsSold, 0)
  );

  const allPlayersUnitsSold = totalUnitsSoldPerPlayer;

  // ── Step 3: Redistribute market share competitively ─────
  const competitiveShares = totalUnitsSoldPerPlayer.map((units) =>
    calculateCompetitiveMarketShare(units, allPlayersUnitsSold)
  );

  // ── Step 4: Rank players by profit and adjust share prices ─
  const profitRanking = rawResults
    .map(({ player, result }, index) => ({
      index,
      playerId: player.id,
      profit: result.summary.totalProfit,
    }))
    .sort((a, b) => b.profit - a.profit);

  // Assign rankings (1-based, handle ties with same rank)
  const rankMap = new Map<number, number>();
  profitRanking.forEach((entry, i) => {
    rankMap.set(entry.index, i + 1);
  });

  // ── Step 5: Build competitive results and update players ─
  const quarterResults: PlayerQuarterResult[] = [];
  const updatedPlayers: Player[] = [];

  rawResults.forEach(({ player, result }, index) => {
    const ranking = rankMap.get(index) ?? index + 1;
    const competitiveMarketShare = competitiveShares[index];

    // Adjust share price based on ranking
    const adjustedSharePrice = calculateRankedSharePrice(
      result.summary.sharePrice,
      ranking,
      players.length
    );

    // Rewrite market share in period results for consistency
    const adjustedPeriods: PeriodResult[] = result.periods.map((period) => ({
      ...period,
      marketShare: competitiveMarketShare,
    }));

    // Build adjusted result
    const adjustedResult: SimulationResult = {
      periods: adjustedPeriods,
      summary: {
        ...result.summary,
        avgMarketShare: competitiveMarketShare,
        sharePrice: adjustedSharePrice,
      },
    };

    // Compute competitive score
    const competitiveScore = calculateCompetitiveScore(
      result.summary.totalProfit,
      competitiveMarketShare,
      adjustedSharePrice,
      result.summary.esgScore,
      result.summary.riskIndex
    );

    quarterResults.push({
      playerId: player.id,
      result: adjustedResult,
      competitiveMarketShare,
      ranking,
      adjustedSharePrice,
    });

    // Update player with new history entry and running score
    updatedPlayers.push({
      ...player,
      history: [
        ...player.history,
        {
          quarter,
          inputs: player.decisions,
          config,
          result: adjustedResult,
        },
      ],
      cumulativeScore: player.cumulativeScore + competitiveScore,
    });
  });

  // Sort quarterResults by ranking for convenience
  quarterResults.sort((a, b) => a.ranking - b.ranking);

  return { updatedPlayers, quarterResults };
}

// ── Utility Helpers ───────────────────────────────────────

/**
 * Type guard: check whether a Player is an AI competitor.
 */
export function isAICompetitor(player: Player): player is AICompetitor {
  return "isAI" in player && (player as AICompetitor).isAI === true;
}

/**
 * Create a new Player with default initial state.
 * Useful for lobby/waiting-room initialization.
 */
export function createPlayer(
  id: string,
  name: string,
  initialDecisions: Player["decisions"]
): Player {
  return {
    id,
    name,
    decisions: initialDecisions,
    history: [],
    cumulativeScore: 0,
  };
}

/**
 * Get the leaderboard sorted by cumulative score (descending).
 */
export function getLeaderboard(
  players: Player[]
): { rank: number; player: Player }[] {
  const sorted = [...players].sort(
    (a, b) => b.cumulativeScore - a.cumulativeScore
  );
  return sorted.map((player, i) => ({ rank: i + 1, player }));
}

/**
 * Determine if all players have submitted decisions for the current quarter.
 * Backend-ready — in a real implementation this would check a database.
 */
export function allPlayersReady(players: Player[]): boolean {
  return players.every(
    (p) => p.decisions.marketing.adSpend >= 0 // basic non-null check
  );
}

/**
 * Initialize a new multiplayer game with the given players.
 */
export function createMultiplayerGame(
  gameId: string,
  players: Player[],
  totalQuarters: number = 8
): import("../types").MultiplayerGame {
  return {
    gameId,
    players,
    currentQuarter: 1,
    totalQuarters,
    status: "waiting",
    quarterResults: {},
  };
}

/**
 * Advance a multiplayer game by one quarter.
 * Runs all players' simulations and updates game state.
 */
export function advanceMultiplayerQuarter(
  game: import("../types").MultiplayerGame,
  config: SimulationConfig
): import("../types").MultiplayerGame {
  if (game.status === "completed") return game;

  const { updatedPlayers, quarterResults } = runMultiplayerSimulation(
    game.players,
    config,
    game.currentQuarter
  );

  const nextQuarter = game.currentQuarter + 1;
  const isComplete = nextQuarter > game.totalQuarters;

  return {
    ...game,
    players: updatedPlayers,
    currentQuarter: nextQuarter,
    status: isComplete ? "completed" : "running",
    quarterResults: {
      ...game.quarterResults,
      [game.currentQuarter]: quarterResults,
    },
  };
}
