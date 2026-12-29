import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildReportChartSvg, renderReportChartPng } from './chart.js';
import { buildExpenseReportSummary } from './reports.js';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('report chart SVG & PNG generator', () => {
  it('renders valid PNG for multi-category report', () => {
    const summary = buildExpenseReportSummary('month', [
      {
        categoryId: 1,
        categorySlug: 'ovqat',
        categoryName: 'Ovqat',
        categoryEmoji: '🍽',
        categoryColor: '#F97316',
        amount: '67000.00',
      },
      {
        categoryId: 2,
        categorySlug: 'yolkira',
        categoryName: "Yo'lkira",
        categoryEmoji: '🚕',
        categoryColor: '#3B82F6',
        amount: '15000.00',
      },
      {
        categoryId: 4,
        categorySlug: 'oqish',
        categoryName: "O'qish",
        categoryEmoji: '📚',
        categoryColor: '#10B981',
        amount: '18000.00',
      },
    ]);

    const svg = buildReportChartSvg(summary);
    assert.match(svg, /<svg/);
    assert.match(svg, /Shu oy/);
    assert.match(svg, /Ovqat/);

    const png = renderReportChartPng(summary);
    assert.ok(png.length > 1000, 'PNG buffer should be non-trivial');
    assert.equal(png.subarray(0, 8).equals(PNG_MAGIC), true);
  });

  it('renders valid PNG for single-category 100% report', () => {
    const summary = buildExpenseReportSummary('today', [
      {
        categoryId: 2,
        categorySlug: 'yolkira',
        categoryName: "Yo'lkira",
        categoryEmoji: '🚕',
        categoryColor: '#3B82F6',
        amount: '15000.00',
      },
    ]);

    const png = renderReportChartPng(summary);
    assert.ok(png.length > 1000);
    assert.equal(png.subarray(0, 8).equals(PNG_MAGIC), true);
  });
});
