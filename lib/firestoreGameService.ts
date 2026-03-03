/* ──────────────────────────────────────────────────────────
 *  firestoreGameService.ts — Single-player game persistence
 *
 *  Saves and loads game state per user. Each user has one
 *  active single-player game stored at:
 *
 *    /singlePlayerGames/{userId}
 *    /singlePlayerGames/{userId}/quarters/{quarterNumber}
 *
 *  This is separate from multiplayer (firestoreService.ts).
 *  Pure data layer — no React.
 * ────────────────────────────────────────────────────────── */

import {
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  writeBatch,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import type {
  GameState,
  QuarterData,
  QuarterMarketState,
} from "./types";

// ── Constants ─────────────────────────────────────────────

const COLLECTION = "singlePlayerGames";
const QUARTERS_SUB = "quarters";
const ARCHIVE_SUB = "archivedGames";
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 800;

// ── Interfaces ────────────────────────────────────────────

/** Top-level game document stored in Firestore. */
export interface FirestoreSPGame {
  userId: string;
  currentQuarter: number;
  totalQuarters: number;
  isComplete: boolean;
  marketHistory: QuarterMarketState[];
  updatedAt: number;
  createdAt: number;
}

/** Quarter sub-document stored in Firestore. */
export interface FirestoreSPQuarter {
  quarter: number;
  data: QuarterData;
  savedAt: number;
}

// ── Helpers ───────────────────────────────────────────────

async function withRetry<T>(
  fn: () => Promise<T>,
  retries = MAX_RETRIES
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < retries - 1) {
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

// ═══════════════════════════════════════════════════════════
//  WRITE OPERATIONS
// ═══════════════════════════════════════════════════════════

/**
 * Save a completed quarter to Firestore.
 * Uses a batch write to atomically update both the game doc
 * and the quarter sub-document.
 *
 * @returns Promise that resolves when Firestore confirms the write.
 */
export async function saveQuarterToFirestore(
  userId: string,
  gameState: GameState,
  quarterData: QuarterData
): Promise<void> {
  return withRetry(async () => {
    const batch = writeBatch(db);

    // 1. Upsert top-level game document
    const gameRef = doc(db, COLLECTION, userId);
    const gameDoc: FirestoreSPGame = {
      userId,
      currentQuarter: gameState.currentQuarter,
      totalQuarters: gameState.totalQuarters,
      isComplete: gameState.isComplete,
      marketHistory: gameState.marketHistory,
      updatedAt: Date.now(),
      createdAt: Date.now(), // will be overwritten on first create only
    };

    // Check if exists to preserve createdAt
    const existingSnap = await getDoc(gameRef);
    if (existingSnap.exists()) {
      const existing = existingSnap.data() as FirestoreSPGame;
      gameDoc.createdAt = existing.createdAt;
    }

    batch.set(gameRef, gameDoc);

    // 2. Write quarter sub-document
    const quarterRef = doc(
      db,
      COLLECTION,
      userId,
      QUARTERS_SUB,
      String(quarterData.quarter)
    );
    const quarterDoc: FirestoreSPQuarter = {
      quarter: quarterData.quarter,
      data: quarterData,
      savedAt: Date.now(),
    };
    batch.set(quarterRef, quarterDoc);

    // 3. Commit atomically
    await batch.commit();
  });
}

/**
 * Reset (delete) the user's single-player game from Firestore.
 * Only called internally after archiving — not for external use.
 */
async function deleteCurrentGame(userId: string): Promise<void> {
  // Delete all quarter sub-documents first
  const quartersRef = collection(db, COLLECTION, userId, QUARTERS_SUB);
  const quartersSnap = await getDocs(quartersRef);

  const batch = writeBatch(db);
  quartersSnap.forEach((d) => {
    batch.delete(d.ref);
  });

  // Delete the game document itself
  batch.delete(doc(db, COLLECTION, userId));

  await batch.commit();
}

/**
 * Reset (delete) the user's single-player game from Firestore.
 * Use archiveAndResetGame() instead if you want to preserve data.
 */
export async function resetFirestoreGame(userId: string): Promise<void> {
  return withRetry(() => deleteCurrentGame(userId));
}

/**
 * Archive the current completed game to a sub-collection, then reset
 * the active game slot. This preserves all historical data while
 * allowing the user to start a fresh game.
 *
 * Archive path: /singlePlayerGames/{userId}/archivedGames/{gameId}
 * Each archived game stores: game metadata + inline quarters array.
 */
export async function archiveAndResetGame(userId: string): Promise<void> {
  return withRetry(async () => {
    const gameRef = doc(db, COLLECTION, userId);
    const gameSnap = await getDoc(gameRef);

    // Nothing to archive — just make sure we're clean
    if (!gameSnap.exists()) return;

    const gameDoc = gameSnap.data() as FirestoreSPGame;

    // Load all quarter sub-documents
    const quartersRef = collection(db, COLLECTION, userId, QUARTERS_SUB);
    const quartersSnap = await getDocs(query(quartersRef, orderBy("quarter")));
    const quarters: FirestoreSPQuarter[] = [];
    quartersSnap.forEach((d) => {
      quarters.push(d.data() as FirestoreSPQuarter);
    });

    // Create a unique archive ID based on timestamp
    const archiveId = `game-${gameDoc.createdAt || Date.now()}`;
    const archiveRef = doc(
      db,
      COLLECTION,
      userId,
      ARCHIVE_SUB,
      archiveId
    );

    // Write the archived game (flat document with inline quarters)
    await setDoc(archiveRef, {
      ...gameDoc,
      quarters: quarters.map((q) => q.data),
      archivedAt: Date.now(),
    });

    // Now delete the active game + quarter sub-docs
    await deleteCurrentGame(userId);
  });
}

// ═══════════════════════════════════════════════════════════
//  READ OPERATIONS
// ═══════════════════════════════════════════════════════════

/**
 * Load the full game state from Firestore for a given user.
 * Returns null if no saved game exists.
 */
export async function loadGameFromFirestore(
  userId: string
): Promise<GameState | null> {
  const gameRef = doc(db, COLLECTION, userId);
  const gameSnap = await getDoc(gameRef);

  if (!gameSnap.exists()) return null;

  const gameDoc = gameSnap.data() as FirestoreSPGame;

  // Load all quarter sub-documents
  const quartersRef = collection(db, COLLECTION, userId, QUARTERS_SUB);
  const quartersSnap = await getDocs(query(quartersRef, orderBy("quarter")));

  const history: QuarterData[] = [];
  quartersSnap.forEach((d) => {
    const qDoc = d.data() as FirestoreSPQuarter;
    history.push(qDoc.data);
  });

  return {
    currentQuarter: gameDoc.currentQuarter,
    totalQuarters: gameDoc.totalQuarters,
    history,
    isComplete: gameDoc.isComplete,
    marketHistory: gameDoc.marketHistory ?? [],
  };
}

// ═══════════════════════════════════════════════════════════
//  REAL-TIME LISTENERS
// ═══════════════════════════════════════════════════════════

/**
 * Subscribe to real-time updates of the game document.
 * Fires the callback whenever the game doc changes.
 *
 * @returns unsubscribe function
 */
export function subscribeToSPGame(
  userId: string,
  callback: (game: FirestoreSPGame | null) => void
): Unsubscribe {
  const gameRef = doc(db, COLLECTION, userId);
  return onSnapshot(
    gameRef,
    (snap) => {
      if (snap.exists()) {
        callback(snap.data() as FirestoreSPGame);
      } else {
        callback(null);
      }
    },
    (error) => {
      console.error("[FirestoreGameService] Game subscription error:", error);
      callback(null);
    }
  );
}

/**
 * Subscribe to real-time updates of all quarter sub-documents.
 * Fires the callback whenever any quarter changes (including new ones).
 *
 * @returns unsubscribe function
 */
export function subscribeToSPQuarters(
  userId: string,
  callback: (quarters: QuarterData[]) => void
): Unsubscribe {
  const quartersRef = collection(db, COLLECTION, userId, QUARTERS_SUB);
  return onSnapshot(
    query(quartersRef, orderBy("quarter")),
    (snap) => {
      const quarters: QuarterData[] = [];
      snap.forEach((d) => {
        const qDoc = d.data() as FirestoreSPQuarter;
        quarters.push(qDoc.data);
      });
      callback(quarters);
    },
    (error) => {
      console.error("[FirestoreGameService] Quarters subscription error:", error);
      callback([]);
    }
  );
}
