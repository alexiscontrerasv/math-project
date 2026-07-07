// ══════════════════════════════════════════════════════════════
// steps.js — Resolución matemática paso a paso (estilo texto de cálculo)
//
// Cada paso tiene:
//   titulo : encabezado corto
//   tex[]  : líneas en LaTeX, renderizadas con KaTeX en pantalla
//   plano  : la misma línea sin LaTeX, para PDF / export / accesibilidad
//   nota   : una frase que explica el "por qué" del paso
//
// KaTeX se carga por CDN como script clásico, así que se usa el
// global `window.katex` (no hay import de paquete).
// ══════════════════════════════════════════════════════════════

import { Bpp } from './calc.js';

function r(n) {
  return Math.round(n);
}

/**
 * Arma los 8 pasos de la resolución para un caso numérico concreto
 * (individual o empresa). El paso 1 (parámetros → α) lo arma quien
 * llama, porque su desarrollo es distinto según el contexto.
 */
export function buildSteps({ paso1, alpha, xOpt, xFinal, presupuesto, benef }) {
  const a = r(alpha);
  const xOptR = r(xOpt);
  const xFinalR = r(xFinal);
  const presupuestoR = r(presupuesto);
  const benefR = r(benef);
  const bpp = Bpp(xOpt, alpha);
  const limiteInicial = alpha - 1;
  const limitado = xFinal < xOpt;

  return [
    paso1,
    {
      titulo: 'Función de beneficio neto B(x)',
      tex: [
        'B(x) = \\alpha \\ln(x+1) - x',
        `B(x) = ${a}\\ln(x+1) - x`,
      ],
      plano: `B(x) = α·ln(x+1) − x  →  B(x) = ${a}·ln(x+1) − x`,
      nota: 'El beneficio neto es la productividad económica ganada por usar IA, menos el costo directo de la inversión.',
    },
    {
      titulo: 'Continuidad en el dominio',
      tex: [
        '\\ln(x+1) \\text{ es continua para } x > -1',
        'x \\text{ es continua en } \\mathbb{R}',
        '\\Rightarrow\\ B(x) \\text{ es continua en } [0,+\\infty)',
      ],
      plano: 'ln(x+1) es continua para x>−1; x es continua en ℝ; la resta de funciones continuas es continua ⇒ B(x) es continua en [0,+∞).',
      nota: 'Garantiza que existe un máximo alcanzable en el dominio, sin saltos en el beneficio.',
    },
    {
      titulo: "Primera derivada — tasa marginal B'(x)",
      tex: [
        "B'(x) = \\dfrac{\\alpha}{x+1} - 1",
        `B'(x) = \\dfrac{${a}}{x+1} - 1`,
      ],
      plano: `B'(x) = α/(x+1) − 1  →  B'(x) = ${a}/(x+1) − 1`,
      nota: 'Mide cuánto cambia el beneficio neto si se invierte un peso adicional en ese punto.',
    },
    {
      titulo: "Punto crítico — despejar B'(x) = 0",
      tex: [
        `\\dfrac{${a}}{x+1} - 1 = 0`,
        `\\dfrac{${a}}{x+1} = 1`,
        `${a} = x + 1`,
        `x^{*} = ${a} - 1 = ${xOptR}`,
      ],
      plano: `${a}/(x+1) − 1 = 0  →  ${a}/(x+1) = 1  →  ${a} = x+1  →  x* = ${a} − 1 = ${xOptR}`,
      nota: 'x* es la inversión donde la tasa marginal es exactamente cero: ni un peso más ni un peso menos conviene.',
    },
    {
      titulo: 'Segunda derivada — confirmar que es un máximo',
      tex: [
        "B''(x) = -\\dfrac{\\alpha}{(x+1)^2}",
        `B''(x^{*}) = -\\dfrac{${a}}{(${xOptR}+1)^2} = ${bpp.toFixed(6)} < 0`,
      ],
      plano: `B''(x) = −α/(x+1)²  →  B''(x*) = ${bpp.toFixed(6)} < 0`,
      nota: 'La concavidad negativa en todo el dominio confirma que x* es un máximo global (no un mínimo ni un punto de inflexión).',
    },
    {
      titulo: 'Límites relevantes',
      tex: [
        `\\lim_{x \\to 0^{+}} B'(x) = ${a} - 1 = ${r(limiteInicial)}`,
        "\\lim_{x \\to +\\infty} B'(x) = -1",
        '\\lim_{x \\to +\\infty} B(x) = -\\infty',
      ],
      plano: `lim(x→0⁺) B'(x) = ${a} − 1 = ${r(limiteInicial)}  |  lim(x→∞) B'(x) = −1  |  lim(x→∞) B(x) = −∞`,
      nota: limiteInicial > 0
        ? 'Como α > 1, la primera unidad de inversión siempre es rentable. Pero para x muy grande cada peso extra pierde valor: invertir demasiado destruye beneficio.'
        : 'Como α ≤ 1, ni siquiera la primera unidad de inversión es rentable con estos parámetros: el modelo recomienda no invertir (x* = 0).',
    },
    {
      titulo: 'Ajuste a la restricción real (presupuesto) y resultado final',
      tex: [
        `x_{final} = \\min(x^{*},\\ presupuesto) = \\min(${xOptR},\\ ${presupuestoR}) = ${xFinalR}`,
        `B(x_{final}) = ${benefR}`,
      ],
      plano: `x_final = min(x*, presupuesto) = min(${xOptR}, ${presupuestoR}) = ${xFinalR}  →  B(x_final) = ${benefR}`,
      nota: limitado
        ? 'El presupuesto disponible es más restrictivo que el óptimo matemático: la inversión queda limitada por esa restricción, no por B\'(x)=0.'
        : 'El presupuesto alcanza para llegar al óptimo matemático exacto: este es el máximo beneficio neto posible.',
    },
  ];
}

/** Versión simbólica (sin números) para la pestaña Fundamentos. */
export function buildStepsSimbolicos() {
  return [
    {
      titulo: 'Función de productividad P(x)',
      tex: [
        'P(x) = \\alpha \\ln(x+1)',
      ],
      plano: 'P(x) = α·ln(x+1)',
      nota: 'α = ganancia por hora × factor de adopción. El +1 evita ln(0) y garantiza P(0)=0.',
    },
    {
      titulo: 'Función de beneficio neto B(x)',
      tex: ['B(x) = \\alpha \\ln(x+1) - x'],
      plano: 'B(x) = α·ln(x+1) − x',
      nota: 'El −x es el costo directo de la inversión.',
    },
    {
      titulo: 'Continuidad',
      tex: [
        '\\ln(x+1) \\text{ continua para } x>-1,\\quad x \\text{ continua en } \\mathbb{R}',
        '\\Rightarrow B(x) \\text{ continua en } [0,+\\infty)',
      ],
      plano: 'ln(x+1) continua para x>−1, x continua en ℝ ⇒ B(x) continua en [0,+∞).',
      nota: 'La suma/resta de funciones continuas es continua.',
    },
    {
      titulo: 'Derivada — tasa de cambio marginal',
      tex: ["B'(x) = \\dfrac{\\alpha}{x+1} - 1"],
      plano: "B'(x) = α/(x+1) − 1",
      nota: 'Cuánto cambia el beneficio si se invierte $1 más.',
    },
    {
      titulo: 'Punto óptimo — máximo de B',
      tex: [
        "B'(x^{*}) = 0",
        '\\dfrac{\\alpha}{x^{*}+1} - 1 = 0',
        'x^{*} + 1 = \\alpha',
        'x^{*} = \\alpha - 1',
      ],
      plano: "B'(x*) = 0  →  α/(x*+1) − 1 = 0  →  x*+1 = α  →  x* = α − 1",
      nota: 'x* es la inversión óptima exacta.',
    },
    {
      titulo: 'Confirmación por segunda derivada',
      tex: [
        "B''(x) = -\\dfrac{\\alpha}{(x+1)^2}",
        "B''(x^{*}) < 0 \\ \\ \\forall \\alpha>0 \\Rightarrow \\text{MÁXIMO}",
      ],
      plano: "B''(x) = −α/(x+1)²  →  B''(x*) < 0 para todo α>0 ⇒ es un MÁXIMO",
      nota: 'La concavidad negativa confirma que x* maximiza B.',
    },
    {
      titulo: 'Límites relevantes',
      tex: [
        "\\lim_{x \\to 0^{+}} B'(x) = \\alpha - 1",
        "\\lim_{x \\to +\\infty} B'(x) = -1",
        '\\lim_{x \\to +\\infty} B(x) = -\\infty',
      ],
      plano: "lim(x→0⁺) B'(x) = α−1  |  lim(x→∞) B'(x) = −1  |  lim(x→∞) B(x) = −∞",
      nota: 'Si α>1 la primera inversión siempre vale la pena; para x muy grande cada $1 extra pierde $1 en beneficio neto; invertir demasiado destruye valor.',
    },
  ];
}

/** Pinta un arreglo de pasos dentro de `container` usando KaTeX. */
export function renderSteps(container, steps) {
  container.innerHTML = '';
  steps.forEach((paso, i) => {
    const card = document.createElement('div');
    card.className = 'step-card';

    const head = document.createElement('div');
    head.className = 'step-head';
    head.innerHTML = `<span class="step-num">${i + 1}</span><span class="step-title">${paso.titulo}</span>`;
    card.appendChild(head);

    const texWrap = document.createElement('div');
    texWrap.className = 'step-tex';
    paso.tex.forEach(linea => {
      const row = document.createElement('div');
      row.className = 'step-tex-row';
      try {
        window.katex.render(linea, row, { throwOnError: false, displayMode: true });
      } catch (e) {
        row.textContent = linea;
      }
      texWrap.appendChild(row);
    });
    card.appendChild(texWrap);

    if (paso.nota) {
      const nota = document.createElement('p');
      nota.className = 'step-note';
      nota.textContent = paso.nota;
      card.appendChild(nota);
    }

    container.appendChild(card);
  });
}
