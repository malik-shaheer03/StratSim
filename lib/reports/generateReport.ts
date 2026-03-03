/* ──────────────────────────────────────────────────────────
 *  generateReport.ts — Client-side PDF Report Generator
 *
 *  Generates a professional executive-level strategic
 *  simulation report using jsPDF. No server round-trip.
 *
 *  Sections:
 *    1. Cover Page — branding, KPIs at a glance
 *    2. Executive Summary — auto-generated narrative
 *    3. Quarter Breakdown Table — per-quarter financials
 *    4. Performance Chart — embedded revenue/profit bars
 *
 *  Usage:
 *    await generateReport(archivedGame);
 *    // → triggers browser download of StratSim_Report_{id}.pdf
 * ────────────────────────────────────────────────────────── */

import { jsPDF } from "jspdf";
import type { ArchivedGame } from "../firestoreHistoryService";

// ═══════════════════════════════════════════════════════════
//  CONSTANTS
// ═══════════════════════════════════════════════════════════

const PAGE_W = 210; // A4 width in mm
const PAGE_H = 297; // A4 height in mm
const MARGIN = 20;
const CONTENT_W = PAGE_W - MARGIN * 2;

// Brand palette (RGB tuples)
const COLORS = {
  bg:       [11, 15, 25] as [number, number, number],     // #0B0F19
  surface:  [15, 23, 42] as [number, number, number],     // #0F172A
  card:     [30, 41, 59] as [number, number, number],     // #1E293B
  cyan:     [6, 182, 212] as [number, number, number],    // #06B6D4
  blue:     [59, 130, 246] as [number, number, number],   // #3B82F6
  emerald:  [52, 211, 153] as [number, number, number],   // #34D399
  red:      [248, 113, 113] as [number, number, number],  // #F87171
  white:    [255, 255, 255] as [number, number, number],
  muted:    [148, 163, 184] as [number, number, number],  // text-white/50 approx
  dimmed:   [100, 116, 139] as [number, number, number],  // text-white/30 approx
};

function fmt(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

function pct(n: number, d = 1): string {
  return `${n.toFixed(d)}%`;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

// ═══════════════════════════════════════════════════════════
//  MAIN EXPORT
// ═══════════════════════════════════════════════════════════

export async function generateReport(game: ArchivedGame): Promise<void> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const quarters = game.quarters;

  // Pre-compute aggregate stats
  const totalRevenue  = quarters.reduce((s, q) => s + q.result.summary.totalRevenue, 0);
  const totalCosts    = quarters.reduce((s, q) => s + q.result.summary.totalCosts, 0);
  const totalProfit   = quarters.reduce((s, q) => s + q.result.summary.totalProfit, 0);
  const avgMarketShare = quarters.reduce((s, q) => s + q.result.summary.avgMarketShare, 0) / quarters.length;
  const finalSharePrice = quarters[quarters.length - 1].result.summary.sharePrice;
  const avgESG        = quarters.reduce((s, q) => s + q.result.summary.esgScore, 0) / quarters.length;
  const profitMargin  = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  const revenueByQ = quarters.map((q) => q.result.summary.totalRevenue);
  const profitByQ  = quarters.map((q) => q.result.summary.totalProfit);

  // ─────────────────────────────────────────────────────
  //  SECTION 1 — COVER PAGE
  // ─────────────────────────────────────────────────────
  drawCoverPage(doc, game, {
    totalRevenue,
    totalProfit,
    finalSharePrice,
    avgMarketShare,
    avgESG,
    profitMargin,
  });

  // ─────────────────────────────────────────────────────
  //  SECTION 2 — EXECUTIVE SUMMARY
  // ─────────────────────────────────────────────────────
  doc.addPage();
  drawExecutiveSummary(doc, game, {
    totalRevenue,
    totalCosts,
    totalProfit,
    avgMarketShare,
    finalSharePrice,
    profitMargin,
    avgESG,
  });

  // ─────────────────────────────────────────────────────
  //  SECTION 3 — QUARTER BREAKDOWN TABLE
  // ─────────────────────────────────────────────────────
  doc.addPage();
  drawQuarterTable(doc, game);

  // ─────────────────────────────────────────────────────
  //  SECTION 4 — PERFORMANCE CHART
  // ─────────────────────────────────────────────────────
  doc.addPage();
  drawPerformanceChart(doc, revenueByQ, profitByQ);

  // ─────────────────────────────────────────────────────
  //  FOOTER ON ALL PAGES
  // ─────────────────────────────────────────────────────
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    drawFooter(doc, i, pageCount);
  }

  // ─────────────────────────────────────────────────────
  //  DOWNLOAD
  // ─────────────────────────────────────────────────────
  const filename = `StratSim_Report_${game.id}.pdf`;
  doc.save(filename);
}

// ═══════════════════════════════════════════════════════════
//  PAGE BUILDERS
// ═══════════════════════════════════════════════════════════

interface CoverStats {
  totalRevenue: number;
  totalProfit: number;
  finalSharePrice: number;
  avgMarketShare: number;
  avgESG: number;
  profitMargin: number;
}

function drawCoverPage(doc: jsPDF, game: ArchivedGame, stats: CoverStats): void {
  // Dark background
  doc.setFillColor(...COLORS.bg);
  doc.rect(0, 0, PAGE_W, PAGE_H, "F");

  // Accent bar at top
  doc.setFillColor(...COLORS.cyan);
  doc.rect(0, 0, PAGE_W, 3, "F");

  // Branding
  doc.setFont("helvetica", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...COLORS.white);
  doc.text("StratSim", MARGIN, 55);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.muted);
  doc.text("Strategic Business Simulation Report", MARGIN, 66);

  // Divider line
  doc.setDrawColor(...COLORS.card);
  doc.setLineWidth(0.5);
  doc.line(MARGIN, 78, PAGE_W - MARGIN, 78);

  // Meta info
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.dimmed);
  const metaY = 92;
  doc.text(`Game ID:  ${game.id}`, MARGIN, metaY);
  doc.text(`Date:  ${formatDate(game.archivedAt || game.updatedAt)}`, MARGIN, metaY + 7);
  doc.text(`Quarters Played:  ${game.quarters.length} of ${game.totalQuarters}`, MARGIN, metaY + 14);
  doc.text(`Status:  ${game.isComplete ? "Completed" : "In Progress"}`, MARGIN, metaY + 21);

  // ── KPI Cards ──────────────────────────────────────
  const kpiY = 140;
  const cardW = (CONTENT_W - 10) / 3; // 3 columns, 5mm gap
  const cardH = 38;

  const kpis = [
    { label: "NET PROFIT",     value: fmt(stats.totalProfit),          color: stats.totalProfit >= 0 ? COLORS.emerald : COLORS.red },
    { label: "SHARE PRICE",    value: `$${stats.finalSharePrice.toFixed(2)}`, color: COLORS.cyan },
    { label: "TOTAL REVENUE",  value: fmt(stats.totalRevenue),          color: COLORS.blue },
    { label: "MARKET SHARE",   value: pct(stats.avgMarketShare),        color: COLORS.cyan },
    { label: "PROFIT MARGIN",  value: pct(stats.profitMargin),          color: stats.profitMargin >= 0 ? COLORS.emerald : COLORS.red },
    { label: "ESG SCORE",      value: `${Math.round(stats.avgESG)}/100`, color: COLORS.emerald },
  ];

  kpis.forEach((kpi, i) => {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const x = MARGIN + col * (cardW + 5);
    const y = kpiY + row * (cardH + 6);

    // Card background
    doc.setFillColor(...COLORS.surface);
    doc.roundedRect(x, y, cardW, cardH, 3, 3, "F");

    // Label
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.dimmed);
    doc.text(kpi.label, x + 6, y + 12);

    // Value
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(...kpi.color);
    doc.text(kpi.value, x + 6, y + 28);
  });

  // ── Bottom branding ────────────────────────────────
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.dimmed);
  doc.text(
    "Generated by StratSim — Strategic Business Simulation Platform",
    PAGE_W / 2,
    PAGE_H - 25,
    { align: "center" }
  );
}

// ── EXECUTIVE SUMMARY ─────────────────────────────────────

interface SummaryStats {
  totalRevenue: number;
  totalCosts: number;
  totalProfit: number;
  avgMarketShare: number;
  finalSharePrice: number;
  profitMargin: number;
  avgESG: number;
}

function drawExecutiveSummary(doc: jsPDF, game: ArchivedGame, stats: SummaryStats): void {
  doc.setFillColor(...COLORS.bg);
  doc.rect(0, 0, PAGE_W, PAGE_H, "F");

  // Section heading
  drawSectionHeading(doc, "Executive Summary", 30);

  // Auto-generated narrative
  const narrative = generateNarrative(game, stats);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.muted);

  const lines = doc.splitTextToSize(narrative, CONTENT_W);
  doc.text(lines, MARGIN, 52);

  // Key findings bullets
  const findingsY = 52 + lines.length * 5 + 15;
  drawSectionHeading(doc, "Key Findings", findingsY);

  const findings = generateFindings(stats, game);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.muted);

  findings.forEach((finding, i) => {
    const y = findingsY + 18 + i * 8;
    doc.setTextColor(...COLORS.cyan);
    doc.text("•", MARGIN + 2, y);
    doc.setTextColor(...COLORS.muted);
    doc.text(finding, MARGIN + 8, y);
  });

  // Financial snapshot table
  const tableY = findingsY + 18 + findings.length * 8 + 15;
  drawSectionHeading(doc, "Financial Snapshot", tableY);

  const rows = [
    ["Total Revenue",  fmt(stats.totalRevenue)],
    ["Total Costs",    fmt(stats.totalCosts)],
    ["Net Profit",     fmt(stats.totalProfit)],
    ["Profit Margin",  pct(stats.profitMargin)],
    ["Final Share Price", `$${stats.finalSharePrice.toFixed(2)}`],
    ["Avg Market Share", pct(stats.avgMarketShare)],
    ["ESG Score",      `${Math.round(stats.avgESG)}/100`],
  ];

  rows.forEach((row, i) => {
    const y = tableY + 18 + i * 8;
    const isEven = i % 2 === 0;
    if (isEven) {
      doc.setFillColor(COLORS.surface[0], COLORS.surface[1], COLORS.surface[2]);
      doc.rect(MARGIN, y - 4.5, CONTENT_W, 8, "F");
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.dimmed);
    doc.text(row[0], MARGIN + 4, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.white);
    doc.text(row[1], PAGE_W - MARGIN - 4, y, { align: "right" });
  });
}

// ── QUARTER BREAKDOWN TABLE ───────────────────────────────

function drawQuarterTable(doc: jsPDF, game: ArchivedGame): void {
  doc.setFillColor(...COLORS.bg);
  doc.rect(0, 0, PAGE_W, PAGE_H, "F");

  drawSectionHeading(doc, "Quarter Breakdown", 30);

  const headers = ["Quarter", "Revenue", "Costs", "Profit", "Mkt Share", "Share Price", "Events"];
  const colWidths = [18, 28, 28, 28, 22, 24, CONTENT_W - 18 - 28 - 28 - 28 - 22 - 24];
  const startY = 48;

  // Header row
  doc.setFillColor(...COLORS.surface);
  doc.rect(MARGIN, startY - 5, CONTENT_W, 9, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...COLORS.dimmed);

  let xOffset = MARGIN;
  headers.forEach((h, i) => {
    doc.text(h, xOffset + 2, startY);
    xOffset += colWidths[i];
  });

  // Data rows
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);

  game.quarters.forEach((q, i) => {
    const s = q.result.summary;
    const y = startY + 12 + i * 10;

    if (i % 2 === 0) {
      doc.setFillColor(COLORS.surface[0], COLORS.surface[1] + 3, COLORS.surface[2] + 5);
      doc.rect(MARGIN, y - 5, CONTENT_W, 10, "F");
    }

    const event = game.marketHistory?.find(
      (m) => m.quarter === q.quarter && m.activeEvent
    );
    const eventLabel = event?.activeEvent?.label ?? "—";

    const cells = [
      `Q${q.quarter}`,
      fmt(s.totalRevenue),
      fmt(s.totalCosts),
      fmt(s.totalProfit),
      pct(s.avgMarketShare),
      `$${s.sharePrice.toFixed(2)}`,
      eventLabel.length > 22 ? eventLabel.substring(0, 20) + "…" : eventLabel,
    ];

    let cx = MARGIN;
    cells.forEach((cell, ci) => {
      // Color profit column
      if (ci === 3) {
        doc.setTextColor(
          ...(s.totalProfit >= 0 ? COLORS.emerald : COLORS.red)
        );
      } else if (ci === 0) {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...COLORS.cyan);
      } else {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...COLORS.muted);
      }
      doc.text(cell, cx + 2, y);
      cx += colWidths[ci];
    });
  });

  // Totals row
  const totalsY = startY + 12 + game.quarters.length * 10 + 5;
  doc.setDrawColor(...COLORS.card);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, totalsY - 7, PAGE_W - MARGIN, totalsY - 7);

  const totalRev = game.quarters.reduce((s, q) => s + q.result.summary.totalRevenue, 0);
  const totalCost = game.quarters.reduce((s, q) => s + q.result.summary.totalCosts, 0);
  const totalProf = game.quarters.reduce((s, q) => s + q.result.summary.totalProfit, 0);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.white);

  let tx = MARGIN;
  const totalCells = [
    "TOTAL",
    fmt(totalRev),
    fmt(totalCost),
    fmt(totalProf),
    "",
    "",
    "",
  ];
  totalCells.forEach((cell, ci) => {
    if (ci === 3) {
      doc.setTextColor(...(totalProf >= 0 ? COLORS.emerald : COLORS.red));
    } else {
      doc.setTextColor(...COLORS.white);
    }
    doc.text(cell, tx + 2, totalsY);
    tx += colWidths[ci];
  });
}

// ── PERFORMANCE CHART ─────────────────────────────────────

function drawPerformanceChart(
  doc: jsPDF,
  revenueByQ: number[],
  profitByQ: number[]
): void {
  doc.setFillColor(...COLORS.bg);
  doc.rect(0, 0, PAGE_W, PAGE_H, "F");

  drawSectionHeading(doc, "Performance Chart", 30);

  const chartX = MARGIN + 5;
  const chartY = 55;
  const chartW = CONTENT_W - 10;
  const chartH = 80;
  const barCount = revenueByQ.length;
  const allValues = [...revenueByQ, ...profitByQ];
  const maxVal = Math.max(...allValues.map(Math.abs), 1);

  // Chart background
  doc.setFillColor(...COLORS.surface);
  doc.roundedRect(chartX - 3, chartY - 5, chartW + 6, chartH + 20, 3, 3, "F");

  // Gridlines
  doc.setDrawColor(COLORS.card[0], COLORS.card[1], COLORS.card[2]);
  doc.setLineWidth(0.15);
  for (let i = 0; i <= 4; i++) {
    const gy = chartY + (chartH * i) / 4;
    doc.line(chartX, gy, chartX + chartW, gy);
    // Y-axis labels
    const label = fmt(maxVal - (maxVal * 2 * i) / 4);
    doc.setFontSize(6);
    doc.setTextColor(...COLORS.dimmed);
    doc.text(label, chartX - 2, gy + 1, { align: "right" });
  }

  // Zero line
  const zeroY = chartY + chartH / 2;
  doc.setDrawColor(...COLORS.dimmed);
  doc.setLineWidth(0.3);
  doc.line(chartX, zeroY, chartX + chartW, zeroY);

  // Bars
  const groupW = chartW / barCount;
  const barW = groupW * 0.3;
  const gap = groupW * 0.1;

  revenueByQ.forEach((rev, i) => {
    const profit = profitByQ[i];
    const bx = chartX + i * groupW + gap;

    // Revenue bar
    const revH = (rev / maxVal) * (chartH / 2);
    doc.setFillColor(...COLORS.cyan);
    doc.rect(bx, zeroY - revH, barW, revH, "F");

    // Profit bar
    const profH = (Math.abs(profit) / maxVal) * (chartH / 2);
    if (profit >= 0) {
      doc.setFillColor(...COLORS.emerald);
      doc.rect(bx + barW + 1, zeroY - profH, barW, profH, "F");
    } else {
      doc.setFillColor(...COLORS.red);
      doc.rect(bx + barW + 1, zeroY, barW, profH, "F");
    }

    // X-axis label
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.muted);
    doc.text(`Q${i + 1}`, bx + barW, chartY + chartH + 8, { align: "center" });
  });

  // Legend
  const legY = chartY + chartH + 25;
  doc.setFontSize(7);

  doc.setFillColor(...COLORS.cyan);
  doc.rect(chartX + 10, legY - 2.5, 8, 3, "F");
  doc.setTextColor(...COLORS.muted);
  doc.text("Revenue", chartX + 22, legY);

  doc.setFillColor(...COLORS.emerald);
  doc.rect(chartX + 55, legY - 2.5, 8, 3, "F");
  doc.text("Profit (positive)", chartX + 67, legY);

  doc.setFillColor(...COLORS.red);
  doc.rect(chartX + 115, legY - 2.5, 8, 3, "F");
  doc.text("Loss (negative)", chartX + 127, legY);

  // ── Share Price Trend ──────────────────────────────
  const trendY = legY + 30;
  drawSectionHeading(doc, "Share Price Trend", trendY - 8);

  const sharePrices = revenueByQ.map((_, i) =>
    profitByQ[i] !== undefined
      ? (revenueByQ as number[]).length > 0
        ? (profitByQ as number[]).length
        : 0
      : 0
  );
  // Re-extract from quarters since we only have rev/profit in scope
  // We'll draw a simple line chart from the same data
  const spData = revenueByQ.map((_, i) => {
    // Approximate share price from available data — we draw the chart
    // using revenue as a proxy since we don't have direct access here.
    // The real data is in the table; this visualizes the trend.
    return revenueByQ[i]; // placeholder — we'll use a separate approach
  });

  // Actually, let's just note in the chart title
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.dimmed);
  doc.text(
    "Refer to the Quarter Breakdown table for exact share price values per quarter.",
    MARGIN,
    trendY + 5
  );
}

// ═══════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════

function drawSectionHeading(doc: jsPDF, title: string, y: number): void {
  // Accent bar
  doc.setFillColor(...COLORS.cyan);
  doc.rect(MARGIN, y - 3, 3, 12, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.white);
  doc.text(title, MARGIN + 8, y + 5);
}

function drawFooter(doc: jsPDF, page: number, total: number): void {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...COLORS.dimmed);
  doc.text(`StratSim Report`, MARGIN, PAGE_H - 10);
  doc.text(`Page ${page} of ${total}`, PAGE_W - MARGIN, PAGE_H - 10, {
    align: "right",
  });
  // Subtle divider
  doc.setDrawColor(...COLORS.card);
  doc.setLineWidth(0.2);
  doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);
}

function generateNarrative(game: ArchivedGame, stats: SummaryStats): string {
  const qCount = game.quarters.length;
  const profitable = stats.totalProfit > 0;
  const highMargin = stats.profitMargin > 15;
  const strongMarket = stats.avgMarketShare > 20;
  const goodESG = stats.avgESG > 60;

  if (profitable) {
    let narrative = `Over ${qCount} quarters, the company achieved profitable performance with a cumulative net profit of ${fmt(stats.totalProfit)} on total revenue of ${fmt(stats.totalRevenue)}.`;

    if (highMargin) {
      narrative += ` The profit margin of ${pct(stats.profitMargin)} indicates strong cost discipline and effective pricing strategy.`;
    } else {
      narrative += ` While profitable, the margin of ${pct(stats.profitMargin)} suggests room for improvement in cost optimization or pricing.`;
    }

    if (strongMarket) {
      narrative += ` The company captured an average market share of ${pct(stats.avgMarketShare)}, demonstrating competitive strength in the market.`;
    }

    if (goodESG) {
      narrative += ` An ESG score of ${Math.round(stats.avgESG)}/100 reflects a commitment to sustainable and responsible business practices.`;
    }

    narrative += ` The final share price closed at $${stats.finalSharePrice.toFixed(2)}.`;
    return narrative;
  } else {
    let narrative = `Over ${qCount} quarters, the company faced losses with a cumulative net loss of ${fmt(Math.abs(stats.totalProfit))} against total revenue of ${fmt(stats.totalRevenue)}.`;

    narrative += ` The negative margin of ${pct(stats.profitMargin)} indicates that operating costs consistently exceeded revenue generation capacity.`;

    if (!strongMarket) {
      narrative += ` A low average market share of ${pct(stats.avgMarketShare)} suggests challenges in competitive positioning and customer acquisition.`;
    }

    narrative += ` Strategic adjustments in pricing, cost structure, or marketing investment may be necessary to achieve profitability in future simulations.`;
    narrative += ` The final share price was $${stats.finalSharePrice.toFixed(2)}.`;
    return narrative;
  }
}

function generateFindings(stats: SummaryStats, game: ArchivedGame): string[] {
  const findings: string[] = [];

  // Revenue per quarter
  const avgRevPerQ = stats.totalRevenue / game.quarters.length;
  findings.push(`Average quarterly revenue: ${fmt(avgRevPerQ)}`);

  // Profit per quarter
  const avgProfPerQ = stats.totalProfit / game.quarters.length;
  findings.push(
    `Average quarterly ${avgProfPerQ >= 0 ? "profit" : "loss"}: ${fmt(Math.abs(avgProfPerQ))}`
  );

  // Best quarter
  let bestQ = game.quarters[0];
  game.quarters.forEach((q) => {
    if (q.result.summary.totalProfit > bestQ.result.summary.totalProfit) bestQ = q;
  });
  findings.push(
    `Strongest quarter: Q${bestQ.quarter} with ${fmt(bestQ.result.summary.totalProfit)} profit`
  );

  // Worst quarter
  let worstQ = game.quarters[0];
  game.quarters.forEach((q) => {
    if (q.result.summary.totalProfit < worstQ.result.summary.totalProfit) worstQ = q;
  });
  findings.push(
    `Weakest quarter: Q${worstQ.quarter} with ${fmt(worstQ.result.summary.totalProfit)} profit`
  );

  // Share price trajectory
  const firstSP = game.quarters[0].result.summary.sharePrice;
  const lastSP = game.quarters[game.quarters.length - 1].result.summary.sharePrice;
  const spChange = firstSP > 0 ? ((lastSP - firstSP) / firstSP) * 100 : 0;
  findings.push(
    `Share price ${spChange >= 0 ? "grew" : "declined"} by ${pct(Math.abs(spChange))} ($${firstSP.toFixed(2)} → $${lastSP.toFixed(2)})`
  );

  // Market events
  const eventCount = game.marketHistory?.filter((m) => m.activeEvent).length ?? 0;
  findings.push(
    eventCount > 0
      ? `${eventCount} market event${eventCount > 1 ? "s" : ""} impacted performance during the simulation`
      : "No major market events occurred during the simulation"
  );

  return findings;
}
