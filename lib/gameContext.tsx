"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import type {
  GameState,
  QuarterData,
  SimulationInputs,
  SimulationConfig,
  SimulationResult,
  QuarterMarketState,
} from "./types";
import { generateQuarterMarketState } from "./engine/marketEventEngine";
import { useAuth } from "@/context/AuthContext";
import {
  saveQuarterToFirestore,
  loadGameFromFirestore,
  resetFirestoreGame,
  archiveAndResetGame,
  subscribeToSPQuarters,
} from "./firestoreGameService";
import {
  runPreSaveAudit,
  runPostSaveConsistencyCheck,
  IntegrityError,
} from "./validation/financialIntegrity";

/* ═══════════════════════════════════════════════════════════
   GAME CONTEXT — Multi-quarter progression state engine
   with Firestore persistence per authenticated user.
   ═══════════════════════════════════════════════════════════ */

const TOTAL_QUARTERS = 8;
const STORAGE_KEY = "stratsim-game-state";

/** Derive carry-forward finance values from the last completed quarter. */
function carryForward(history: QuarterData[]): {
  initialCapital: number;
  brandAwareness: number;
} | null {
  if (history.length === 0) return null;
  const last = history[history.length - 1];
  const lastPeriod = last.result.periods[last.result.periods.length - 1];
  return {
    initialCapital: lastPeriod.cumulativeCash,
    brandAwareness: Math.min(100, lastPeriod.brandValue),
  };
}

interface GameContextValue {
  game: GameState;
  /** True while a quarter is being saved to Firestore. */
  isSaving: boolean;
  /** True while loading initial game state from Firestore. */
  isLoading: boolean;
  /** Record a completed quarter and persist to Firestore.
   *  Returns a promise that resolves when Firestore confirms the write. */
  completeQuarter: (
    inputs: SimulationInputs,
    config: SimulationConfig,
    result: SimulationResult
  ) => Promise<void>;
  /** Get carry-forward overrides for the next quarter's defaults. */
  getCarryForward: () => { initialCapital: number; brandAwareness: number } | null;
  /** Get the result for a specific quarter (1-indexed). */
  getQuarterResult: (quarter: number) => QuarterData | undefined;
  /** Get cumulative totals across all completed quarters. */
  getCumulativeTotals: () => {
    totalRevenue: number;
    totalCosts: number;
    totalProfit: number;
    avgSharePrice: number;
    latestSharePrice: number;
    avgMarketShare: number;
    avgESG: number;
    avgRisk: number;
  };
  /** Get the current quarter's market state (macro conditions + active event). */
  getCurrentMarketState: () => QuarterMarketState;
  /** Get market state for a specific quarter. */
  getMarketState: (quarter: number) => QuarterMarketState | undefined;
  /** Reset the entire game back to Q1. */
  resetGame: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function initialState(): GameState {
  return {
    currentQuarter: 1,
    totalQuarters: TOTAL_QUARTERS,
    history: [],
    isComplete: false,
    marketHistory: [],
  };
}

/* ── SessionStorage helpers (fallback / offline cache) ──── */

function saveToStorage(state: GameState) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable
  }
}

function loadFromStorage(): GameState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GameState;
      if (
        typeof parsed.currentQuarter === "number" &&
        Array.isArray(parsed.history)
      ) {
        return parsed;
      }
    }
  } catch {
    // Corrupted
  }
  return null;
}

/* ── Provider Component ──────────────────────────────────── */

export function GameProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [game, setGame] = useState<GameState>(initialState);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const initialLoadDone = useRef(false);

  // ── Load game from Firestore on mount / user change ────
  useEffect(() => {
    if (!user) {
      // Not authenticated — load from session storage as fallback
      const cached = loadFromStorage();
      if (cached) setGame(cached);
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        const firestoreState = await loadGameFromFirestore(user!.uid);
        if (cancelled) return;

        if (firestoreState && firestoreState.history.length > 0) {
          setGame(firestoreState);
          saveToStorage(firestoreState);
        } else {
          const cached = loadFromStorage();
          if (cached && cached.history.length > 0) {
            setGame(cached);
          }
        }
      } catch (err) {
        console.error("[GameContext] Failed to load from Firestore:", err);
        const cached = loadFromStorage();
        if (cached && !cancelled) setGame(cached);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
          initialLoadDone.current = true;
        }
      }
    }

    load();
    return () => { cancelled = true; };
  }, [user]);

  // ── Real-time listener: sync quarter history from Firestore ──
  useEffect(() => {
    if (!user || !initialLoadDone.current) return;

    const unsubscribe = subscribeToSPQuarters(user.uid, (quarters) => {
      if (quarters.length === 0) return;

      setGame((prev) => {
        // Only update if Firestore has more quarters than local
        if (quarters.length <= prev.history.length) return prev;

        const newState: GameState = {
          ...prev,
          history: quarters,
          currentQuarter: quarters.length + 1,
          isComplete: quarters.length >= prev.totalQuarters,
        };
        saveToStorage(newState);
        return newState;
      });
    });

    return () => unsubscribe();
  }, [user]);

  // ── Persist to sessionStorage on every change ──────────
  useEffect(() => {
    saveToStorage(game);
  }, [game]);

  // ── Complete quarter with Firestore persistence ────────
  const completeQuarter = useCallback(
    async (
      inputs: SimulationInputs,
      config: SimulationConfig,
      result: SimulationResult
    ): Promise<void> => {
      const quarterData: QuarterData = {
        quarter: game.currentQuarter,
        inputs,
        config,
        result,
      };

      const newHistory = [...game.history, quarterData];
      const nextQuarter = game.currentQuarter + 1;
      const isComplete = nextQuarter > game.totalQuarters;

      // Generate market state
      const prevMarketState =
        game.marketHistory.length > 0
          ? game.marketHistory[game.marketHistory.length - 1]
          : null;
      const quarterMarketState = generateQuarterMarketState(
        game.currentQuarter,
        prevMarketState
      );
      const newMarketHistory = [...game.marketHistory, quarterMarketState];

      const newState: GameState = {
        currentQuarter: nextQuarter,
        totalQuarters: game.totalQuarters,
        history: newHistory,
        isComplete,
        marketHistory: newMarketHistory,
      };

      // Update local state immediately
      setGame(newState);
      saveToStorage(newState);

      // Legacy sessionStorage keys
      try {
        sessionStorage.setItem("simulation-result", JSON.stringify(result));
        sessionStorage.setItem("simulation-inputs", JSON.stringify(inputs));
        sessionStorage.setItem("simulation-config", JSON.stringify(config));
      } catch {
        // Silently ignore
      }

      // ── PRE-SAVE DATA INTEGRITY AUDIT ──────────────────
      // Runs all validators; throws IntegrityError on failure
      // which prevents the Firestore write from proceeding.
      runPreSaveAudit({
        inputs,
        config,
        computedResult: result,
        newGameState: newState,
      });

      // Persist to Firestore (await confirmation before resolving)
      if (user) {
        setIsSaving(true);
        try {
          await saveQuarterToFirestore(user.uid, newState, quarterData);

          // ── POST-SAVE CONSISTENCY CHECK ──────────────────
          // Fire-and-forget: re-read stored history and compare.
          // Warnings are logged but never crash the UI.
          loadGameFromFirestore(user.uid)
            .then((storedGame) => {
              if (storedGame) {
                const check = runPostSaveConsistencyCheck(
                  storedGame.history,
                  newState.history
                );
                if (!check.passed) {
                  console.warn(
                    "[GameContext] Post-save consistency warnings:",
                    check.warnings
                  );
                }
              }
            })
            .catch((err) => {
              console.warn("[GameContext] Post-save consistency check failed:", err);
            });
        } catch (err) {
          console.error("[GameContext] Failed to save quarter to Firestore:", err);
          throw err; // propagate so caller can show error toast
        } finally {
          setIsSaving(false);
        }
      }

      window.dispatchEvent(new Event("simulation-complete"));
    },
    [game, user]
  );

  const getCarryForward = useCallback(() => {
    return carryForward(game.history);
  }, [game.history]);

  const getQuarterResult = useCallback(
    (quarter: number) => {
      return game.history.find((q) => q.quarter === quarter);
    },
    [game.history]
  );

  const getCumulativeTotals = useCallback(() => {
    const h = game.history;
    if (h.length === 0) {
      return {
        totalRevenue: 0,
        totalCosts: 0,
        totalProfit: 0,
        avgSharePrice: 0,
        latestSharePrice: 0,
        avgMarketShare: 0,
        avgESG: 0,
        avgRisk: 0,
      };
    }

    const totalRevenue = h.reduce((s, q) => s + q.result.summary.totalRevenue, 0);
    const totalCosts = h.reduce((s, q) => s + q.result.summary.totalCosts, 0);
    const totalProfit = h.reduce((s, q) => s + q.result.summary.totalProfit, 0);
    const avgSharePrice =
      h.reduce((s, q) => s + q.result.summary.sharePrice, 0) / h.length;
    const latestSharePrice = h[h.length - 1].result.summary.sharePrice;
    const avgMarketShare =
      h.reduce((s, q) => s + q.result.summary.avgMarketShare, 0) / h.length;
    const avgESG =
      h.reduce((s, q) => s + q.result.summary.esgScore, 0) / h.length;
    const avgRisk =
      h.reduce((s, q) => s + q.result.summary.riskIndex, 0) / h.length;

    return {
      totalRevenue,
      totalCosts,
      totalProfit,
      avgSharePrice: Math.round(avgSharePrice * 100) / 100,
      latestSharePrice,
      avgMarketShare: Math.round(avgMarketShare * 100) / 100,
      avgESG: Math.round(avgESG),
      avgRisk: Math.round(avgRisk),
    };
  }, [game.history]);

  const resetGame = useCallback(() => {
    const wasComplete = game.isComplete;
    const hadHistory = game.history.length > 0;

    const fresh = initialState();
    setGame(fresh);
    saveToStorage(fresh);

    try {
      sessionStorage.removeItem("simulation-result");
      sessionStorage.removeItem("simulation-inputs");
      sessionStorage.removeItem("simulation-config");
    } catch {
      // Silently ignore
    }

    if (user && hadHistory) {
      // Archive completed/in-progress games to preserve data, then clear
      if (wasComplete) {
        archiveAndResetGame(user.uid).catch((err) => {
          console.error("[GameContext] Failed to archive game:", err);
        });
      } else {
        // In-progress game — still archive so data isn't lost
        archiveAndResetGame(user.uid).catch((err) => {
          console.error("[GameContext] Failed to archive game:", err);
        });
      }
    } else if (user) {
      // No history — just reset Firestore cleanly
      resetFirestoreGame(user.uid).catch((err) => {
        console.error("[GameContext] Failed to reset Firestore game:", err);
      });
    }
  }, [user, game.isComplete, game.history.length]);

  const getCurrentMarketState = useCallback((): QuarterMarketState => {
    const prevState =
      game.marketHistory.length > 0
        ? game.marketHistory[game.marketHistory.length - 1]
        : null;
    return generateQuarterMarketState(game.currentQuarter, prevState);
  }, [game.currentQuarter, game.marketHistory]);

  const getMarketState = useCallback(
    (quarter: number): QuarterMarketState | undefined => {
      return game.marketHistory.find((m) => m.quarter === quarter);
    },
    [game.marketHistory]
  );

  return (
    <GameContext.Provider
      value={{
        game,
        isSaving,
        isLoading,
        completeQuarter,
        getCarryForward,
        getQuarterResult,
        getCumulativeTotals,
        getCurrentMarketState,
        getMarketState,
        resetGame,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

/* ── Hook ─────────────────────────────────────────────────── */

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error("useGame must be used within a <GameProvider>");
  }
  return ctx;
}
