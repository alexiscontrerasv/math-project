# OptimIA

Proyecto aplicado de **Cálculo Diferencial** — calcula el punto óptimo de inversión mensual en
herramientas de IA (para un ingeniero individual o para una empresa completa) maximizando el
beneficio neto, usando el modelo:

```
B(x)  = α·ln(x+1) − x      (beneficio neto)
B'(x) = α/(x+1) − 1         (tasa marginal)
B''(x)= −α/(x+1)²           (concavidad)
```

x\* = α − 1 es el punto crítico donde B'(x) = 0, confirmado como máximo global por B''(x) < 0.

## Funcionalidades

- Calculadora para **ingeniero individual** y para **empresa** (con factor de adopción del equipo).
- **Resolución matemática paso a paso** con notación real (KaTeX), no solo texto plano.
- **Explorador interactivo**: un slider sobre x que muestra en vivo B(x) y B'(x) y su interpretación.
- **Validación de datos** con casos borde explicados (por ejemplo, cuándo α ≤ 1 y no conviene invertir).
- **Guardar y comparar escenarios** (localStorage, sin backend) con tabla y gráfico superpuesto.
- **Exportar** a PDF (informe con portada, desarrollo matemático y gráfico), CSV y JSON.
- Modo claro/oscuro, diseño responsive e impresión optimizada (`Ctrl+P`).

## Stack

HTML/CSS/JS modular (ES modules), sin build step. Librerías vía CDN:

- [Chart.js](https://www.chartjs.org/) — gráficos
- [KaTeX](https://katex.org/) — renderizado matemático
- [jsPDF](https://github.com/parallax/jsPDF) — generación de PDF

## Cómo previsualizar en local

Los módulos ES requieren servirse por HTTP (no `file://`). Cualquier servidor estático funciona:

```bash
# Python
python -m http.server 8000

# Node (npx)
npx serve .
```

Y abrir `http://localhost:8000`.

## Publicar en GitHub Pages

1. Hacer push de este repo a `main`.
2. En GitHub: **Settings → Pages → Build and deployment → Source: "Deploy from a branch"**,
   rama `main`, carpeta `/ (root)`.
3. GitHub publica `index.html` directamente — no hace falta build ni GitHub Actions.

## Estructura

```
index.html
css/styles.css        estilos, tema claro/oscuro, impresión
js/calc.js             modelo matemático puro (B, B', B'', α)
js/steps.js             resolución paso a paso (KaTeX + texto plano)
js/charts.js             gráficos Chart.js
js/validation.js          validación de inputs y casos borde
js/scenarios.js            guardar/comparar escenarios (localStorage)
js/pdfReport.js             informe PDF (jsPDF)
js/exportData.js             export CSV/JSON
js/ui.js                      orquestador: tabs, tema, formularios, slider
```
