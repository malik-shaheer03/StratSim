"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useHeroParallax } from "@/hooks/useHeroParallax";
import { useAuth } from "@/context/AuthContext";
import { loadGameFromFirestore } from "@/lib/firestoreGameService";
import { CURRENCY_FORMATTER } from "@/lib/constants";
import type { GameState } from "@/lib/types";
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
  ScaleIn,
} from "@/components/motion/ScrollReveal";

const ParticleField = dynamic(
  () => import("@/components/three/ParticleField"),
  { ssr: false }
);

/* ─── SVG Icon Components ──────────────────────────────── */

function IconTarget({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}

function IconCpu({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
    </svg>
  );
}

function IconChart({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3v18h18" />
      <path d="M7 16l4-8 4 4 5-10" />
    </svg>
  );
}

function IconPlay({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function IconArrowRight({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}

/* ─── Feature Card ─────────────────────────────────────── */

function FeatureCard({
  icon,
  title,
  description,
  gradient,
  glowColor = "cyan",
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  gradient: string;
  glowColor?: "cyan" | "blue" | "emerald";
}) {
  return (
    <div className={`feature-card feature-card--${glowColor} group relative rounded-2xl border border-white/[0.06] bg-white/[0.03] p-8 backdrop-blur-xl transition-[border-color,background-color] duration-500 hover:border-cyan-500/15 hover:bg-white/[0.05]`}>
      {/* Icon container */}
      <div
        className={`relative z-[2] mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} ring-1 ring-white/[0.08] transition-transform duration-500 group-hover:scale-110`}
      >
        {icon}
      </div>

      <h3 className="relative z-[2] text-xl font-semibold tracking-tight text-white/92">
        {title}
      </h3>
      <p className="relative z-[2] mt-3 text-[15px] leading-relaxed text-white/45">
        {description}
      </p>

      {/* Bottom accent line */}
      <div className="absolute inset-x-0 bottom-0 z-[2] h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
    </div>
  );
}

/* ─── Step Card ────────────────────────────────────────── */

function StepCard({
  step,
  title,
  description,
}: {
  step: number;
  title: string;
  description: string;
}) {
  return (
    <div className="relative rounded-2xl border border-white/[0.06] bg-white/[0.03] p-8 backdrop-blur-xl">
      {/* Step number */}
      <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/20 to-blue-500/20 text-sm font-bold text-cyan-400 ring-1 ring-cyan-500/20">
        {step}
      </div>

      <h3 className="text-lg font-semibold tracking-tight text-white/92">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-white/45">
        {description}
      </p>

      {/* Connector line (hidden on last) */}
      <div className="absolute -right-4 top-1/2 hidden h-px w-8 bg-gradient-to-r from-white/10 to-transparent lg:block last:hidden" />
    </div>
  );
}

/* ─── Floating Metric Pill ─────────────────────────────── */

function FloatingMetric({
  label,
  value,
  position,
  delay,
}: {
  label: string;
  value: string;
  position: string;
  delay: string;
}) {
  return (
    <div
      className={`absolute ${position} z-10 hidden rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-2.5 backdrop-blur-xl lg:block`}
      style={{ animation: `float 6s ease-in-out infinite`, animationDelay: delay }}
    >
      <p className="text-[11px] font-medium uppercase tracking-wider text-white/35">
        {label}
      </p>
      <p className="mt-0.5 text-lg font-bold text-white/92">{value}</p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   LANDING PAGE
   ═══════════════════════════════════════════════════════════ */

export default function HomePage() {
  /* ── Hero parallax tilt ─────────────────────────────── */
  const { containerRef: parallaxRef, style: px, handlers: parallaxHandlers } = useHeroParallax();

  /* ── Auth & live game data for hero preview ──────────── */
  const { user, loading: authLoading } = useAuth();
  const [gameData, setGameData] = useState<GameState | null>(null);
  const [dataLoading, setDataLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setGameData(null);
      return;
    }
    let cancelled = false;
    setDataLoading(true);
    loadGameFromFirestore(user.uid)
      .then((state) => {
        if (!cancelled) setGameData(state);
      })
      .catch(() => {
        if (!cancelled) setGameData(null);
      })
      .finally(() => {
        if (!cancelled) setDataLoading(false);
      });
    return () => { cancelled = true; };
  }, [user]);

  /** Derived hero preview metrics — computed from real Firestore data. */
  const heroStats = useMemo(() => {
    if (!gameData || gameData.history.length === 0) return null;

    const h = gameData.history;
    const cumRevenue = h.reduce((s, q) => s + q.result.summary.totalRevenue, 0);
    const cumProfit = h.reduce((s, q) => s + q.result.summary.totalProfit, 0);
    const profitMargin = cumRevenue > 0 ? (cumProfit / cumRevenue) * 100 : 0;
    const latestSharePrice = h[h.length - 1].result.summary.sharePrice;
    const firstSharePrice = h[0].result.summary.sharePrice;
    const spGrowth = firstSharePrice > 0
      ? ((latestSharePrice - firstSharePrice) / firstSharePrice) * 100
      : 0;
    const roi = h[h.length - 1].result.summary.roi;
    const avgMarketShare = h.reduce((s, q) => s + q.result.summary.avgMarketShare, 0) / h.length;
    const avgSatisfaction = h.reduce((s, q) => s + q.result.summary.avgCustomerSatisfaction, 0) / h.length;

    return {
      revenue: CURRENCY_FORMATTER.format(cumRevenue),
      profit: CURRENCY_FORMATTER.format(cumProfit),
      profitMargin: `${profitMargin.toFixed(1)}%`,
      marketShare: `${avgMarketShare.toFixed(1)}%`,
      satisfaction: `${Math.round(avgSatisfaction)}%`,
      roi: `${roi >= 0 ? "+" : ""}${roi.toFixed(1)}%`,
      growth: `${spGrowth >= 0 ? "+" : ""}${spGrowth.toFixed(1)}%`,
      isProfitable: cumProfit >= 0,
    };
  }, [gameData]);

  const isAuthenticated = !!user && !authLoading;
  const hasData = !!heroStats;

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* ═══════════════════════════════════════════════════
           THREE.JS PARTICLE FIELD — Deepest atmospheric layer
         ═══════════════════════════════════════════════════ */}
      <ParticleField />

      {/* ═══════════════════════════════════════════════════
           CINEMATIC BACKGROUND — Multi-layer depth system
         ═══════════════════════════════════════════════════ */}
      <div className="cinematic-bg" aria-hidden="true">
        {/* Layer 1 — Drifting mesh gradient */}
        <div className="cinematic-mesh" />

        {/* Layer 2 — Roaming radial glow lights */}
        <div className="cinematic-light cinematic-light--cyan" style={{ top: "-5%", left: "-8%" }} />
        <div className="cinematic-light cinematic-light--blue" style={{ bottom: "-10%", right: "-6%" }} />
        <div className="cinematic-light cinematic-light--emerald" style={{ top: "30%", right: "10%" }} />

        {/* Layer 3 — Perspective grid */}
        <div className="cinematic-grid">
          <div className="cinematic-grid__inner" />
        </div>

        {/* Layer 4 — Horizon glow */}
        <div className="cinematic-horizon" />

        {/* Layer 5 — Dust particles */}
        <div className="cinematic-particles">
          <div className="cinematic-particle" />
          <div className="cinematic-particle" />
          <div className="cinematic-particle" />
          <div className="cinematic-particle" />
          <div className="cinematic-particle" />
          <div className="cinematic-particle" />
        </div>

        {/* Depth vignette */}
        <div className="cinematic-vignette" />
      </div>

      {/* ── Landing Navbar ────────────────────────────────── */}
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.04] bg-surface-900/70 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/15 to-blue-500/10 ring-1 ring-cyan-500/20">
              <svg className="h-4 w-4 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3v18h18" />
                <path d="M7 16l4-8 4 4 5-10" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight text-white/92">
              Strat<span className="gradient-text">Sim</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm text-white/45 transition-colors hover:text-white/80">
              Features
            </a>
            <a href="#how-it-works" className="text-sm text-white/45 transition-colors hover:text-white/80">
              How It Works
            </a>
            <Link
              href="/simulation"
              className="rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-cyan-500/15 transition-all hover:shadow-cyan-500/25 hover:brightness-110 btn-press btn-glow"
            >
              Launch App
            </Link>
          </div>
        </div>
      </nav>

      {/* ════════════════════════════════════════════════════
           SECTION 1 — HERO
         ════════════════════════════════════════════════════ */}
      <section className="relative flex min-h-screen items-center justify-center px-6 pt-28">
        {/* Section-local glow accents (complement the global cinematic bg) */}
        <div className="hero-glow -left-32 -top-32 h-[400px] w-[400px] bg-cyan-500/[0.04]" />
        <div className="hero-glow -bottom-16 -right-32 h-[500px] w-[500px] bg-blue-500/[0.03]" style={{ animationDelay: "2s" }} />

        <div className="relative z-10 mx-auto max-w-6xl text-center">
          {/* Badge */}
          <div className="animate-fade-in mb-8 inline-flex items-center gap-2.5 rounded-full border border-cyan-500/20 bg-cyan-500/[0.06] px-5 py-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
            </span>
            <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Enterprise Simulation Engine
            </span>
          </div>

          {/* Headline */}
          <h1 className="animate-fade-in text-5xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl lg:text-8xl">
            <span className="text-white">Simulate Your</span>
            <br />
            <span className="gradient-text">Business Strategy</span>
          </h1>

          {/* Subhead */}
          <p className="animate-fade-in mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-white/45 sm:text-xl" style={{ animationDelay: "0.15s" }}>
            Model marketing spend, operations capacity, personnel decisions,
            and financial strategy — then project outcomes across multiple
            periods with precision analytics.
          </p>

          {/* CTA Buttons */}
          <div className="animate-fade-in mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center" style={{ animationDelay: "0.3s" }}>
            <Link
              href="/simulation"
              className="group flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-8 py-3.5 text-sm font-semibold text-white shadow-2xl shadow-cyan-500/20 transition-all duration-300 hover:shadow-cyan-500/30 hover:brightness-110 btn-press btn-glow"
            >
              <IconPlay className="h-4 w-4 transition-transform group-hover:scale-110" />
              Start Simulation
            </Link>
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.04] px-8 py-3.5 text-sm font-semibold text-white/65 backdrop-blur-xl transition-all duration-300 hover:border-white/[0.12] hover:bg-white/[0.06] hover:text-white/90 btn-press"
            >
              View Dashboard
              <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* 3D Glass Hero Preview ──────────────────────── */}
          <div className="animate-fade-in relative mx-auto mt-20 max-w-4xl parallax-scene" style={{ animationDelay: "0.5s" }}>
            {/* Parallax tilt container */}
            <div
              ref={parallaxRef}
              className="parallax-card"
              style={{
                transform: `rotateX(${px.rotateX}deg) rotateY(${px.rotateY}deg)`,
              }}
              {...parallaxHandlers}
            >
              {/* Floating metrics — live data when logged in, hidden otherwise */}
              <div className="parallax-float">
                <FloatingMetric label="Revenue" value={hasData ? heroStats.revenue : "—"} position="-left-24 top-8" delay="0s" />
                <FloatingMetric label="ROI" value={hasData ? heroStats.roi : "—"} position="-right-20 top-16" delay="1s" />
                <FloatingMetric label="Growth" value={hasData ? heroStats.growth : "—"} position="-left-16 bottom-12" delay="2.5s" />
              </div>

              {/* Animated border container */}
              <div className="animated-border rounded-2xl">
                {/* Cursor-reactive glow overlay */}
                <div
                  className="parallax-glow"
                  style={{
                    "--glow-x": `${px.glowX}%`,
                    "--glow-y": `${px.glowY}%`,
                  } as React.CSSProperties}
                />
                <div className="glass-3d rounded-2xl p-1">
                  {/* Dashboard preview — live data when authenticated, abstract when not */}
                  <div className="rounded-xl bg-surface-900/80 p-6 sm:p-8">
                    {/* Window chrome — depth layer 1 */}
                    <div className="parallax-depth-1 mb-6 flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-red-500/60" />
                      <div className="h-3 w-3 rounded-full bg-amber-400/60" />
                      <div className="h-3 w-3 rounded-full bg-emerald-500/60" />
                      <div className="ml-3 h-5 w-40 rounded-md bg-white/[0.04]" />
                      {isAuthenticated && hasData && (
                        <span className="ml-auto text-[9px] font-semibold uppercase tracking-[0.1em] text-emerald-400/60">
                          Live Data
                        </span>
                      )}
                    </div>

                    {/* KPI row — depth layer 2 */}
                    <div className="parallax-depth-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        { label: "Revenue", color: "from-cyan-500/20 to-cyan-500/5", value: hasData ? heroStats.revenue : null, textColor: "text-cyan-400" },
                        { label: "Profit", color: "from-emerald-500/20 to-emerald-500/5", value: hasData ? heroStats.profit : null, textColor: hasData && heroStats.isProfitable ? "text-emerald-400" : "text-red-400" },
                        { label: "Market Share", color: "from-blue-500/20 to-blue-500/5", value: hasData ? heroStats.marketShare : null, textColor: "text-blue-400" },
                        { label: "Satisfaction", color: "from-cyan-500/20 to-blue-500/5", value: hasData ? heroStats.satisfaction : null, textColor: "text-cyan-400" },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className={`rounded-xl bg-gradient-to-br ${kpi.color} border border-white/[0.06] p-4`}
                        >
                          <p className="text-[10px] font-medium uppercase tracking-wider text-white/35">
                            {kpi.label}
                          </p>
                          {kpi.value ? (
                            <p className={`mt-1 text-xl font-bold ${kpi.textColor}`}>{kpi.value}</p>
                          ) : (
                            <div className="mt-2 h-5 w-16 animate-pulse rounded-md bg-white/[0.06]" />
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Chart area — depth layer 3 */}
                    <div className="parallax-depth-3 mt-4 rounded-xl border border-white/[0.04] bg-white/[0.02] p-5">
                      {hasData && gameData ? (
                        /* Live revenue bars from actual quarter history */
                        <div className="flex items-end gap-2 h-28">
                          {gameData.history.map((q, i) => {
                            const maxRev = Math.max(...gameData.history.map((h) => h.result.summary.totalRevenue));
                            const pct = maxRev > 0 ? (q.result.summary.totalRevenue / maxRev) * 100 : 10;
                            return (
                              <div key={q.quarter} className="flex flex-1 flex-col items-center gap-1">
                                <div
                                  className={`w-full rounded-t-sm transition-all duration-700 ease-out ${
                                    q.result.summary.totalProfit >= 0
                                      ? "bg-gradient-to-t from-cyan-500/60 to-blue-500/30"
                                      : "bg-gradient-to-t from-red-500/50 to-red-400/20"
                                  }`}
                                  style={{ height: `${Math.max(8, pct)}%` }}
                                />
                                <span className="text-[8px] font-medium text-white/30">Q{q.quarter}</span>
                              </div>
                            );
                          })}
                          {/* Fill remaining quarters with empty slots */}
                          {Array.from({ length: Math.max(0, (gameData.totalQuarters ?? 8) - gameData.history.length) }).map((_, i) => (
                            <div key={`empty-${i}`} className="flex flex-1 flex-col items-center gap-1">
                              <div className="w-full rounded-t-sm bg-white/[0.04]" style={{ height: "8%" }} />
                              <span className="text-[8px] font-medium text-white/15">Q{gameData.history.length + i + 1}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        /* Abstract shimmer bars when no data */
                        <div className="flex items-end gap-2 h-28">
                          {Array.from({ length: 12 }).map((_, i) => (
                            <div
                              key={i}
                              className="flex-1 rounded-t-sm bg-gradient-to-t from-cyan-500/40 to-blue-500/20 animate-pulse transition-all duration-500"
                              style={{
                                height: `${20 + ((Math.sin(i * 0.8) + 1) / 2) * 60}%`,
                                animationDelay: `${i * 150}ms`,
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Underglow */}
            <div className="absolute -bottom-10 left-1/2 h-40 w-3/4 -translate-x-1/2 rounded-full bg-cyan-500/8 blur-[80px]" />
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════
           SECTION 2 — FEATURES
         ════════════════════════════════════════════════════ */}
      <section id="features" className="relative px-6 py-32">
        <div className="mx-auto max-w-6xl">
          {/* Section header */}
          <FadeIn className="mb-16 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
              Capabilities
            </p>
            <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Everything You Need to{" "}
              <span className="gradient-text">Dominate</span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/45">
              A comprehensive simulation engine that models every dimension of
              your business with enterprise-grade accuracy.
            </p>
          </FadeIn>

          {/* Feature grid */}
          <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <StaggerItem>
              <FeatureCard
                icon={<IconTarget className="h-7 w-7 text-cyan-400" />}
                title="Strategic Decisions"
                description="Configure marketing budgets, pricing strategies, workforce planning, and capital allocation — all modeled through interconnected feedback loops."
                gradient="from-cyan-500/20 to-cyan-500/5"
                glowColor="cyan"
              />
            </StaggerItem>

            <StaggerItem>
              <FeatureCard
                icon={<IconCpu className="h-7 w-7 text-blue-400" />}
                title="AI-Powered Competitors"
                description="Simulate against intelligent market competitors that react to your pricing, marketing spend, and product quality — creating realistic market dynamics."
                gradient="from-blue-500/20 to-blue-500/5"
                glowColor="blue"
              />
            </StaggerItem>

            <StaggerItem>
              <FeatureCard
                icon={<IconChart className="h-7 w-7 text-emerald-400" />}
                title="Real-time Analytics"
                description="Track revenue, profit margins, market share, employee satisfaction, and cash flow across every simulation period with interactive visualizations."
                gradient="from-emerald-500/20 to-emerald-500/5"
                glowColor="emerald"
              />
            </StaggerItem>
          </StaggerContainer>

          {/* Stats row — factual platform capabilities */}
          <StaggerContainer className="mt-20 grid grid-cols-2 gap-6 lg:grid-cols-4">
            {[
              { value: "25+", label: "Input Parameters" },
              { value: "4", label: "Business Domains" },
              { value: "8", label: "Quarters per Game" },
              { value: "<1s", label: "Computation Time" },
            ].map((stat) => (
              <StaggerItem key={stat.label}>
                <div className="text-center">
                  <p className="text-3xl font-extrabold gradient-text sm:text-4xl">
                    {stat.value}
                  </p>
                  <p className="mt-1.5 text-sm text-white/35">{stat.label}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════
           SECTION 3 — HOW IT WORKS
         ════════════════════════════════════════════════════ */}
      <section id="how-it-works" className="relative px-6 py-32">
        {/* Subtle background divider */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

        <div className="mx-auto max-w-6xl">
          {/* Section header */}
          <FadeIn className="mb-16 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
              Workflow
            </p>
            <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Three Steps to{" "}
              <span className="gradient-text">Clarity</span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/45">
              From configuration to actionable insights in under a minute.
            </p>
          </FadeIn>

          {/* Step cards */}
          <StaggerContainer className="grid gap-6 lg:grid-cols-3">
            <StaggerItem>
              <StepCard
                step={1}
                title="Configure Parameters"
                description="Set your marketing budgets, operations capacity, personnel targets, and financial constraints across a clean, guided interface."
              />
            </StaggerItem>
            <StaggerItem>
              <StepCard
                step={2}
                title="Run the Engine"
                description="Our simulation engine processes your inputs through interconnected models covering demand, revenue, costs, and market dynamics."
              />
            </StaggerItem>
            <StaggerItem>
              <StepCard
                step={3}
                title="Analyze Results"
                description="Explore period-by-period projections with interactive charts, KPI summaries, break-even analysis, and exportable reports."
              />
            </StaggerItem>
          </StaggerContainer>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════
           SECTION 4 — CTA
         ════════════════════════════════════════════════════ */}
      <section className="relative px-6 py-40">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

        <ScaleIn className="cta-scene mx-auto max-w-4xl">
          {/* Radial spotlight behind the card */}
          <div className="cta-spotlight" aria-hidden="true" />

          {/* Enhanced animated border */}
          <div className="cta-border rounded-[2rem]">
            <div className="cta-glass relative rounded-[2rem] px-8 py-16 text-center sm:px-16 sm:py-20">

              {/* Small badge */}
              <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-cyan-500/15 bg-cyan-500/[0.05] px-4 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-[11px] font-semibold uppercase tracking-widest text-cyan-400/80">
                  Ready When You Are
                </span>
              </div>

              {/* Headline */}
              <h2 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Simulate Your<br />
                <span className="gradient-text">Path to Success</span>
              </h2>

              {/* Subtext */}
              <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/40 sm:text-lg">
                Start building data-driven strategies today. Configure your
                first scenario in minutes and project outcomes with confidence.
              </p>

              {/* CTA buttons */}
              <div className="mt-12 flex flex-col items-center gap-5 sm:flex-row sm:justify-center">
                <Link
                  href="/simulation"
                  className="cta-btn-pulse group flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-10 py-4 text-base font-semibold text-white shadow-2xl shadow-cyan-500/20 transition-all duration-300 hover:shadow-cyan-500/30 hover:brightness-110 btn-press"
                >
                  <IconPlay className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
                  Launch Simulation
                </Link>
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-8 py-3.5 text-sm font-medium text-white/50 backdrop-blur-xl transition-all duration-300 hover:border-white/[0.1] hover:bg-white/[0.05] hover:text-white/75 btn-press"
                >
                  Explore Dashboard
                  <IconArrowRight className="h-4 w-4" />
                </Link>
              </div>

            </div>
          </div>

          {/* Underglow — widened and intensified */}
          <div className="absolute -bottom-12 left-1/2 h-48 w-2/3 -translate-x-1/2 rounded-full bg-cyan-500/[0.06] blur-[100px]" aria-hidden="true" />
        </ScaleIn>
      </section>

      {/* ── Footer ───────────────────────────────────────── */}
      <FadeIn>
      <footer className="border-t border-white/[0.04] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-cyan-500 to-blue-600">
              <span className="text-xs font-black text-white">S</span>
            </div>
            <span className="text-sm font-semibold text-white/55">StratSim</span>
          </div>
          <p className="text-xs text-white/25">
            &copy; {new Date().getFullYear()} StratSim — Strategic Business Simulation Platform
          </p>
        </div>
      </footer>
      </FadeIn>
    </div>
  );
}
