// ══════════════════════════════════════════════════════════════
// scenarios.js — Guardar y comparar escenarios (localStorage)
//
// Un escenario guarda lo mínimo necesario para poder regenerar su
// curva B(x) más tarde (alpha) además de los resultados clave, sin
// necesidad de persistir todos los puntos de la curva.
// ══════════════════════════════════════════════════════════════

import { fmt } from './calc.js';

const STORAGE_KEY = 'optimia_scenarios';

export function listarEscenarios() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persistir(lista) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
}

/** data: { tipo: 'individual'|'empresa', nombre, inputs, alpha, xOpt, xFinal, benef, roi } */
export function guardarEscenario(data) {
  const lista = listarEscenarios();
  const escenario = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fecha: new Date().toISOString(),
    ...data,
  };
  lista.push(escenario);
  persistir(lista);
  return escenario;
}

export function eliminarEscenario(id) {
  const lista = listarEscenarios().filter(e => e.id !== id);
  persistir(lista);
  return lista;
}

/** Pinta las filas de la tabla comparativa dentro de `tbody`. */
export function renderTablaEscenarios(tbody, seleccionados) {
  const lista = listarEscenarios();
  tbody.innerHTML = '';

  if (lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="tabla-vacia">Todavía no guardaste ningún escenario. Calculá en las pestañas
      "Ingeniero Individual" o "Empresa" y usá el botón "Guardar escenario".</td></tr>`;
    return lista;
  }

  lista.forEach(e => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input type="checkbox" class="chk-escenario" data-id="${e.id}" ${seleccionados.has(e.id) ? 'checked' : ''}></td>
      <td>${e.nombre}</td>
      <td>${e.tipo === 'empresa' ? '🏢 Empresa' : '👤 Individual'}</td>
      <td>${fmt(e.xFinal)}</td>
      <td>${fmt(e.benef)}</td>
      <td>${e.roi.toFixed(1)}%</td>
      <td>${new Date(e.fecha).toLocaleDateString('es-CL')}</td>
      <td><button class="btn secondary btn-sm btn-del-escenario" data-id="${e.id}" title="Eliminar">🗑</button></td>
    `;
    tbody.appendChild(tr);
  });
  return lista;
}
