// ══════════════════════════════════════════════════════════════
// calc.js — Modelo matemático puro de OptimIA
//
// B(x)  = α·ln(x+1) − x     beneficio neto
// B'(x) = α/(x+1) − 1       tasa marginal (derivada)
// B''(x)= −α/(x+1)²         concavidad (segunda derivada)
//
// Todo lo de este archivo es determinístico y sin efectos de lado,
// para poder reusarlo desde la UI, el PDF, el export y los escenarios
// guardados sin duplicar fórmulas.
// ══════════════════════════════════════════════════════════════

export const FRACCION_HORAS_RECUPERABLES = 0.30;

export function B(x, alpha) {
  return alpha * Math.log(x + 1) - x;
}

export function Bp(x, alpha) {
  return alpha / (x + 1) - 1;
}

export function Bpp(x, alpha) {
  return -alpha / Math.pow(x + 1, 2);
}

/** Punto crítico teórico x* = α − 1, nunca negativo. */
export function puntoOptimo(alpha) {
  return Math.max(0, alpha - 1);
}

/** Genera `steps+1` puntos equiespaciados en [0, max]. */
export function buildRange(max, steps = 200) {
  const arr = [];
  for (let i = 0; i <= steps; i++) arr.push((i / steps) * max);
  return arr;
}

/**
 * Calcula alpha (productividad económica máxima recuperable) para un
 * ingeniero individual.
 */
export function alphaIndividual({ ganHora, horas }) {
  return ganHora * horas * FRACCION_HORAS_RECUPERABLES;
}

/**
 * Calcula alpha para una empresa: alpha por ingeniero (ajustado por
 * adopción) multiplicado por la cantidad de ingenieros.
 */
export function alphaEmpresa({ ganHora, horas, adopcion, N }) {
  const alphaInd = ganHora * horas * FRACCION_HORAS_RECUPERABLES * adopcion;
  return { alphaInd, alpha: alphaInd * N };
}

/**
 * Arma el resultado completo (punto óptimo, ajuste a presupuesto,
 * beneficio, ROI) a partir de alpha y las restricciones reales.
 * Es el núcleo compartido entre el panel individual y el de empresa.
 */
export function resolverOptimo({ alpha, presupuesto }) {
  const xOpt = puntoOptimo(alpha);
  const xFinal = Math.min(xOpt, presupuesto);
  const benef = B(xFinal, alpha);
  const limitadoPorPresupuesto = xFinal < xOpt;
  return { alpha, xOpt, xFinal, benef, limitadoPorPresupuesto };
}

// ── Formateo compartido (UI, PDF, export, escenarios) ──────────
export function fmt(n) {
  return '$' + Math.round(n).toLocaleString('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

export function fmtP(n) {
  return (n >= 0 ? '+' : '') + n.toFixed(1) + '%';
}
