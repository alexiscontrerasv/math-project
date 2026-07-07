// ══════════════════════════════════════════════════════════════
// validation.js — Validación de inputs y casos borde matemáticos
// ══════════════════════════════════════════════════════════════

/**
 * specs: [{ id, nombre, min, max }]
 * Devuelve un arreglo de errores [{id, msg}] (vacío si todo está OK).
 */
export function validarInputs(specs) {
  const errores = [];
  specs.forEach(s => {
    const el = document.getElementById(s.id);
    const val = +el.value;
    if (el.value.trim() === '' || Number.isNaN(val)) {
      errores.push({ id: s.id, msg: `${s.nombre} es obligatorio.` });
      return;
    }
    if (s.min !== undefined && val < s.min) {
      errores.push({ id: s.id, msg: `${s.nombre} debe ser mayor o igual a ${s.min.toLocaleString('es-CL')}.` });
      return;
    }
    if (s.max !== undefined && val > s.max) {
      errores.push({ id: s.id, msg: `${s.nombre} debe ser menor o igual a ${s.max.toLocaleString('es-CL')}.` });
    }
  });
  return errores;
}

export function limpiarErrores(specs) {
  specs.forEach(s => {
    const el = document.getElementById(s.id);
    if (!el) return;
    el.classList.remove('input-error');
    const hint = el.parentElement.querySelector('.field-error');
    if (hint) hint.remove();
  });
}

export function pintarErrores(errores) {
  errores.forEach(e => {
    const el = document.getElementById(e.id);
    if (!el) return;
    el.classList.add('input-error');
    let hint = el.parentElement.querySelector('.field-error');
    if (!hint) {
      hint = document.createElement('div');
      hint.className = 'field-error';
      el.parentElement.appendChild(hint);
    }
    hint.textContent = e.msg;
  });
}

/**
 * Muestra u oculta el banner de advertencia cuando α ≤ 1: ni siquiera
 * la primera unidad de inversión es rentable con esos parámetros.
 * Conecta directamente con el límite lim(x→0⁺) B'(x) = α − 1 de la teoría.
 */
export function actualizarBannerAlpha(container, alpha) {
  if (alpha <= 1) {
    container.innerHTML = `⚠️ <strong>Con estos parámetros no conviene invertir en IA.</strong>
      lim(x→0⁺) B'(x) = α − 1 = ${(alpha - 1).toFixed(2)} ≤ 0: incluso el primer peso invertido
      cuesta más de lo que aporta en productividad recuperada. El modelo entrega x* = 0.`;
    container.style.display = 'block';
  } else {
    container.innerHTML = '';
    container.style.display = 'none';
  }
}
