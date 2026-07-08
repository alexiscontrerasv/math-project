// ══════════════════════════════════════════════════════════════
// ui.js — Orquestador: tabs, tema, formularios, explorador
// interactivo y wiring de PDF / CSV / JSON / escenarios.
// ══════════════════════════════════════════════════════════════

import { alphaIndividual, alphaEmpresa, resolverOptimo, B, Bp, buildRange, fmt, fmtP } from './calc.js';
import { buildSteps, buildStepsSimbolicos, renderSteps } from './steps.js';
import { renderCurveChart, renderMarginalChart, renderComparisonChart, moveExplorador, repaintCharts } from './charts.js';
import { validarInputs, limpiarErrores, pintarErrores, actualizarBannerAlpha } from './validation.js';
import { listarEscenarios, guardarEscenario, eliminarEscenario, renderTablaEscenarios } from './scenarios.js';
import { generarPDF } from './pdfReport.js';
import { exportarCSV, exportarJSON } from './exportData.js';

let ultimoInd = null;
let ultimoEmp = null;
const seleccionComparar = new Set();

// ── Tabs ─────────────────────────────────────────────────────
function switchTab(id, el) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById('panel-' + id).classList.add('active');
  el.classList.add('active');
  if (id === 'comparar') renderComparar();
}

// ── Tema claro/oscuro ────────────────────────────────────────
// El tema por defecto es siempre claro; el oscuro solo se activa si
// el usuario lo elige explícitamente (no seguimos la preferencia del
// sistema operativo, para evitar sorpresas).
function temaActual() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function actualizarIconoTema() {
  const btn = document.getElementById('theme-toggle');
  btn.textContent = temaActual() === 'dark' ? '☀️' : '🌙';
}

function initTheme() {
  const guardado = localStorage.getItem('optimia_theme');
  document.documentElement.setAttribute('data-theme', guardado === 'dark' ? 'dark' : 'light');
  actualizarIconoTema();
}

function toggleTheme() {
  const siguiente = temaActual() === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', siguiente);
  localStorage.setItem('optimia_theme', siguiente);
  actualizarIconoTema();
  repaintCharts();
}

// ── Explorador interactivo (slider sobre x) ─────────────────
function initExplorador(prefix, data) {
  const wrap = document.getElementById(`${prefix}-explorador`);
  wrap.style.display = 'block';
  const slider = document.getElementById(`${prefix}-slider`);
  const xMax = data.xs[data.xs.length - 1];
  slider.min = 0;
  slider.max = Math.round(xMax);
  slider.step = Math.max(1, Math.round(xMax / 500));
  slider.value = Math.round(data.xFinal);
  slider.oninput = () => actualizarExplorador(prefix, data, +slider.value);
  actualizarExplorador(prefix, data, +slider.value);
}

function actualizarExplorador(prefix, data, x) {
  const bx = B(x, data.alpha);
  const bpx = Bp(x, data.alpha);
  document.getElementById(`${prefix}-exp-x`).textContent = fmt(x);
  document.getElementById(`${prefix}-exp-bx`).textContent = fmt(bx);
  document.getElementById(`${prefix}-exp-bpx`).textContent = bpx.toFixed(3);

  const interpEl = document.getElementById(`${prefix}-exp-interp`);
  if (Math.abs(bpx) < 0.01) {
    interpEl.textContent = `Estás prácticamente en el punto óptimo: B'(x) ≈ 0.`;
  } else if (bpx > 0) {
    interpEl.textContent = `B'(x) = ${bpx.toFixed(3)} > 0 → todavía conviene invertir más: cada peso extra suma ${bpx.toFixed(2)} de beneficio marginal.`;
  } else {
    interpEl.textContent = `B'(x) = ${bpx.toFixed(3)} < 0 → ya pasaste el punto óptimo: cada peso extra resta ${Math.abs(bpx).toFixed(2)} de beneficio neto.`;
  }
  moveExplorador(`chart-${prefix}`, x, bx);
}

// ── Cálculo: Ingeniero individual ───────────────────────────
function calcularIndividual() {
  const specs = [
    { id: 'ind-sueldo', nombre: 'Sueldo mensual', min: 1 },
    { id: 'ind-horas', nombre: 'Horas trabajadas', min: 1, max: 744 },
    { id: 'ind-presupuesto', nombre: 'Presupuesto máximo', min: 0 },
    { id: 'ind-ganancia', nombre: 'Ganancia por hora', min: 1 },
  ];
  limpiarErrores(specs);
  const errores = validarInputs(specs);
  if (errores.length) {
    pintarErrores(errores);
    document.getElementById('resultado-ind').style.display = 'none';
    return;
  }

  const sueldo = +document.getElementById('ind-sueldo').value;
  const horas = +document.getElementById('ind-horas').value;
  const presup = +document.getElementById('ind-presupuesto').value;
  const ganHora = +document.getElementById('ind-ganancia').value;

  const alpha = alphaIndividual({ ganHora, horas });
  const { xOpt, xFinal, benef, limitadoPorPresupuesto } = resolverOptimo({ alpha, presupuesto: presup });
  const prodGanada = alpha * Math.log(xFinal + 1);
  const roi = xFinal > 0 ? (benef / xFinal * 100) : 0;

  actualizarBannerAlpha(document.getElementById('ind-alerta-alpha'), alpha);

  document.getElementById('resultado-ind').style.display = 'block';
  document.getElementById('ind-optimo-val').textContent = fmt(xFinal);
  document.getElementById('ind-optimo-sub').textContent = limitadoPorPresupuesto
    ? `Limitado por tu presupuesto (óptimo teórico: ${fmt(xOpt)})`
    : 'Este es el máximo beneficio neto posible';

  document.getElementById('ind-beneficio').textContent = fmt(benef);
  document.getElementById('ind-productividad').textContent = fmt(prodGanada);
  const roiEl = document.getElementById('ind-roi');
  roiEl.textContent = fmtP(roi);
  roiEl.className = 's-val ' + (roi > 100 ? 'green' : roi > 0 ? 'yellow' : 'red');

  const paso1 = {
    titulo: 'Parámetros y α (productividad máxima recuperable)',
    tex: [`\\alpha = ${ganHora} \\times ${horas} \\times 0.30 = ${Math.round(alpha)}`],
    plano: `α = ${ganHora} × ${horas} × 0.30 = ${Math.round(alpha)} CLP`,
    nota: 'α representa el valor económico máximo que la IA podría recuperar en un mes, antes de restar el costo de la herramienta.',
  };
  const pasos = buildSteps({ paso1, alpha, xOpt, xFinal, presupuesto: presup, benef });
  renderSteps(document.getElementById('ind-steps'), pasos);

  const xMax = Math.max(presup * 1.3, xOpt * 1.4, 100);
  const xs = buildRange(xMax);
  const bVals = xs.map(x => B(x, alpha));
  const bpVals = xs.map(x => Bp(x, alpha));
  renderCurveChart('chart-ind', { xs, bVals, bpVals, xFinal, benefFinal: benef, labelB: 'B(x) — Beneficio neto', labelBp: "B'(x) — Tasa marginal" });

  document.getElementById('ind-interp').innerHTML =
    `Con un α de <strong>${fmt(alpha)}</strong>, la IA puede recuperar hasta el 30% de tu tiempo mensual en valor económico.
    El punto donde B'(x) = 0 ocurre en <strong>x* = ${fmt(xOpt)}</strong>.
    Invertir más allá de ese punto hace que el costo supere el beneficio: la curva B(x) empieza a caer.
    La segunda derivada B''(x) &lt; 0 en todo el dominio confirma que este punto es un <strong>máximo global</strong>, no un mínimo ni un punto de inflexión.`;

  ultimoInd = {
    tipo: 'individual', alpha, xOpt, xFinal, benef, roi, xs, bVals, bpVals, pasos,
    inputs: { sueldo, horas, presupuesto: presup, gananciaHora: ganHora },
    parametros: [
      ['Sueldo mensual', fmt(sueldo)],
      ['Horas mensuales', `${horas} hrs`],
      ['Presupuesto máximo', fmt(presup)],
      ['Ganancia por hora recuperada', fmt(ganHora)],
    ],
    resultados: [
      ['Inversión óptima mensual', fmt(xFinal)],
      ['Beneficio neto', fmt(benef)],
      ['Productividad ganada', fmt(prodGanada)],
      ['ROI mensual', fmtP(roi)],
    ],
  };

  initExplorador('ind', ultimoInd);
}

// ── Cálculo: Empresa ─────────────────────────────────────────
function calcularEmpresa() {
  const specs = [
    { id: 'emp-ingenieros', nombre: 'Número de ingenieros', min: 1, max: 500 },
    { id: 'emp-sueldo', nombre: 'Sueldo promedio', min: 1 },
    { id: 'emp-presupuesto', nombre: 'Presupuesto total', min: 0 },
    { id: 'emp-ganancia', nombre: 'Valor por hora', min: 1 },
    { id: 'emp-horas', nombre: 'Horas mensuales', min: 1, max: 744 },
    { id: 'emp-adopcion', nombre: 'Factor de adopción', min: 0.1, max: 1.0 },
  ];
  limpiarErrores(specs);
  const errores = validarInputs(specs);
  if (errores.length) {
    pintarErrores(errores);
    document.getElementById('resultado-emp').style.display = 'none';
    return;
  }

  const N = +document.getElementById('emp-ingenieros').value;
  const sueldo = +document.getElementById('emp-sueldo').value;
  const presup = +document.getElementById('emp-presupuesto').value;
  const ganHora = +document.getElementById('emp-ganancia').value;
  const horas = +document.getElementById('emp-horas').value;
  const adopcion = +document.getElementById('emp-adopcion').value;

  const { alphaInd, alpha } = alphaEmpresa({ ganHora, horas, adopcion, N });
  const { xOpt, xFinal, benef, limitadoPorPresupuesto } = resolverOptimo({ alpha, presupuesto: presup });
  const porIng = benef / N;
  const planilla = sueldo * N;
  const roi = (benef / planilla) * 100;

  actualizarBannerAlpha(document.getElementById('emp-alerta-alpha'), alpha);

  document.getElementById('resultado-emp').style.display = 'block';
  document.getElementById('emp-optimo-val').textContent = fmt(xFinal);
  document.getElementById('emp-optimo-sub').textContent = limitadoPorPresupuesto
    ? `Limitado por presupuesto (óptimo teórico: ${fmt(xOpt)})`
    : 'Inversión que maximiza el beneficio neto total';

  document.getElementById('emp-beneficio').textContent = fmt(benef);
  document.getElementById('emp-por-ing').textContent = fmt(porIng);
  const roiEl = document.getElementById('emp-roi');
  roiEl.textContent = fmtP(roi);
  roiEl.className = 's-val ' + (roi > 15 ? 'green' : roi > 5 ? 'yellow' : 'red');

  const paso1 = {
    titulo: 'Parámetros y α (productividad máxima recuperable)',
    tex: [
      `\\alpha_{ing} = ${ganHora} \\times ${horas} \\times 0.30 \\times ${adopcion} = ${Math.round(alphaInd)}`,
      `\\alpha = \\alpha_{ing} \\times N = ${Math.round(alphaInd)} \\times ${N} = ${Math.round(alpha)}`,
    ],
    plano: `α_ing = ${ganHora} × ${horas} × 0.30 × ${adopcion} = ${Math.round(alphaInd)} CLP/ing  →  α = ${Math.round(alphaInd)} × ${N} = ${Math.round(alpha)} CLP`,
    nota: `N = ${N} ingenieros, adopción = ${(adopcion * 100).toFixed(0)}%. α es la productividad económica máxima recuperable por toda la empresa.`,
  };
  const pasos = buildSteps({ paso1, alpha, xOpt, xFinal, presupuesto: presup, benef });
  renderSteps(document.getElementById('emp-steps'), pasos);

  const xMax = Math.max(presup * 1.3, xOpt * 1.4, 200);
  const xs = buildRange(xMax);
  const bVals = xs.map(x => B(x, alpha));
  const bpVals = xs.map(x => Bp(x, alpha));
  renderCurveChart('chart-emp', { xs, bVals, bpVals, xFinal, benefFinal: benef, labelB: 'B(x) — Beneficio neto empresa', labelBp: "B'(x) — Retorno marginal" });

  const xs2 = buildRange(Math.min(xFinal * 2 + 100, xMax), 150);
  const ppVals = xs2.map(x => alphaInd / (x / N + 1));
  renderMarginalChart('chart-emp2', { xs2: xs2.map(x => x / N), ppVals });

  document.getElementById('emp-interp').innerHTML =
    `Con ${N} ingenieros y un factor de adopción del ${(adopcion * 100).toFixed(0)}%, el α total es <strong>${fmt(alpha)}</strong>.
    La inversión óptima de <strong>${fmt(xFinal)}/mes</strong> genera un beneficio neto de <strong>${fmt(benef)}</strong>,
    equivalente a <strong>${fmt(porIng)} por ingeniero</strong> y un ROI del <strong>${roi.toFixed(1)}%</strong> sobre la planilla.
    El segundo gráfico muestra cómo el rendimiento por cada peso invertido cae a medida que aumenta la inversión —
    esto es el <strong>rendimiento marginal decreciente</strong> modelado por la derivada de P(x).`;

  ultimoEmp = {
    tipo: 'empresa', alpha, xOpt, xFinal, benef, roi, xs, bVals, bpVals, pasos,
    inputs: { N, sueldo, presupuesto: presup, gananciaHora: ganHora, horas, adopcion },
    parametros: [
      ['Número de ingenieros', N],
      ['Sueldo promedio', fmt(sueldo)],
      ['Presupuesto total', fmt(presup)],
      ['Valor por hora recuperada', fmt(ganHora)],
      ['Horas mensuales por ingeniero', `${horas} hrs`],
      ['Factor de adopción', `${(adopcion * 100).toFixed(0)}%`],
    ],
    resultados: [
      ['Inversión óptima total', fmt(xFinal)],
      ['Beneficio neto total', fmt(benef)],
      ['Beneficio por ingeniero', fmt(porIng)],
      ['ROI sobre planilla', fmtP(roi)],
    ],
  };

  initExplorador('emp', ultimoEmp);
}

// ── Guardar escenario ────────────────────────────────────────
function guardarEscenarioPanel(prefix) {
  const data = prefix === 'ind' ? ultimoInd : ultimoEmp;
  if (!data) return;
  const nombreInput = document.getElementById(`${prefix}-nombre-escenario`);
  const nombre = nombreInput.value.trim() || (prefix === 'ind' ? 'Escenario individual' : 'Escenario empresa');

  guardarEscenario({
    tipo: data.tipo, nombre, inputs: data.inputs,
    alpha: data.alpha, xOpt: data.xOpt, xFinal: data.xFinal, benef: data.benef, roi: data.roi,
  });

  nombreInput.value = '';
  const msg = document.getElementById(`${prefix}-guardar-msg`);
  msg.textContent = `Escenario "${nombre}" guardado ✓`;
  msg.style.display = 'block';
  setTimeout(() => { msg.style.display = 'none'; }, 3000);
}

// ── PDF / CSV / JSON ─────────────────────────────────────────
function descargarPDFPanel(prefix) {
  const data = prefix === 'ind' ? ultimoInd : ultimoEmp;
  if (!data) return;
  const chart = window.Chart.getChart(`chart-${prefix}`);
  generarPDF({
    tipo: data.tipo,
    nombreEscenario: prefix === 'ind' ? 'Ingeniero individual' : 'Empresa',
    parametros: data.parametros,
    pasos: data.pasos,
    resultados: data.resultados,
    chartDataUrl: chart ? chart.toBase64Image() : null,
  });
}

function exportarCSVPanel(prefix) {
  const data = prefix === 'ind' ? ultimoInd : ultimoEmp;
  if (!data) return;
  exportarCSV({ tipo: data.tipo, xs: data.xs, bVals: data.bVals, bpVals: data.bpVals });
}

function exportarJSONPanel(prefix) {
  const data = prefix === 'ind' ? ultimoInd : ultimoEmp;
  if (!data) return;
  exportarJSON({
    tipo: data.tipo,
    nombreEscenario: prefix === 'ind' ? 'Ingeniero individual' : 'Empresa',
    inputs: data.inputs,
    resultados: Object.fromEntries(data.resultados),
    pasos: data.pasos,
  });
}

// ── Pestaña Comparar ─────────────────────────────────────────
function renderComparar() {
  const tbody = document.getElementById('comparar-tbody');
  let lista = listarEscenarios();

  if (seleccionComparar.size === 0 && lista.length) {
    lista.slice(0, 6).forEach(e => seleccionComparar.add(e.id));
  }
  lista = renderTablaEscenarios(tbody, seleccionComparar);
  actualizarGraficoComparar(lista);
}

function actualizarGraficoComparar(lista) {
  const elegidos = lista.filter(e => seleccionComparar.has(e.id));
  const wrap = document.getElementById('comparar-chart-wrap');
  if (elegidos.length === 0) {
    wrap.style.display = 'none';
    return;
  }
  wrap.style.display = 'block';
  renderComparisonChart('chart-comparar', elegidos);
}

function initComparar() {
  const tbody = document.getElementById('comparar-tbody');
  tbody.addEventListener('change', e => {
    if (!e.target.classList.contains('chk-escenario')) return;
    const id = e.target.dataset.id;
    if (e.target.checked) seleccionComparar.add(id); else seleccionComparar.delete(id);
    actualizarGraficoComparar(listarEscenarios());
  });
  tbody.addEventListener('click', e => {
    const btn = e.target.closest('.btn-del-escenario');
    if (!btn) return;
    eliminarEscenario(btn.dataset.id);
    seleccionComparar.delete(btn.dataset.id);
    renderComparar();
  });
}

// ── Bootstrap ────────────────────────────────────────────────
function initUI() {
  initTheme();
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab, tab));
  });

  document.getElementById('btn-calc-ind').addEventListener('click', calcularIndividual);
  document.getElementById('btn-calc-emp').addEventListener('click', calcularEmpresa);

  document.getElementById('btn-pdf-ind').addEventListener('click', () => descargarPDFPanel('ind'));
  document.getElementById('btn-pdf-emp').addEventListener('click', () => descargarPDFPanel('emp'));
  document.getElementById('btn-csv-ind').addEventListener('click', () => exportarCSVPanel('ind'));
  document.getElementById('btn-csv-emp').addEventListener('click', () => exportarCSVPanel('emp'));
  document.getElementById('btn-json-ind').addEventListener('click', () => exportarJSONPanel('ind'));
  document.getElementById('btn-json-emp').addEventListener('click', () => exportarJSONPanel('emp'));

  document.getElementById('btn-guardar-ind').addEventListener('click', () => guardarEscenarioPanel('ind'));
  document.getElementById('btn-guardar-emp').addEventListener('click', () => guardarEscenarioPanel('emp'));

  initComparar();

  renderSteps(document.getElementById('teoria-steps'), buildStepsSimbolicos());
}

document.addEventListener('DOMContentLoaded', initUI);
