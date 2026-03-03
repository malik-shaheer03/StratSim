"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";
import {
  subscribeToArchivedGames,
  deleteArchivedGame,
  type ArchivedGame,
} from "@/lib/firestoreHistoryService";
import { CURRENCY_FORMATTER } from "@/lib/constants";

/* ═══════════════════════════════════════════════════════════
   HISTORY PAGE — View all archived / past games
   ═══════════════════════════════════════════════════════════ */

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const containerRef = useScrollReveal();

  const [games, setGames] = useState<ArchivedGame[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ArchivedGame | null>(null);

  /* ── Real-time listener ──────────────────────────────── */
  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    const unsub = subscribeToArchivedGames(user.uid, (archived) => {
      setGames(archived);
      setIsLoading(false);
    });

    return () => unsub();
  }, [user]);

  /* ── Delete handler ──────────────────────────────────── */
  const handleDelete = async () => {
    if (!user || !deleteTarget) return;
    try {
      await deleteArchivedGame(user.uid, deleteTarget.id);
      showToast("Game deleted successfully.", "success");
    } catch (err) {
      console.error("[History] Delete failed:", err);
      showToast("Failed to delete game. Try again.", "error");
    } finally {
      setDeleteTarget(null);
    }
  };

  /* ── Loading State ───────────────────────────────────── */
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-32">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-2 border-white/[0.06]" />
          <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-2 border-transparent border-t-cyan-400" />
        </div>
        <p className="text-sm text-white/30 font-medium">Loading game history…</p>
      </div>
    );
  }

  /* ── Empty State ─────────────────────────────────────── */
  if (games.length === 0) {
    return (
      <div ref={containerRef} className="flex flex-col items-center justify-center gap-8 py-32">
        <div className="scroll-reveal flex h-24 w-24 items-center justify-center rounded-2xl bg-white/[0.02] border border-white/[0.06]">
          <svg className="h-10 w-10 text-white/10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 8v4l3 3" />
            <circle cx="12" cy="12" r="10" />
          </svg>
        </div>
        <div className="scroll-reveal text-center space-y-2">
          <p className="text-xl font-semibold text-white/50">No games played yet</p>
          <p className="text-sm text-white/25">
            Complete a simulation to see your game history here.
          </p>
        </div>
        <Link href="/simulation" className="scroll-reveal">
          <GlassButton variant="primary" size="md">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            Start a Game
          </GlassButton>
        </Link>
      </div>
    );
  }

  /* ── Game List ───────────────────────────────────────── */
  return (
    <div ref={containerRef} className="space-y-10">
      <div className="scroll-reveal flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white/95">
            Game History
          </h1>
          <p className="mt-1.5 text-sm text-white/35">
            {games.length} archived game{games.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      <div className="scroll-reveal grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => {
          const lastQ = game.quarters[game.quarters.length - 1];
          const sharePrice = lastQ?.result.summary.sharePrice ?? 0;
          const netProfit = game.quarters.reduce(
            (s, q) => s + q.result.summary.totalProfit,
            0
          );
          const quartersPlayed = game.quarters.length;

          return (
            <div key={game.id} className="group relative">
              <Link href={`/history/${game.id}`}>
                <GlassCard hover className="relative overflow-hidden transition-all duration-300">
                  {/* Top accent bar */}
                  <div
                    className={`absolute inset-x-0 top-0 h-[2px] ${
                      game.isComplete
                        ? "bg-gradient-to-r from-emerald-500 to-cyan-500"
                        : "bg-gradient-to-r from-amber-500 to-orange-500"
                    }`}
                  />

                  {/* Status badge */}
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        game.isComplete
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-amber-500/10 text-amber-400"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          game.isComplete ? "bg-emerald-400" : "bg-amber-400"
                        }`}
                      />
                      {game.isComplete ? "Completed" : "In Progress"}
                    </span>
                  </div>

                  {/* Date */}
                  <p className="text-xs text-white/30 mb-3">
                    {formatDate(game.createdAt)}
                  </p>

                  {/* Metrics */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-white/25 mb-1">
                        Share Price
                      </p>
                      <p className="text-xl font-bold text-cyan-400">
                        ${sharePrice.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-white/25 mb-1">
                        Net Profit
                      </p>
                      <p
                        className={`text-xl font-bold ${
                          netProfit >= 0 ? "text-emerald-400" : "text-red-400"
                        }`}
                      >
                        {CURRENCY_FORMATTER.format(netProfit)}
                      </p>
                    </div>
                  </div>

                  {/* View arrow + Quarter count */}
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-white/25 group-hover:text-cyan-400 transition-colors duration-300">
                      <span>View Details</span>
                      <svg className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </div>
                    <span className="text-[11px] text-white/25">
                      Q{quartersPlayed}/{game.totalQuarters}
                    </span>
                  </div>
                </GlassCard>
              </Link>

              {/* Delete button */}
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDeleteTarget(game);
                }}
                className="absolute top-3 right-3 z-10 flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.03] text-white/20 opacity-0 transition-all duration-200 hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
                title="Delete game"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                  <path d="M10 11v6M14 11v6" />
                  <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={deleteTarget !== null}
        title="Delete Game"
        message="Are you sure you want to permanently delete this archived game? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
