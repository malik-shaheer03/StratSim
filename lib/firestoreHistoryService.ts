/* ──────────────────────────────────────────────────────────
 *  firestoreHistoryService.ts — Read & manage archived games
 *
 *  Archive path:
 *    /singlePlayerGames/{userId}/archivedGames/{gameId}
 *
 *  Each archived doc contains:
 *    - userId, currentQuarter, totalQuarters, isComplete
 *    - marketHistory[], quarters[] (inline QuarterData[])
 *    - createdAt, updatedAt, archivedAt
 *
 *  Pure data layer — no React.
 * ────────────────────────────────────────────────────────── */

import {
  collection,
  doc,
  getDocs,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import type { QuarterData, QuarterMarketState } from "./types";

// ── Constants ─────────────────────────────────────────────

const COLLECTION = "singlePlayerGames";
const ARCHIVE_SUB = "archivedGames";

// ── Interfaces ────────────────────────────────────────────

/** Shape of an archived game document in Firestore. */
export interface ArchivedGame {
  /** Firestore document ID (e.g. "game-1709512345678") */
  id: string;
  userId: string;
  currentQuarter: number;
  totalQuarters: number;
  isComplete: boolean;
  marketHistory: QuarterMarketState[];
  quarters: QuarterData[];
  createdAt: number;
  updatedAt: number;
  archivedAt: number;
}

// ── READ: fetch all archived games ────────────────────────

/**
 * Load all archived games for a user, sorted newest first.
 */
export async function loadArchivedGames(
  userId: string
): Promise<ArchivedGame[]> {
  const archiveRef = collection(db, COLLECTION, userId, ARCHIVE_SUB);
  const snap = await getDocs(query(archiveRef, orderBy("archivedAt", "desc")));

  const games: ArchivedGame[] = [];
  snap.forEach((d) => {
    games.push({ id: d.id, ...d.data() } as ArchivedGame);
  });
  return games;
}

// ── REAL-TIME: subscribe to archived games ────────────────

/**
 * Subscribe to real-time updates of archived games.
 * @returns unsubscribe function
 */
export function subscribeToArchivedGames(
  userId: string,
  callback: (games: ArchivedGame[]) => void
): Unsubscribe {
  const archiveRef = collection(db, COLLECTION, userId, ARCHIVE_SUB);
  return onSnapshot(
    query(archiveRef, orderBy("archivedAt", "desc")),
    (snap) => {
      const games: ArchivedGame[] = [];
      snap.forEach((d) => {
        games.push({ id: d.id, ...d.data() } as ArchivedGame);
      });
      callback(games);
    },
    (error) => {
      console.error("[HistoryService] Subscription error:", error);
      callback([]);
    }
  );
}

// ── DELETE: remove an archived game ───────────────────────

/**
 * Permanently delete an archived game.
 */
export async function deleteArchivedGame(
  userId: string,
  gameId: string
): Promise<void> {
  const archiveRef = doc(db, COLLECTION, userId, ARCHIVE_SUB, gameId);
  await deleteDoc(archiveRef);
}
