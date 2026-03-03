"use client";

/* ──────────────────────────────────────────────────────────
 *  Multiplayer Lobby — Create/Join/Manage game sessions
 *
 *  Flow:
 *    1. Create a new game (generates code) OR Join with code
 *    2. Real-time player list via onSnapshot
 *    3. Host starts game → all redirect to simulation
 *    4. Players submit decisions → host advances quarter
 * ────────────────────────────────────────────────────────── */

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import SectionHeader from "@/components/ui/SectionHeader";
import {
  createGame,
  joinGame,
  startGame,
  subscribeToGame,
  subscribeToPlayers,
} from "@/lib/firestoreService";
import type { FirestoreGame, FirestorePlayer } from "@/lib/types";

export default function LobbyPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [tab, setTab] = useState<"create" | "join">("create");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Active game state (after creating/joining)
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [gameData, setGameData] = useState<FirestoreGame | null>(null);
  const [players, setPlayers] = useState<FirestorePlayer[]>([]);

  // ── Real-time subscriptions ─────────────────────────────

  useEffect(() => {
    if (!activeGameId) return;

    const unsubGame = subscribeToGame(activeGameId, (data) => {
      setGameData(data);
      // If game started, redirect to simulation
      if (data && data.status === "running") {
        router.push("/simulation");
      }
    });

    const unsubPlayers = subscribeToPlayers(activeGameId, (list) => {
      setPlayers(list);
    });

    return () => {
      unsubGame();
      unsubPlayers();
    };
  }, [activeGameId, router]);

  // ── Create Game ─────────────────────────────────────────

  const handleCreate = useCallback(async () => {
    if (!user) return;
    setError(null);
    setLoading(true);
    try {
      const gameId = await createGame(
        user.uid,
        user.displayName ?? "Host"
      );
      setActiveGameId(gameId);
    } catch (err: any) {
      setError(err?.message ?? "Failed to create game.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  // ── Join Game ───────────────────────────────────────────

  const handleJoin = useCallback(async () => {
    if (!user) return;
    const code = joinCode.trim().toUpperCase();
    if (!code) {
      setError("Please enter a game code.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await joinGame(code, user.uid, user.displayName ?? "Player");
      setActiveGameId(code);
    } catch (err: any) {
      setError(err?.message ?? "Failed to join game.");
    } finally {
      setLoading(false);
    }
  }, [user, joinCode]);

  // ── Start Game (host only) ──────────────────────────────

  const handleStart = useCallback(async () => {
    if (!user || !activeGameId) return;
    setError(null);
    setLoading(true);
    try {
      await startGame(activeGameId, user.uid);
    } catch (err: any) {
      setError(err?.message ?? "Failed to start game.");
    } finally {
      setLoading(false);
    }
  }, [user, activeGameId]);

  const isHost = user && gameData && gameData.hostId === user.uid;

  // ═══════════════════════════════════════════════════════
  //  ACTIVE GAME LOBBY (waiting room)
  // ═══════════════════════════════════════════════════════

  if (activeGameId && gameData) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 py-8">
        {/* Game Code */}
        <GlassCard className="relative overflow-hidden text-center">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/35 mb-2">
            Game Code
          </p>
          <p className="text-4xl font-black tracking-[0.2em] text-cyan-400">
            {activeGameId}
          </p>
          <p className="mt-2 text-[12px] text-white/30">
            Share this code with other players to join
          </p>
        </GlassCard>

        {/* Status */}
        <GlassCard>
          <div className="flex items-center justify-between mb-4">
            <SectionHeader
              title="Waiting Room"
              subtitle={`${players.length} player${players.length !== 1 ? "s" : ""} connected`}
              className="mb-0"
            />
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-3 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-[11px] font-semibold text-amber-400">
                {gameData.status === "waiting" ? "Waiting" : gameData.status}
              </span>
            </div>
          </div>

          {/* Player List */}
          <div className="space-y-2">
            {players.map((p) => (
              <div
                key={p.userId}
                className="flex items-center justify-between rounded-xl border border-white/[0.04] bg-white/[0.02] px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/20 to-blue-500/15 text-xs font-bold text-cyan-400">
                    {p.displayName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white/80">
                      {p.displayName}
                    </p>
                    <p className="text-[10px] text-white/30">
                      Joined {new Date(p.joinedAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
                {p.userId === gameData.hostId && (
                  <span className="rounded-md bg-cyan-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-cyan-400">
                    Host
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Start Button (host only) */}
          {isHost && gameData.status === "waiting" && (
            <div className="mt-6">
              <GlassButton
                variant="primary"
                size="lg"
                onClick={handleStart}
                className="w-full"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <circle cx="12" cy="12" r="10" opacity={0.25} />
                      <path d="M12 2a10 10 0 019.95 9" />
                    </svg>
                    Starting...
                  </span>
                ) : (
                  <>
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    Start Game ({players.length} player{players.length !== 1 ? "s" : ""})
                  </>
                )}
              </GlassButton>
              {players.length < 2 && (
                <p className="mt-2 text-center text-[11px] text-white/30">
                  Waiting for at least one more player to join...
                </p>
              )}
            </div>
          )}

          {!isHost && (
            <p className="mt-6 text-center text-[12px] text-white/35">
              Waiting for the host to start the game...
            </p>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/[0.06] px-4 py-2.5">
              <p className="text-[12px] font-medium text-red-400">{error}</p>
            </div>
          )}
        </GlassCard>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════
  //  CREATE / JOIN SELECTION
  // ═══════════════════════════════════════════════════════

  return (
    <div className="mx-auto max-w-lg space-y-6 py-8">
      <SectionHeader
        title="Multiplayer Lobby"
        subtitle="Create a new game or join an existing session."
      />

      <GlassCard className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

        {/* Tab Toggle */}
        <div className="mb-6 flex rounded-xl bg-white/[0.04] p-1">
          <button
            type="button"
            onClick={() => { setTab("create"); setError(null); }}
            className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all duration-200 ${
              tab === "create"
                ? "bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-400 shadow-sm"
                : "text-white/35 hover:text-white/50"
            }`}
          >
            Create Game
          </button>
          <button
            type="button"
            onClick={() => { setTab("join"); setError(null); }}
            className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all duration-200 ${
              tab === "join"
                ? "bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-400 shadow-sm"
                : "text-white/35 hover:text-white/50"
            }`}
          >
            Join Game
          </button>
        </div>

        {tab === "create" ? (
          <div className="space-y-4">
            <p className="text-[13px] text-white/45">
              Create a new multiplayer game. You&apos;ll get a game code to share with other players.
            </p>
            <GlassButton
              variant="primary"
              size="lg"
              onClick={handleCreate}
              className="w-full"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <circle cx="12" cy="12" r="10" opacity={0.25} />
                    <path d="M12 2a10 10 0 019.95 9" />
                  </svg>
                  Creating...
                </span>
              ) : (
                <>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Create New Game
                </>
              )}
            </GlassButton>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-[13px] text-white/45">
              Enter the 6-character game code shared by the host.
            </p>
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-white/35">
                Game Code
              </label>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ABC123"
                maxLength={6}
                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-center text-lg font-bold tracking-[0.2em] text-white/85 placeholder:text-white/15 outline-none transition-colors duration-200 focus:border-cyan-500/30 focus:bg-white/[0.06]"
              />
            </div>
            <GlassButton
              variant="primary"
              size="lg"
              onClick={handleJoin}
              className="w-full"
            >
              {loading ? "Joining..." : "Join Game"}
            </GlassButton>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/[0.06] px-4 py-2.5">
            <p className="text-[12px] font-medium text-red-400">{error}</p>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
