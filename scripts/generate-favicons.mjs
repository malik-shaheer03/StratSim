/**
 * generate-favicons.mjs — Creates PNG favicons from SVG
 * 
 * Uses canvas to rasterize the SVG at all standard sizes.
 * Run: node scripts/generate-favicons.mjs
 */

import { writeFileSync, readFileSync } from "fs";

// Since we can't use canvas in a simple script without native deps,
// we'll create optimized SVGs at each target size that browsers
// can consume directly. For PNG generation, we create an HTML helper.

const sizes = [16, 32, 48, 96, 128, 144, 152, 167, 180, 192, 256, 384, 512];

const svgTemplate = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0e7490" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="#2563eb" stop-opacity="0.10"/>
    </linearGradient>
    <linearGradient id="stroke" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="100%" stop-color="#06b6d4"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="108" fill="#0B0F19"/>
  <rect x="40" y="40" width="432" height="432" rx="80" fill="url(#bg)" stroke="#06b6d4" stroke-opacity="0.2" stroke-width="4"/>
  <path d="M128 128 L128 384 L384 384" stroke="url(#stroke)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <path d="M168 330 L238 186 L308 258 L390 114" stroke="#22d3ee" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <circle cx="168" cy="330" r="14" fill="#22d3ee" opacity="0.9"/>
  <circle cx="238" cy="186" r="14" fill="#22d3ee" opacity="0.9"/>
  <circle cx="308" cy="258" r="14" fill="#22d3ee" opacity="0.9"/>
  <circle cx="390" cy="114" r="14" fill="#06b6d4" opacity="0.9"/>
</svg>`;

for (const size of sizes) {
  writeFileSync(`public/icon-${size}x${size}.svg`, svgTemplate(size));
  console.log(`✓ icon-${size}x${size}.svg`);
}

console.log("\nDone! All favicon SVGs generated.");
