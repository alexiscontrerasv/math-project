// ══════════════════════════════════════════════════════════════
// pdfReport.js — Informe PDF con jsPDF (sin html2canvas)
//
// Arma el PDF con las primitivas de texto de jsPDF y usa
// chart.toBase64Image() (nativo de Chart.js) para incrustar el
// gráfico como imagen, evitando dependencias extra.
// ══════════════════════════════════════════════════════════════

const ACCENT = [200, 16, 46];
const MUTED = [102, 102, 102];
const TEXT = [26, 26, 26];

/**
 * data: {
 *   tipo, nombreEscenario,
 *   parametros: [[label, valor], ...],
 *   pasos: [{titulo, plano, nota}, ...],
 *   resultados: [[label, valor], ...],
 *   chartDataUrl: string|null,
 * }
 */
export function generarPDF(data) {
  const { tipo, nombreEscenario, parametros, pasos, resultados, chartDataUrl } = data;
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 48;
  let y = 56;

  function ensure(space) {
    if (y + space > pageH - 50) {
      doc.addPage();
      y = 56;
    }
  }

  function seccionTitulo(texto) {
    ensure(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...ACCENT);
    doc.text(texto, marginX, y);
    y += 16;
  }

  function parClaveValor(pares) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...TEXT);
    pares.forEach(([label, valor]) => {
      ensure(14);
      doc.text(`${label}:`, marginX, y);
      doc.text(String(valor), marginX + 230, y);
      y += 14;
    });
    y += 8;
  }

  // ── Encabezado ──
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...ACCENT);
  doc.text('OptimIA — Informe de inversión óptima en IA', marginX, y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);
  doc.text(`Escenario: ${nombreEscenario}  ·  Tipo: ${tipo}  ·  Generado el ${new Date().toLocaleString('es-CL')}`, marginX, y);
  y += 20;

  doc.setDrawColor(...MUTED);
  doc.line(marginX, y, pageW - marginX, y);
  y += 20;

  // ── Parámetros ──
  seccionTitulo('Parámetros ingresados');
  parClaveValor(parametros);

  // ── Desarrollo matemático paso a paso ──
  seccionTitulo('Desarrollo matemático paso a paso');
  pasos.forEach((paso, i) => {
    ensure(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...TEXT);
    doc.text(`${i + 1}. ${paso.titulo}`, marginX, y);
    y += 13;

    doc.setFont('courier', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...TEXT);
    doc.splitTextToSize(paso.plano, pageW - marginX * 2 - 10).forEach(linea => {
      ensure(12);
      doc.text(linea, marginX + 10, y);
      y += 12;
    });

    if (paso.nota) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(...MUTED);
      doc.splitTextToSize(paso.nota, pageW - marginX * 2 - 10).forEach(linea => {
        ensure(12);
        doc.text(linea, marginX + 10, y);
        y += 12;
      });
    }
    y += 8;
  });

  // ── Resultados clave ──
  seccionTitulo('Resultados clave');
  parClaveValor(resultados);

  // ── Gráfico ──
  if (chartDataUrl) {
    const imgW = pageW - marginX * 2;
    const imgH = imgW * 0.42;
    ensure(imgH + 24);
    seccionTitulo('Beneficio neto B(x) vs inversión x');
    doc.addImage(chartDataUrl, 'PNG', marginX, y, imgW, imgH);
    y += imgH + 10;
  }

  // ── Pie de página ──
  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(`OptimIA · Proyecto de Cálculo Diferencial · página ${p} de ${totalPages}`, marginX, pageH - 24);
  }

  doc.save(`optimia-${tipo}-${Date.now()}.pdf`);
}
