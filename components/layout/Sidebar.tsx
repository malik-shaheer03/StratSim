"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/lib/constants";

/* ═══════════════════════════════════════════════════════════
   SVG ICON MAP
   ═══════════════════════════════════════════════════════════ */

function NavIcon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const props = { className, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  switch (name) {
    case "home":
      return (
        <svg {...props}>
          <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1h-2z" />
        </svg>
      );
    case "dashboard":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="4" rx="1" />
          <rect x="14" y="11" width="7" height="10" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case "simulation":
      return (
        <svg {...props}>
          <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "results":
      return (
        <svg {...props}>
          <path d="M3 3v18h18" />
          <path d="M7 16l4-8 4 4 5-10" />
        </svg>
      );
    case "lobby":
      return (
        <svg {...props}>
          <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 00-3-3.87" />
          <path d="M16 3.13a4 4 0 010 7.75" />
        </svg>
      );
    case "history":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4" />
        </svg>
      );
  }
}

/* ═══════════════════════════════════════════════════════════
   SIDEBAR COMPONENT
   ═══════════════════════════════════════════════════════════ */

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={`sidebar-shell fixed left-0 top-0 bottom-0 z-40 hidden flex-col border-r border-white/[0.04] bg-[#0B0F19]/70 backdrop-blur-2xl lg:flex ${
        collapsed ? "w-[72px]" : "w-64"
      }`}
    >
      {/* ── Brand ─────────────────────────────────────────── */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/[0.04] px-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/15">
          <span className="text-sm font-black text-white">S</span>
        </div>
        {!collapsed && (
          <span className="text-base font-bold tracking-tight text-white/90 whitespace-nowrap overflow-hidden">
            Strat<span className="gradient-text">Sim</span>
          </span>
        )}
      </div>

      {/* ── Navigation ────────────────────────────────────── */}
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden px-3 py-4">
        <p className={`mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/25 ${collapsed ? "sr-only" : ""}`}>
          Navigation
        </p>

        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={`sidebar-item group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                collapsed ? "justify-center" : ""
              } ${
                isActive
                  ? "sidebar-active bg-cyan-500/[0.07] text-cyan-400"
                  : "text-white/45 hover:bg-white/[0.04] hover:text-white/75"
              }`}
            >
              {/* Active indicator bar */}
              {isActive && (
                <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.6)]" />
              )}

              <NavIcon
                name={item.icon}
                className={`h-[18px] w-[18px] shrink-0 transition-all duration-300 ${
                  isActive
                    ? "text-cyan-400 drop-shadow-[0_0_4px_rgba(6,182,212,0.4)]"
                    : "text-white/35 group-hover:text-white/65"
                }`}
              />

              {!collapsed && (
                <span className="whitespace-nowrap overflow-hidden">
                  {item.label}
                </span>
              )}

              {/* Hover tooltip for collapsed state */}
              {collapsed && (
                <span className="pointer-events-none absolute left-full ml-3 rounded-lg border border-white/[0.08] bg-surface-900/95 px-3 py-1.5 text-xs font-medium text-white/70 opacity-0 shadow-xl backdrop-blur-xl transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 -translate-x-1 whitespace-nowrap z-50">
                  {item.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* ── Bottom section ────────────────────────────────── */}
      <div className="shrink-0 border-t border-white/[0.04] px-3 py-3">
        {/* Collapse toggle button */}
        <button
          onClick={onToggle}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-white/35 transition-all duration-300 hover:bg-white/[0.04] hover:text-white/60"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <svg
            className={`h-4 w-4 shrink-0 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M11 19l-7-7 7-7" />
            <path d="M18 19l-7-7 7-7" />
          </svg>
          {!collapsed && (
            <span className="text-xs font-medium whitespace-nowrap">Collapse</span>
          )}
        </button>

        {/* Pro card — only expanded */}
        {!collapsed && (
          <div className="mt-2 rounded-xl border border-cyan-500/[0.08] bg-gradient-to-br from-cyan-500/[0.04] to-blue-600/[0.04] p-4">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-cyan-500/10">
                <svg className="h-3.5 w-3.5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              </div>
              <p className="text-xs font-semibold text-cyan-400">StratSim Pro</p>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-white/30">
              Enterprise simulation engine for strategic decision-making.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
