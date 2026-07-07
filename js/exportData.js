// ══════════════════════════════════════════════════════════════
// exportData.js — Descargar la curva y los resultados en CSV/JSON
// ══════════════════════════════════════════════════════════════

function descargarArchivo(contenido, filename, mime) {
  const blob = new Blob([contenido], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Exporta los puntos (x, B(x), B'(x)) de la curva actual. */
export function exportarCSV({ tipo, xs, bVals, bpVals }) {
  const filas = ['x_CLP,B(x)_CLP,Bp(x)'];
  xs.forEach((x, i) => filas.push(`${x.toFixed(2)},${bVals[i].toFixed(2)},${bpVals[i].toFixed(4)}`));
  descargarArchivo(filas.join('\n'), `optimia-${tipo}-curva-${Date.now()}.csv`, 'text/csv;charset=utf-8;');
}

/** Exporta parámetros de entrada, resultados y el desarrollo paso a paso. */
export function exportarJSON({ tipo, nombreEscenario, inputs, resultados, pasos }) {
  const data = {
    proyecto: 'OptimIA',
    tipo,
    nombreEscenario,
    generado: new Date().toISOString(),
    inputs,
    resultados,
    pasos: pasos.map(p => ({ titulo: p.titulo, desarrollo: p.plano, nota: p.nota })),
  };
  descargarArchivo(JSON.stringify(data, null, 2), `optimia-${tipo}-${Date.now()}.json`, 'application/json');
}
