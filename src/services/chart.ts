import { Resvg } from '@resvg/resvg-js';
import { formatCurrency } from '../utils/format.js';
import { formatPercentage, type ExpenseReportSummary } from './reports.js';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeDonutSlice(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export function buildReportChartSvg(report: ExpenseReportSummary): string {
  const width = 820;
  const rowCount = Math.max(report.items.length, 1);
  const height = Math.max(460, 140 + rowCount * 54);

  const cx = 200;
  const cy = Math.round(height / 2) + 28;
  const outerR = 122;
  const innerR = 72;

  const totalFormatted = formatCurrency(report.totalAmount, report.currency);
  const countLabel = `${report.transactionCount} ta yozuv`;

  const slicesSvg: string[] = [];

  if (report.items.length === 1) {
    const only = report.items[0]!;
    const ringRadius = (outerR + innerR) / 2;
    const strokeWidth = outerR - innerR;
    slicesSvg.push(
      `<circle cx="${cx}" cy="${cy}" r="${ringRadius}" fill="none" stroke="${escapeXml(only.color)}" stroke-width="${strokeWidth}" />`,
    );
  } else {
    let currentAngle = 0;
    for (const item of report.items) {
      const share = report.totalAmount > 0 ? item.amount / report.totalAmount : 0;
      const sweep = share * 360;
      if (sweep <= 0.1) {
        continue;
      }

      const safeEnd = Math.min(currentAngle + sweep, 359.99);
      const d = describeDonutSlice(cx, cy, outerR, innerR, currentAngle, safeEnd);
      slicesSvg.push(
        `<path d="${d}" fill="${escapeXml(item.color)}" stroke="#FFFFFF" stroke-width="2" />`,
      );
      currentAngle += sweep;
    }
  }

  const legendStartX = 380;
  const legendWidth = 396;
  const legendTopY = 132;
  const rowStep = 50;

  const legendSvg = report.items
    .map((item, idx) => {
      const y = legendTopY + idx * rowStep;
      const barWidth = Math.max(6, Math.round((item.percentage / 100) * legendWidth));
      const amountText = formatCurrency(item.amount, report.currency);
      const pctText = formatPercentage(item.percentage);

      return [
        `<circle cx="${legendStartX + 7}" cy="${y - 5}" r="6" fill="${escapeXml(item.color)}" />`,
        `<text x="${legendStartX + 22}" y="${y}" font-size="16" font-weight="600" fill="#0F172A">${escapeXml(item.name)}</text>`,
        `<text x="${legendStartX + legendWidth}" y="${y}" font-size="15" font-weight="600" fill="#334155" text-anchor="end">${escapeXml(amountText)} (${escapeXml(pctText)})</text>`,
        `<rect x="${legendStartX}" y="${y + 10}" width="${legendWidth}" height="8" rx="4" fill="#E2E8F0" />`,
        `<rect x="${legendStartX}" y="${y + 10}" width="${barWidth}" height="8" rx="4" fill="${escapeXml(item.color)}" />`,
      ].join('');
    })
    .join('\n    ');

  const centerFontSize = totalFormatted.length > 13 ? 16 : 19;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" rx="20" fill="#F8FAFC" />
  <rect x="16" y="16" width="${width - 32}" height="${height - 32}" rx="16" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5" />

  <g font-family="Segoe UI, DejaVu Sans, Arial, sans-serif">
    <text x="44" y="60" font-size="24" font-weight="700" fill="#0F172A">Pullim · ${escapeXml(report.periodLabel)}</text>
    <text x="44" y="86" font-size="14" fill="#64748B">Kategoriyalar kesimidagi xarajatlar ulushi</text>
    <text x="${width - 44}" y="62" font-size="22" font-weight="700" fill="#0F172A" text-anchor="end">${escapeXml(totalFormatted)}</text>
    <text x="${width - 44}" y="86" font-size="14" fill="#64748B" text-anchor="end">${escapeXml(countLabel)}</text>
    <line x1="44" y1="104" x2="${width - 44}" y2="104" stroke="#E2E8F0" stroke-width="1" />

    ${slicesSvg.join('\n    ')}

    <text x="${cx}" y="${cy - 4}" font-size="${centerFontSize}" font-weight="700" fill="#0F172A" text-anchor="middle">${escapeXml(totalFormatted)}</text>
    <text x="${cx}" y="${cy + 20}" font-size="13" fill="#64748B" text-anchor="middle">${escapeXml(countLabel)}</text>

    ${legendSvg}
  </g>
</svg>`;
}

export function renderReportChartPng(report: ExpenseReportSummary): Buffer {
  const svg = buildReportChartSvg(report);
  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: 820,
    },
    font: {
      loadSystemFonts: true,
      defaultFontFamily: 'Segoe UI',
    },
  });

  const rendered = resvg.render();
  return Buffer.from(rendered.asPng());
}
