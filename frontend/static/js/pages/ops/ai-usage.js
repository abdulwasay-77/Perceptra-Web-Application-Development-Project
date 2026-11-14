/**
 * Perceptra Phase 1 — AI Usage & Cost Page (F-24, FR-AD-05..06)
 * Tracks Gemini 2.5 Flash & Groq Llama 3.3 escalation calls, token volume,
 * PKR/USD spend per customer organisation and month, plus CSV export.
 */

import { boot } from '../../app.js';
import {
  renderNightScanChart,
  renderAccessibleChartTable,
  BRAND_CATEGORICAL_PALETTE
} from '../../components/charts.js';
import {
  USD_TO_PKR_RATE,
  escapeHtml,
  formatPkr,
  formatUsd,
  downloadTextFile,
  bindChartTableToggle
} from './_common.js';

const AI_USAGE_RECORDS = [
  {
    month: '2026-12',
    monthLabel: 'December 2026',
    orgId: 'org-alnoor',
    orgName: 'Al-Noor Mobile & Electronics',
    plan: 'Business',
    geminiCalls: 98,
    groqCalls: 44,
    inputTokensK: 392,
    outputTokensK: 118,
    usdCost: 5.12,
    quotaCalls: 300
  },
  {
    month: '2026-12',
    monthLabel: 'December 2026',
    orgId: 'org-khyber',
    orgName: 'Khyber Pharmacy Chain',
    plan: 'Business',
    geminiCalls: 214,
    groqCalls: 96,
    inputTokensK: 880,
    outputTokensK: 265,
    usdCost: 11.45,
    quotaCalls: 600
  },
  {
    month: '2026-12',
    monthLabel: 'December 2026',
    orgId: 'org-mehran',
    orgName: 'Mehran Supermart',
    plan: 'Starter',
    geminiCalls: 41,
    groqCalls: 23,
    inputTokensK: 164,
    outputTokensK: 49,
    usdCost: 1.48,
    quotaCalls: 150
  },
  {
    month: '2026-12',
    monthLabel: 'December 2026',
    orgId: 'org-chenab',
    orgName: 'Chenab Jewellers',
    plan: 'Trial',
    geminiCalls: 10,
    groqCalls: 4,
    inputTokensK: 44,
    outputTokensK: 13,
    usdCost: 0.37,
    quotaCalls: 50
  },
  {
    month: '2026-11',
    monthLabel: 'November 2026',
    orgId: 'org-alnoor',
    orgName: 'Al-Noor Mobile & Electronics',
    plan: 'Business',
    geminiCalls: 86,
    groqCalls: 39,
    inputTokensK: 344,
    outputTokensK: 102,
    usdCost: 4.51,
    quotaCalls: 300
  },
  {
    month: '2026-11',
    monthLabel: 'November 2026',
    orgId: 'org-khyber',
    orgName: 'Khyber Pharmacy Chain',
    plan: 'Business',
    geminiCalls: 189,
    groqCalls: 81,
    inputTokensK: 760,
    outputTokensK: 228,
    usdCost: 9.84,
    quotaCalls: 600
  },
  {
    month: '2026-11',
    monthLabel: 'November 2026',
    orgId: 'org-mehran',
    orgName: 'Mehran Supermart',
    plan: 'Starter',
    geminiCalls: 38,
    groqCalls: 17,
    inputTokensK: 142,
    outputTokensK: 44,
    usdCost: 1.32,
    quotaCalls: 150
  },
  {
    month: '2026-11',
    monthLabel: 'November 2026',
    orgId: 'org-chenab',
    orgName: 'Chenab Jewellers',
    plan: 'Trial',
    geminiCalls: 8,
    groqCalls: 3,
    inputTokensK: 30,
    outputTokensK: 9,
    usdCost: 0.28,
    quotaCalls: 50
  },
  {
    month: '2026-10',
    monthLabel: 'October 2026',
    orgId: 'org-alnoor',
    orgName: 'Al-Noor Mobile & Electronics',
    plan: 'Business',
    geminiCalls: 74,
    groqCalls: 32,
    inputTokensK: 298,
    outputTokensK: 91,
    usdCost: 3.92,
    quotaCalls: 300
  },
  {
    month: '2026-10',
    monthLabel: 'October 2026',
    orgId: 'org-khyber',
    orgName: 'Khyber Pharmacy Chain',
    plan: 'Business',
    geminiCalls: 165,
    groqCalls: 67,
    inputTokensK: 650,
    outputTokensK: 196,
    usdCost: 8.41,
    quotaCalls: 600
  },
  {
    month: '2026-10',
    monthLabel: 'October 2026',
    orgId: 'org-mehran',
    orgName: 'Mehran Supermart',
    plan: 'Starter',
    geminiCalls: 31,
    groqCalls: 12,
    inputTokensK: 112,
    outputTokensK: 34,
    usdCost: 1.04,
    quotaCalls: 150
  }
];

const MONTHLY_TREND = [
  { label: 'Jul 2026', geminiUsd: 8.1, groqUsd: 2.3 },
  { label: 'Aug 2026', geminiUsd: 9.4, groqUsd: 2.8 },
  { label: 'Sep 2026', geminiUsd: 10.6, groqUsd: 3.1 },
  { label: 'Oct 2026', geminiUsd: 10.2, groqUsd: 3.17 },
  { label: 'Nov 2026', geminiUsd: 12.15, groqUsd: 3.8 },
  { label: 'Dec 2026', geminiUsd: 14.05, groqUsd: 4.37 }
];

boot(({ toast }) => {
  let selectedMonth = '2026-12';
  let selectedProvider = 'all';

  const monthSelect = document.getElementById('ai-usage-month');
  const providerSelect = document.getElementById('ai-usage-provider');
  const exportBtn = document.getElementById('ai-usage-export-btn');
  const tbody = document.getElementById('ai-usage-tbody');

  const kpiCalls = document.getElementById('ai-kpi-calls');
  const kpiCallsMeta = document.getElementById('ai-kpi-calls-meta');
  const kpiTokens = document.getElementById('ai-kpi-tokens');
  const kpiTokensMeta = document.getElementById('ai-kpi-tokens-meta');
  const kpiUsd = document.getElementById('ai-kpi-usd');
  const kpiUsdMeta = document.getElementById('ai-kpi-usd-meta');
  const kpiPkr = document.getElementById('ai-kpi-pkr');
  const kpiPkrMeta = document.getElementById('ai-kpi-pkr-meta');

  function projectRow(row) {
    const totalRawCalls = row.geminiCalls + row.groqCalls;
    const geminiShare = totalRawCalls > 0 ? row.geminiCalls / totalRawCalls : 0.7;
    const groqShare = 1 - geminiShare;

    let calls = totalRawCalls;
    let factor = 1;
    if (selectedProvider === 'gemini') {
      calls = row.geminiCalls;
      factor = geminiShare;
    } else if (selectedProvider === 'groq') {
      calls = row.groqCalls;
      factor = groqShare;
    }

    const inputTokensK = Math.round(row.inputTokensK * factor);
    const outputTokensK = Math.round(row.outputTokensK * factor);
    const usdCost = Number((row.usdCost * factor).toFixed(2));
    const pkrCost = Math.round(usdCost * USD_TO_PKR_RATE);

    return {
      ...row,
      calls,
      inputTokensK,
      outputTokensK,
      totalTokensK: inputTokensK + outputTokensK,
      usdCost,
      pkrCost,
      quotaPct: Math.min(100, Math.round((totalRawCalls / row.quotaCalls) * 100))
    };
  }

  function getFilteredRows() {
    return AI_USAGE_RECORDS.filter((r) => r.month === selectedMonth).map(projectRow);
  }

  function renderView() {
    const rows = getFilteredRows();
    const totalCalls = rows.reduce((sum, r) => sum + r.calls, 0);
    const totalGemini = rows.reduce((sum, r) => sum + r.geminiCalls, 0);
    const totalGroq = rows.reduce((sum, r) => sum + r.groqCalls, 0);
    const totalInputK = rows.reduce((sum, r) => sum + r.inputTokensK, 0);
    const totalOutputK = rows.reduce((sum, r) => sum + r.outputTokensK, 0);
    const totalTokensM = ((totalInputK + totalOutputK) / 1000).toFixed(2);
    const totalUsd = rows.reduce((sum, r) => sum + r.usdCost, 0);
    const totalPkr = Math.round(totalUsd * USD_TO_PKR_RATE);

    if (kpiCalls) kpiCalls.textContent = totalCalls.toLocaleString('en-PK');
    if (kpiCallsMeta) {
      kpiCallsMeta.textContent =
        selectedProvider === 'all'
          ? `${totalGemini} Gemini · ${totalGroq} Groq`
          : `Filtered to ${selectedProvider === 'gemini' ? 'Gemini 2.5 Flash' : 'Groq Llama 3.3'}`;
    }
    if (kpiTokens) kpiTokens.textContent = `${totalTokensM}M`;
    if (kpiTokensMeta) {
      kpiTokensMeta.textContent = `${totalInputK.toLocaleString('en-PK')}k in · ${totalOutputK.toLocaleString('en-PK')}k out`;
    }
    if (kpiUsd) kpiUsd.textContent = formatUsd(totalUsd);
    if (kpiUsdMeta) kpiUsdMeta.textContent = `${rows.length} billed organisations`;
    if (kpiPkr) kpiPkr.textContent = formatPkr(totalPkr);
    if (kpiPkrMeta) kpiPkrMeta.textContent = `FX reference: PKR ${USD_TO_PKR_RATE} / USD`;

    if (tbody) {
      tbody.innerHTML = rows
        .map((row) => {
          const splitText =
            selectedProvider === 'gemini'
              ? `${row.geminiCalls} Gemini / 0 Groq`
              : selectedProvider === 'groq'
                ? `0 Gemini / ${row.groqCalls} Groq`
                : `${row.geminiCalls} Gemini / ${row.groqCalls} Groq`;
          return `
            <tr>
              <td>
                <div class="fw-semibold text-dark">${escapeHtml(row.orgName)}</div>
                <div class="small text-secondary">${escapeHtml(row.monthLabel)}</div>
              </td>
              <td><span class="pc-pill pc-pill--neutral">${escapeHtml(row.plan)}</span></td>
              <td class="fw-semibold">${row.calls.toLocaleString('en-PK')}</td>
              <td>${row.totalTokensK.toLocaleString('en-PK')}k <span class="text-secondary small">(${row.inputTokensK}k/${row.outputTokensK}k)</span></td>
              <td class="small">${splitText}</td>
              <td>${formatUsd(row.usdCost)}</td>
              <td class="fw-semibold">${formatPkr(row.pkrCost)}</td>
              <td>
                <div class="d-flex align-items-center gap-2">
                  <div class="pc-f1-track flex-grow-1" style="min-width: 72px;">
                    <div class="pc-f1-fill" style="width: ${row.quotaPct}%;"></div>
                  </div>
                  <span class="small text-secondary">${row.quotaPct}%</span>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');
    }

    const splitCanvas = document.getElementById('ai-split-chart');
    if (splitCanvas) {
      const splitValues =
        selectedProvider === 'gemini'
          ? [totalGemini, 0]
          : selectedProvider === 'groq'
            ? [0, totalGroq]
            : [totalGemini, totalGroq];

      renderNightScanChart(splitCanvas, {
        type: 'doughnut',
        data: {
          labels: ['Google Gemini 2.5 Flash (Primary)', 'Groq Llama 3.3 70B (Fallback)'],
          datasets: [
            {
              data: splitValues,
              backgroundColor: [BRAND_CATEGORICAL_PALETTE[0], BRAND_CATEGORICAL_PALETTE[1]],
              borderWidth: 2,
              borderColor: '#FFFFFF'
            }
          ]
        },
        options: {
          cutout: '62%',
          plugins: {
            legend: { position: 'bottom' }
          }
        }
      });

      renderAccessibleChartTable(
        'ai-split-table',
        ['Provider', 'Escalation Calls', 'Estimated Cost (USD)', 'Estimated Cost (PKR)'],
        [
          [
            'Google Gemini 2.5 Flash',
            String(splitValues[0]),
            formatUsd(selectedProvider === 'groq' ? 0 : totalUsd * 0.76),
            formatPkr((selectedProvider === 'groq' ? 0 : totalUsd * 0.76) * USD_TO_PKR_RATE)
          ],
          [
            'Groq Llama 3.3 70B',
            String(splitValues[1]),
            formatUsd(selectedProvider === 'gemini' ? 0 : totalUsd * 0.24),
            formatPkr((selectedProvider === 'gemini' ? 0 : totalUsd * 0.24) * USD_TO_PKR_RATE)
          ]
        ]
      );
    }

    const trendCanvas = document.getElementById('ai-trend-chart');
    if (trendCanvas) {
      const geminiSeries = MONTHLY_TREND.map((m) =>
        selectedProvider === 'groq' ? 0 : Math.round(m.geminiUsd * USD_TO_PKR_RATE)
      );
      const groqSeries = MONTHLY_TREND.map((m) =>
        selectedProvider === 'gemini' ? 0 : Math.round(m.groqUsd * USD_TO_PKR_RATE)
      );

      renderNightScanChart(trendCanvas, {
        type: 'bar',
        data: {
          labels: MONTHLY_TREND.map((m) => m.label),
          datasets: [
            {
              label: 'Gemini 2.5 Flash (PKR)',
              data: geminiSeries,
              backgroundColor: BRAND_CATEGORICAL_PALETTE[0],
              borderRadius: 6
            },
            {
              label: 'Groq Llama 3.3 (PKR)',
              data: groqSeries,
              backgroundColor: BRAND_CATEGORICAL_PALETTE[1],
              borderRadius: 6
            }
          ]
        },
        options: {
          plugins: {
            legend: { position: 'bottom' }
          },
          scales: {
            x: { stacked: true },
            y: {
              stacked: true,
              beginAtZero: true,
              title: { display: true, text: 'Spend (PKR)' }
            }
          }
        }
      });

      renderAccessibleChartTable(
        'ai-trend-table',
        ['Month', 'Gemini Spend (PKR)', 'Groq Spend (PKR)', 'Total Spend (PKR)'],
        MONTHLY_TREND.map((m, idx) => [
          m.label,
          formatPkr(geminiSeries[idx]),
          formatPkr(groqSeries[idx]),
          formatPkr(geminiSeries[idx] + groqSeries[idx])
        ])
      );
    }
  }

  monthSelect?.addEventListener('change', () => {
    selectedMonth = monthSelect.value;
    renderView();
  });

  providerSelect?.addEventListener('change', () => {
    selectedProvider = providerSelect.value;
    renderView();
  });

  exportBtn?.addEventListener('click', () => {
    const rows = getFilteredRows();
    const header = ['Month', 'Organisation', 'Plan', 'Calls', 'InputTokensK', 'OutputTokensK', 'GeminiCalls', 'GroqCalls', 'CostUSD', 'CostPKR'];
    const csvLines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.month,
          `"${r.orgName.replace(/"/g, '""')}"`,
          r.plan,
          r.calls,
          r.inputTokensK,
          r.outputTokensK,
          r.geminiCalls,
          r.groqCalls,
          r.usdCost.toFixed(2),
          r.pkrCost
        ].join(',')
      )
    ];
    downloadTextFile(`perceptra-ai-usage-${selectedMonth}.csv`, `${csvLines.join('\n')}\n`, 'text/csv;charset=utf-8');
    toast.showToast({ level: 'success', title: `Exported AI usage CSV for ${selectedMonth}.` });
  });

  bindChartTableToggle(
    document.getElementById('ai-split-table-toggle'),
    document.getElementById('ai-split-table-wrap')
  );
  bindChartTableToggle(
    document.getElementById('ai-trend-table-toggle'),
    document.getElementById('ai-trend-table-wrap')
  );

  renderView();
});
