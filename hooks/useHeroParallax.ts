"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface ParallaxState {
  rotateX: number;
  rotateY: number;
  glowX: number;
  glowY: number;
}

const INITIAL: ParallaxState = { rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 };
const MAX_TILT = 5; // degrees
const MOBILE_BREAKPOINT = 1024;

/**
 * Subtle 3-D parallax tilt for the hero glass card.
 *
 * - Tracks mouse position relative to the container.
 * - Returns CSS custom-property-ready values for rotateX/Y and glow position.
 * - Automatically disabled on mobile / reduced-motion.
 * - Uses spring-like exponential easing via `requestAnimationFrame`.
 */
export function useHeroParallax() {
  const containerRef = useRef<HTMLDivElement>(null);
  const target = useRef<ParallaxState>({ ...INITIAL });
  const current = useRef<ParallaxState>({ ...INITIAL });
  const rafId = useRef<number>(0);
  const [style, setStyle] = useState<ParallaxState>(INITIAL);
  const [enabled, setEnabled] = useState(false);

  /* ── Detect mobile + reduced motion ──────────────────── */
  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const check = () => {
      setEnabled(window.innerWidth >= MOBILE_BREAKPOINT && !mql.matches);
    };

    check();
    window.addEventListener("resize", check);
    mql.addEventListener("change", check);

    return () => {
      window.removeEventListener("resize", check);
      mql.removeEventListener("change", check);
    };
  }, []);

  /* ── Spring loop ─────────────────────────────────────── */
  const lerp = useCallback((a: number, b: number, t: number) => a + (b - a) * t, []);

  useEffect(() => {
    if (!enabled) {
      // Reset to center when disabled
      setStyle(INITIAL);
      return;
    }

    const EASE = 0.08; // spring tension — lower = more damped

    const tick = () => {
      const c = current.current;
      const t = target.current;

      c.rotateX = lerp(c.rotateX, t.rotateX, EASE);
      c.rotateY = lerp(c.rotateY, t.rotateY, EASE);
      c.glowX = lerp(c.glowX, t.glowX, EASE);
      c.glowY = lerp(c.glowY, t.glowY, EASE);

      setStyle({ ...c });
      rafId.current = requestAnimationFrame(tick);
    };

    rafId.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId.current);
  }, [enabled, lerp]);

  /* ── Mouse handlers ──────────────────────────────────── */
  const onMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!enabled || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();

      // Normalised -1 → +1
      const nx = (e.clientX - rect.left) / rect.width * 2 - 1;
      const ny = (e.clientY - rect.top) / rect.height * 2 - 1;

      target.current = {
        rotateX: -ny * MAX_TILT, // tilt away from cursor vertically
        rotateY: nx * MAX_TILT,  // tilt toward cursor horizontally
        glowX: ((nx + 1) / 2) * 100,
        glowY: ((ny + 1) / 2) * 100,
      };
    },
    [enabled],
  );

  const onMouseLeave = useCallback(() => {
    target.current = { ...INITIAL };
  }, []);

  return {
    containerRef,
    style,
    enabled,
    handlers: { onMouseMove, onMouseLeave },
  };
}
