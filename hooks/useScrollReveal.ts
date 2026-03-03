"use client";

import { useEffect, useRef, useState, useCallback, type RefCallback } from "react";

/**
 * Attaches an IntersectionObserver to the container ref.
 * Children with `.scroll-reveal` will get `.is-visible` when
 * they enter the viewport (threshold 0.12, once only).
 *
 * Uses a callback ref so the observer is re-attached whenever
 * the target element mounts/unmounts (e.g. after loading states
 * resolve and the real content replaces a spinner).
 *
 * Also uses a MutationObserver to pick up new `.scroll-reveal`
 * elements added dynamically inside the container.
 *
 * Usage:
 *   const ref = useScrollReveal();
 *   <div ref={ref}> ... children with className="scroll-reveal" ... </div>
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>() {
  const [container, setContainer] = useState<T | null>(null);

  const ref = useCallback((node: T | null) => {
    setContainer(node);
  }, []) as RefCallback<T>;

  useEffect(() => {
    if (!container) return;

    // Respect reduced motion
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      container.querySelectorAll(".scroll-reveal").forEach((el) => {
        el.classList.add("is-visible");
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target); // animate once
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    // Observe all current .scroll-reveal elements
    function observeAll() {
      const targets = container!.querySelectorAll(".scroll-reveal:not(.is-visible)");
      targets.forEach((el) => observer.observe(el));
    }

    observeAll();

    // Watch for new .scroll-reveal children added dynamically
    const mutation = new MutationObserver(() => {
      observeAll();
    });
    mutation.observe(container, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutation.disconnect();
    };
  }, [container]);

  return ref;
}
