"use client";

import { useCallback, useRef } from "react";

const MAX_TILT = 2; // degrees — very subtle

/**
 * Micro-tilt for dashboard cards.
 * Returns a ref + mouse handlers to attach to any card element.
 * The card tilts toward the cursor (max ±2°) and resets on leave.
 * Uses direct DOM manipulation (no state, no re-renders).
 * Disabled on mobile via CSS `pointer-events` or matchMedia.
 */
export function useCardTilt<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);

  const onMouseMove = useCallback((e: React.MouseEvent<T>) => {
    const el = ref.current;
    if (!el || window.innerWidth < 1024) return;

    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;

    el.style.transform =
      `perspective(800px) rotateX(${-ny * MAX_TILT}deg) rotateY(${nx * MAX_TILT}deg) translateY(-1px)`;
  }, []);

  const onMouseLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transform =
      "perspective(800px) rotateX(0deg) rotateY(0deg) translateY(0px)";
  }, []);

  return { ref, onMouseMove, onMouseLeave };
}
