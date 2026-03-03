"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/* ── Constants ─────────────────────────────────────────── */

const PARTICLE_COUNT = 80;       // Very low — performance first
const FIELD_RADIUS = 18;         // Spread radius in world units
const DRIFT_SPEED = 0.06;        // Slow, atmospheric drift
const PARTICLE_SIZE = 2.5;       // px — subtle dots
const OPACITY = 0.35;            // Keep it atmospheric
const COLOR = 0x06b6d4;          // Cyan-500

/**
 * Lightweight Three.js particle field.
 *
 * - Fixed behind all content (z-index: -5, pointer-events: none)
 * - Renders at 0.6× device pixel ratio for performance
 * - Self-cleans on unmount (geometry, material, renderer, RAF)
 * - Respects prefers-reduced-motion
 * - Responsive via ResizeObserver
 */
export default function ParticleField() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    /* ── Reduced motion check ──────────────────────────── */
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    /* ── Scene setup ───────────────────────────────────── */
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.z = 20;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio * 0.6, 1.2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    /* ── Particles ─────────────────────────────────────── */
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const velocities = new Float32Array(PARTICLE_COUNT * 3);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      // Random positions within a sphere
      positions[i3] = (Math.random() - 0.5) * FIELD_RADIUS * 2;
      positions[i3 + 1] = (Math.random() - 0.5) * FIELD_RADIUS * 2;
      positions[i3 + 2] = (Math.random() - 0.5) * FIELD_RADIUS;

      // Slow random velocities
      velocities[i3] = (Math.random() - 0.5) * DRIFT_SPEED;
      velocities[i3 + 1] = (Math.random() - 0.5) * DRIFT_SPEED;
      velocities[i3 + 2] = (Math.random() - 0.5) * DRIFT_SPEED * 0.5;
    }

    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );

    const material = new THREE.PointsMaterial({
      color: COLOR,
      size: PARTICLE_SIZE,
      sizeAttenuation: true,
      transparent: true,
      opacity: OPACITY,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    /* ── Animation loop ────────────────────────────────── */
    let rafId = 0;

    function animate() {
      rafId = requestAnimationFrame(animate);

      const posAttr = geometry.attributes.position as THREE.BufferAttribute;
      const posArray = posAttr.array as Float32Array;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;

        posArray[i3] += velocities[i3];
        posArray[i3 + 1] += velocities[i3 + 1];
        posArray[i3 + 2] += velocities[i3 + 2];

        // Wrap around boundaries
        for (let axis = 0; axis < 3; axis++) {
          const limit = axis === 2 ? FIELD_RADIUS * 0.5 : FIELD_RADIUS;
          if (posArray[i3 + axis] > limit) posArray[i3 + axis] = -limit;
          if (posArray[i3 + axis] < -limit) posArray[i3 + axis] = limit;
        }
      }

      posAttr.needsUpdate = true;

      // Very gentle overall rotation
      particles.rotation.y += 0.0002;
      particles.rotation.x += 0.0001;

      renderer.render(scene, camera);
    }

    if (!prefersReduced) {
      animate();
    } else {
      // Render a single static frame
      renderer.render(scene, camera);
    }

    /* ── Resize handling ───────────────────────────────── */
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width === 0 || height === 0) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    observer.observe(container);

    /* ── Cleanup ───────────────────────────────────────── */
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0"
      style={{ zIndex: -5 }}
    />
  );
}
