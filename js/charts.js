// ══════════════════════════════════════════════════════════════
// charts.js — Helpers de Chart.js para OptimIA
//
// Mantiene un registro de las instancias activas para poder
// recolorear ejes/leyendas cuando cambia el tema (Chart.js no lee
// variables CSS automáticamente).
// ══════════════════════════════════════════════════════════════

import { fmt } from './calc.js';

const registry = new Map(); // canvasId -> { chart, rebuild(colors) }

function themeColors() {
  const cs = getComputedStyle(document.documentElement);
  return {
    text: cs.getPropertyValue('--text').trim() || '#1a1a1a',
    muted: cs.getPropertyValue('--muted').trim() || '#666',
    border: cs.getPropertyValue('--border').trim() || '#e0e0e0',
    surface: cs.getPropertyValue('--surface').trim() || '#fff',
    accent: cs.getPropertyValue('--accent').trim() || '#C8102E',
  };
}

function destroy(canvasId) {
  const entry = registry.get(canvasId);
  if (entry) {
    entry.chart.destroy();
    registry.delete(canvasId);
  }
}

/**
 * Gráfico B(x) / B'(x) + marcador del punto óptimo (individual y empresa).
 *
 * Usa un eje x LINEAL (no de categorías) y todos los datasets en formato
 * {x,y}, para que el marcador del explorador (que se mueve con datos
 * numéricos reales) quede siempre en la posición correcta de la curva.
 */
export function renderCurveChart(canvasId, { xs, bVals, bpVals, xFinal, benefFinal, labelB, labelBp }) {
  destroy(canvasId);
  const c = themeColors();

  const bPoints = xs.map((x, i) => ({ x, y: bVals[i] }));
  const bpPoints = xs.map((x, i) => ({ x, y: bpVals[i] }));

  const chart = new Chart(document.getElementById(canvasId), {
    data: {
      datasets: [
        {
          type: 'line', label: labelB,
          data: bPoints, borderColor: '#0a7c9e', backgroundColor: 'rgba(10,124,158,.08)',
          borderWidth: 2.5, pointRadius: 0, fill: true, yAxisID: 'y',
        },
        {
          type: 'line', label: labelBp,
          data: bpPoints, borderColor: '#7c3aed', borderDash: [5, 3],
          borderWidth: 2, pointRadius: 0, fill: false, yAxisID: 'y',
        },
        {
          type: 'scatter', label: 'Punto óptimo x*',
          data: [{ x: xFinal, y: benefFinal }],
          borderColor: '#f59e0b', backgroundColor: '#f59e0b',
          pointRadius: 8, pointHoverRadius: 10, yAxisID: 'y',
        },
        {
          type: 'scatter', label: 'Explorador',
          data: [],
          borderColor: c.accent, backgroundColor: c.accent,
          pointRadius: 7, pointHoverRadius: 9, pointStyle: 'triangle', yAxisID: 'y',
        },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      plugins: {
        legend: { labels: { color: c.muted, font: { family: 'JetBrains Mono', size: 11 } } },
        tooltip: {
          backgroundColor: c.surface, titleColor: c.accent, bodyColor: c.text,
          borderColor: c.border, borderWidth: 1,
          callbacks: {
            title: items => `Inversión: ${parseInt(items[0].parsed.x).toLocaleString('es-CL')} CLP`,
            label: item => ` ${item.dataset.label}: ${fmt(item.parsed.y)}`,
          },
        },
      },
      scales: {
        x: {
          type: 'linear',
          ticks: { color: c.muted, font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 8, callback: v => '$' + parseInt(v).toLocaleString('es-CL') },
          grid: { color: c.border },
          title: { display: true, text: 'Inversión mensual en IA (CLP)', color: c.muted },
        },
        y: {
          ticks: { color: c.muted, font: { family: 'JetBrains Mono', size: 10 }, callback: v => '$' + parseInt(v).toLocaleString('es-CL') },
          grid: { color: c.border },
          title: { display: true, text: 'CLP', color: c.muted },
        },
      },
    },
  });

  registry.set(canvasId, { chart });
  return chart;
}

/** Mueve el punto "Explorador" (dataset índice 3) sin recalcular el resto del gráfico. */
export function moveExplorador(canvasId, x, y) {
  const entry = registry.get(canvasId);
  if (!entry) return;
  entry.chart.data.datasets[3].data = [{ x, y }];
  entry.chart.update('none');
}

/** Gráfico de rendimiento marginal por ingeniero (solo empresa). */
export function renderMarginalChart(canvasId, { xs2, ppVals }) {
  destroy(canvasId);
  const c = themeColors();

  const chart = new Chart(document.getElementById(canvasId), {
    data: {
      labels: xs2.map(x => x.toFixed(0)),
      datasets: [{
        type: 'line', label: "P'(x/N) — Productividad marginal por ingeniero",
        data: ppVals, borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,.08)',
        borderWidth: 2.5, pointRadius: 0, fill: true,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: c.muted, font: { family: 'JetBrains Mono', size: 11 } } },
        tooltip: {
          backgroundColor: c.surface, titleColor: '#10b981', bodyColor: c.text, borderColor: c.border, borderWidth: 1,
          callbacks: {
            title: i => `$${parseFloat(i[0].label).toLocaleString('es-CL')}/ing`,
            label: i => ` Productividad marginal: $${parseFloat(i.raw).toFixed(0)}`,
          },
        },
      },
      scales: {
        x: { ticks: { color: c.muted, font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 8, callback: v => '$' + parseInt(v).toLocaleString('es-CL') }, grid: { color: c.border }, title: { display: true, text: 'Inversión por ingeniero (CLP/mes)', color: c.muted } },
        y: { ticks: { color: c.muted, font: { family: 'JetBrains Mono', size: 10 }, callback: v => '$' + v.toFixed(0) }, grid: { color: c.border }, title: { display: true, text: 'CLP adicional por cada peso invertido', color: c.muted } },
      },
    },
  });
  registry.set(canvasId, { chart });
  return chart;
}

const PALETA_COMPARAR = ['#C8102E', '#0a7c9e', '#10b981', '#f59e0b', '#7c3aed', '#0a7c4e'];

/** Superpone las curvas B(x) de varios escenarios guardados. */
export function renderComparisonChart(canvasId, escenarios) {
  destroy(canvasId);
  const c = themeColors();
  const xMax = Math.max(...escenarios.map(e => e.xOpt * 1.4 || 0), 100);
  const xs = [];
  const steps = 150;
  for (let i = 0; i <= steps; i++) xs.push((i / steps) * xMax);

  const datasets = escenarios.map((e, i) => ({
    type: 'line',
    label: `${e.nombre} (${e.tipo})`,
    data: xs.map(x => e.alpha * Math.log(x + 1) - x),
    borderColor: PALETA_COMPARAR[i % PALETA_COMPARAR.length],
    borderWidth: 2.2, pointRadius: 0, fill: false,
  }));

  const chart = new Chart(document.getElementById(canvasId), {
    data: { labels: xs.map(x => x.toFixed(0)), datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { color: c.muted, font: { family: 'JetBrains Mono', size: 11 } } },
        tooltip: {
          backgroundColor: c.surface, titleColor: c.accent, bodyColor: c.text, borderColor: c.border, borderWidth: 1,
          callbacks: {
            title: items => `Inversión: ${parseInt(items[0].label).toLocaleString('es-CL')} CLP`,
            label: item => ` ${item.dataset.label}: ${fmt(item.parsed.y)}`,
          },
        },
      },
      scales: {
        x: { ticks: { color: c.muted, font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 8, callback: v => '$' + parseInt(v).toLocaleString('es-CL') }, grid: { color: c.border }, title: { display: true, text: 'Inversión (CLP)', color: c.muted } },
        y: { ticks: { color: c.muted, font: { family: 'JetBrains Mono', size: 10 }, callback: v => '$' + parseInt(v).toLocaleString('es-CL') }, grid: { color: c.border }, title: { display: true, text: 'Beneficio neto B(x)', color: c.muted } },
      },
    },
  });
  registry.set(canvasId, { chart });
  return chart;
}

/** Se llama al cambiar de tema: recolorea ejes/leyendas de todos los gráficos activos. */
export function repaintCharts() {
  const c = themeColors();
  registry.forEach(({ chart }) => {
    if (chart.options.plugins?.legend?.labels) chart.options.plugins.legend.labels.color = c.muted;
    if (chart.options.plugins?.tooltip) {
      chart.options.plugins.tooltip.backgroundColor = c.surface;
      chart.options.plugins.tooltip.bodyColor = c.text;
      chart.options.plugins.tooltip.borderColor = c.border;
    }
    ['x', 'y'].forEach(axis => {
      const scale = chart.options.scales?.[axis];
      if (!scale) return;
      if (scale.ticks) scale.ticks.color = c.muted;
      if (scale.grid) scale.grid.color = c.border;
      if (scale.title) scale.title.color = c.muted;
    });
    chart.update('none');
  });
}
