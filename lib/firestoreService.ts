/* ──────────────────────────────────────────────────────────
 *  firestoreService.ts — Firestore CRUD for multiplayer games
 *
 *  This is the database access layer. All Firestore reads/writes
 *  for the game session flow live here:
 *
 *    • createGame()       — host creates a new game
 *    • joinGame()         — player joins with game ID
 *    • submitDecisions()  — player locks in quarterly decisions
 *    • advanceQuarter()   — host advances (runs engine, writes results)
 *    • subscribeToGame()  — real-time listener via onSnapshot
 *    • subscribeToPlayers() — real-time player list listener
 *
 *  Pure data layer — no React. Import into hooks/components.
 * ────────────────────────────────────────────────────────── */

import {
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  arrayUnion,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import type {
  SimulationInputs,
  SimulationConfig,
  FirestoreGame,
  FirestorePlayer,
  FirestoreQuarterResult,
  PlayerQuarterResult,
  QuarterData,
  Player,
} from "./types";
import {
  DEFAULT_MARKETING,
  DEFAULT_OPERATIONS,
  DEFAULT_PERSONNEL,
  DEFAULT_FINANCE,
  DEFAULT_CONFIG,
} from "./constants";
import { runMultiplayerSimulation } from "./engine/multiplayerEngine";

// ═══════════════════════════════════════════════════════════
//  1. GAME CREATION
// ═══════════════════════════════════════════════════════════

/**
 * Generate a short, human-readable game code (6 chars).
 */
function generateGameCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous I/1/O/0
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Create a new multiplayer game and add the host as the first player.
 *
 * @returns the new game ID (code)
 */
export async function createGame(
  hostId: string,
  hostName: string,
  config: SimulationConfig = DEFAULT_CONFIG,
  totalQuarters: number = 8
): Promise<string> {
  const gameId = generateGameCode();
  const now = Date.now();

  const gameDoc: FirestoreGame = {
    gameId,
    hostId,
    hostName,
    status: "waiting",
    currentQuarter: 1,
    totalQuarters,
    config,
    createdAt: now,
    updatedAt: now,
    playerIds: [hostId],
    playerCount: 1,
  };

  // Write game document
  await setDoc(doc(db, "games", gameId), gameDoc);

  // Add host as first player in subcollection
  const hostPlayer: FirestorePlayer = {
    userId: hostId,
    displayName: hostName,
    decisions: {
      marketing: DEFAULT_MARKETING,
      operations: DEFAULT_OPERATIONS,
      personnel: DEFAULT_PERSONNEL,
      finance: DEFAULT_FINANCE,
    },
    submitted: false,
    cumulativeScore: 0,
    history: [],
    joinedAt: now,
  };

  await setDoc(doc(db, "games", gameId, "players", hostId), hostPlayer);

  return gameId;
}

// ═══════════════════════════════════════════════════════════
//  2. JOIN GAME
// ═══════════════════════════════════════════════════════════

/**
 * Join an existing game by game ID.
 * Validates the game exists and is in "waiting" status.
 *
 * @throws Error if game doesn't exist or is already running.
 */
export async function joinGame(
  gameId: string,
  userId: string,
  displayName: string
): Promise<FirestoreGame> {
  const gameRef = doc(db, "games", gameId);
  const gameSnap = await getDoc(gameRef);

  if (!gameSnap.exists()) {
    throw new Error(`Game "${gameId}" not found.`);
  }

  const gameData = gameSnap.data() as FirestoreGame;

  if (gameData.status !== "waiting") {
    throw new Error("This game has already started.");
  }

  // Check if player already in game
  if (gameData.playerIds.includes(userId)) {
    return gameData; // already joined, idempotent
  }

  // Add player to game document
  await updateDoc(gameRef, {
    playerIds: arrayUnion(userId),
    playerCount: gameData.playerCount + 1,
    updatedAt: Date.now(),
  });

  // Create player subcollection document
  const playerDoc: FirestorePlayer = {
    userId,
    displayName,
    decisions: {
      marketing: DEFAULT_MARKETING,
      operations: DEFAULT_OPERATIONS,
      personnel: DEFAULT_PERSONNEL,
      finance: DEFAULT_FINANCE,
    },
    submitted: false,
    cumulativeScore: 0,
    history: [],
    joinedAt: Date.now(),
  };

  await setDoc(doc(db, "games", gameId, "players", userId), playerDoc);

  return { ...gameData, playerIds: [...gameData.playerIds, userId], playerCount: gameData.playerCount + 1 };
}

// ═══════════════════════════════════════════════════════════
//  3. SUBMIT DECISIONS
// ═══════════════════════════════════════════════════════════

/**
 * Submit (lock in) a player's decisions for the current quarter.
 * Only the owning player can call this (enforced by security rules).
 */
export async function submitDecisions(
  gameId: string,
  userId: string,
  decisions: SimulationInputs
): Promise<void> {
  const playerRef = doc(db, "games", gameId, "players", userId);

  await updateDoc(playerRef, {
    decisions,
    submitted: true,
  });

  // Update game timestamp
  await updateDoc(doc(db, "games", gameId), {
    updatedAt: Date.now(),
  });
}

// ═══════════════════════════════════════════════════════════
//  4. CHECK ALL SUBMITTED
// ═══════════════════════════════════════════════════════════

/**
 * Check if all players have submitted decisions.
 */
export async function checkAllSubmitted(gameId: string): Promise<boolean> {
  const playersSnap = await getDocs(
    collection(db, "games", gameId, "players")
  );

  return playersSnap.docs.every((d) => {
    const data = d.data() as FirestorePlayer;
    return data.submitted;
  });
}

// ═══════════════════════════════════════════════════════════
//  5. ADVANCE QUARTER (HOST ONLY)
// ═══════════════════════════════════════════════════════════

/**
 * Run the simulation engine for all players and advance to the next quarter.
 *
 * This is the core game loop:
 *   1. Read all players' decisions from Firestore
 *   2. Build Player[] array for the multiplayer engine
 *   3. Run runMultiplayerSimulation()
 *   4. Write results back to Firestore
 *   5. Advance quarter (or complete game)
 *   6. Reset all players' submitted flags
 *
 * Only the host should call this (enforced by security rules).
 */
export async function advanceQuarter(
  gameId: string,
  hostId: string
): Promise<{ quarterResults: PlayerQuarterResult[]; isComplete: boolean }> {
  // 1. Read game state
  const gameRef = doc(db, "games", gameId);
  const gameSnap = await getDoc(gameRef);
  if (!gameSnap.exists()) throw new Error("Game not found.");

  const gameData = gameSnap.data() as FirestoreGame;

  if (gameData.hostId !== hostId) {
    throw new Error("Only the host can advance the quarter.");
  }
  if (gameData.status === "completed") {
    throw new Error("Game is already completed.");
  }

  // 2. Read all players
  const playersSnap = await getDocs(
    collection(db, "games", gameId, "players")
  );
  const firestorePlayers: (FirestorePlayer & { docId: string })[] = [];
  playersSnap.forEach((d) => {
    firestorePlayers.push({ ...(d.data() as FirestorePlayer), docId: d.id });
  });

  // 3. Build Player[] for engine
  const enginePlayers: Player[] = firestorePlayers.map((fp) => ({
    id: fp.userId,
    name: fp.displayName,
    decisions: fp.decisions,
    history: fp.history,
    cumulativeScore: fp.cumulativeScore,
  }));

  // 4. Run multiplayer simulation
  const { updatedPlayers, quarterResults } = runMultiplayerSimulation(
    enginePlayers,
    gameData.config,
    gameData.currentQuarter
  );

  // 5. Write results back to each player
  for (const updated of updatedPlayers) {
    const playerRef = doc(db, "games", gameId, "players", updated.id);
    await updateDoc(playerRef, {
      history: updated.history,
      cumulativeScore: updated.cumulativeScore,
      submitted: false, // reset for next quarter
    });
  }

  // 6. Write quarter results to subcollection
  const quarterResultDoc: FirestoreQuarterResult = {
    quarter: gameData.currentQuarter,
    results: quarterResults,
    computedAt: Date.now(),
  };
  await setDoc(
    doc(db, "games", gameId, "quarterResults", String(gameData.currentQuarter)),
    quarterResultDoc
  );

  // 7. Advance game state
  const nextQuarter = gameData.currentQuarter + 1;
  const isComplete = nextQuarter > gameData.totalQuarters;

  await updateDoc(gameRef, {
    currentQuarter: nextQuarter,
    status: isComplete ? "completed" : "running",
    updatedAt: Date.now(),
  });

  return { quarterResults, isComplete };
}

// ═══════════════════════════════════════════════════════════
//  6. START GAME (HOST ONLY)
// ═══════════════════════════════════════════════════════════

/**
 * Transition game from "waiting" → "running".
 */
export async function startGame(gameId: string, hostId: string): Promise<void> {
  const gameRef = doc(db, "games", gameId);
  const gameSnap = await getDoc(gameRef);
  if (!gameSnap.exists()) throw new Error("Game not found.");

  const gameData = gameSnap.data() as FirestoreGame;
  if (gameData.hostId !== hostId) throw new Error("Only the host can start the game.");
  if (gameData.status !== "waiting") throw new Error("Game has already started.");

  await updateDoc(gameRef, {
    status: "running",
    updatedAt: Date.now(),
  });
}

// ═══════════════════════════════════════════════════════════
//  7. REAL-TIME LISTENERS
// ═══════════════════════════════════════════════════════════

/**
 * Subscribe to real-time game state updates.
 * Fires callback on every change to the game document.
 *
 * @returns unsubscribe function
 */
export function subscribeToGame(
  gameId: string,
  callback: (game: FirestoreGame | null) => void
): Unsubscribe {
  const gameRef = doc(db, "games", gameId);
  return onSnapshot(
    gameRef,
    (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as FirestoreGame);
      } else {
        callback(null);
      }
    },
    (error) => {
      console.error("[Firestore] Game subscription error:", error);
      callback(null);
    }
  );
}

/**
 * Subscribe to real-time player list updates.
 * Fires callback whenever any player document changes.
 *
 * @returns unsubscribe function
 */
export function subscribeToPlayers(
  gameId: string,
  callback: (players: FirestorePlayer[]) => void
): Unsubscribe {
  const playersRef = collection(db, "games", gameId, "players");
  return onSnapshot(
    query(playersRef),
    (snapshot) => {
      const players: FirestorePlayer[] = [];
      snapshot.forEach((d) => {
        players.push(d.data() as FirestorePlayer);
      });
      callback(players);
    },
    (error) => {
      console.error("[Firestore] Players subscription error:", error);
      callback([]);
    }
  );
}

/**
 * Subscribe to quarter results in real-time.
 *
 * @returns unsubscribe function
 */
export function subscribeToQuarterResults(
  gameId: string,
  callback: (results: Record<number, PlayerQuarterResult[]>) => void
): Unsubscribe {
  const resultsRef = collection(db, "games", gameId, "quarterResults");
  return onSnapshot(
    query(resultsRef),
    (snapshot) => {
      const all: Record<number, PlayerQuarterResult[]> = {};
      snapshot.forEach((d) => {
        const data = d.data() as FirestoreQuarterResult;
        all[data.quarter] = data.results;
      });
      callback(all);
    },
    (error) => {
      console.error("[Firestore] Quarter results subscription error:", error);
      callback({});
    }
  );
}

// ═══════════════════════════════════════════════════════════
//  8. UTILITY: FETCH GAME (one-time read)
// ═══════════════════════════════════════════════════════════

/**
 * Fetch the current game document (non-realtime).
 */
export async function fetchGame(gameId: string): Promise<FirestoreGame | null> {
  const snap = await getDoc(doc(db, "games", gameId));
  return snap.exists() ? (snap.data() as FirestoreGame) : null;
}

/**
 * Fetch all players in a game (non-realtime).
 */
export async function fetchPlayers(gameId: string): Promise<FirestorePlayer[]> {
  const snap = await getDocs(collection(db, "games", gameId, "players"));
  const players: FirestorePlayer[] = [];
  snap.forEach((d) => players.push(d.data() as FirestorePlayer));
  return players;
}
