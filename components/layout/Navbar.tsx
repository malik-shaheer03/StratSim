"use client";

import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { useGame } from "@/lib/gameContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";

/* ═══════════════════════════════════════════════════════════
   TOP NAVBAR — Glass Floating Bar with Quarter Indicator
   ═══════════════════════════════════════════════════════════ */

function getPageTitle(pathname: string): string {
  if (pathname === "/dashboard") return "Overview";
  if (pathname === "/simulation") return "Simulation";
  if (pathname === "/results") return "Results";
  if (pathname === "/lobby") return "Lobby";
  if (pathname === "/history" || pathname.startsWith("/history/")) return "History";
  if (pathname === "/") return "Home";
  return "StratSim";
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

interface NavbarProps {
  sidebarCollapsed: boolean;
}

export default function Navbar({ sidebarCollapsed }: NavbarProps) {
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname);
  const { game } = useGame();
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [currentDate, setCurrentDate] = useState<string>("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrentDate(formatDate(new Date()));
    const interval = setInterval(() => {
      setCurrentDate(formatDate(new Date()));
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const quarterLabel = game.isComplete
    ? "Game Complete"
    : `Q${game.currentQuarter} of ${game.totalQuarters}`;

  const quarterColor = game.isComplete
    ? "text-emerald-400 border-emerald-500/20 bg-emerald-500/[0.06]"
    : "text-cyan-400 border-cyan-500/20 bg-cyan-500/[0.06]";

  return (
    <header
      className={`navbar-shell fixed top-0 right-0 z-50 h-16 border-b border-white/[0.04] bg-[#0B0F19]/60 backdrop-blur-2xl ${
        sidebarCollapsed ? "lg:left-[72px]" : "lg:left-64"
      }`}
    >
      {/* Bottom border glow */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <div className="flex h-full items-center justify-between px-6">
        {/* ── Left: Breadcrumb / Page title ───────────── */}
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-white/92">
              {pageTitle}
            </h1>
            <p className="text-[11px] text-white/35">
              Strategic Business Simulation
            </p>
          </div>
        </div>

        {/* ── Right: Quarter + Date + Status + Avatar ──── */}
        <div className="flex items-center gap-3">
          {/* Quarter Progress Indicator */}
          <div className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 ${quarterColor}`}>
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605" />
            </svg>
            <span className="text-xs font-semibold">{quarterLabel}</span>
            {/* Mini quarter dots */}
            <div className="hidden items-center gap-0.5 sm:flex">
              {Array.from({ length: game.totalQuarters }).map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                    i < game.history.length
                      ? "bg-cyan-400 shadow-[0_0_4px_rgba(6,182,212,0.5)]"
                      : i === game.history.length && !game.isComplete
                        ? "bg-amber-400 animate-pulse"
                        : "bg-white/15"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Current Date */}
          <div className="hidden items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-1.5 sm:flex">
            <svg className="h-3.5 w-3.5 text-white/35" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <span className="text-xs font-medium text-white/55">{currentDate}</span>
          </div>

          {/* Simulation Status */}
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-1.5">
            <span className="relative flex h-2 w-2">
              <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${game.isComplete ? "bg-emerald-400/75" : "bg-cyan-400/75"}`} />
              <span className={`relative inline-flex h-2 w-2 rounded-full ${game.isComplete ? "bg-emerald-400" : "bg-cyan-400"}`} />
            </span>
            <span className="hidden text-xs font-medium text-white/55 sm:inline">
              {game.isComplete ? "Complete" : "Active"}
            </span>
          </div>

          {/* Divider */}
          <div className="h-6 w-px bg-white/[0.06]" />

          {/* User Avatar + Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((o) => !o)}
              className="group relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/15 to-blue-600/15 ring-1 ring-white/[0.08] transition-all duration-300 hover:ring-cyan-500/25 hover:shadow-[0_0_10px_rgba(6,182,212,0.1)]"
              title={user?.displayName ?? "User"}
            >
              {user?.photoURL ? (
                <img src={user.photoURL} alt="" className="h-8 w-8 rounded-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <span className="text-xs font-bold text-cyan-400">
                  {(user?.displayName ?? "U").charAt(0).toUpperCase()}
                </span>
              )}
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-white/[0.08] bg-[#0F1420]/95 p-2 shadow-2xl backdrop-blur-2xl z-[999]">
                {/* User info */}
                <div className="px-3 py-2.5 border-b border-white/[0.06] mb-1">
                  <p className="text-sm font-semibold text-white/80 truncate">
                    {user?.displayName ?? "User"}
                  </p>
                  <p className="text-[11px] text-white/35 truncate">
                    {user?.email}
                  </p>
                </div>

                {/* Logout */}
                <button
                  onClick={async () => {
                    setDropdownOpen(false);
                    showToast("Signed out successfully. See you next time!", "info");
                    await logout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-400/70 transition-colors hover:bg-red-500/[0.06] hover:text-red-400"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
