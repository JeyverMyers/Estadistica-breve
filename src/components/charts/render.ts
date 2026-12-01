/** Registro de Chart.js con los plugins propios, render fuera de pantalla y descarga de imágenes. */
import { Chart, registerables, type Plugin } from 'chart.js'
import { BoxAndWiskers, BoxPlotController } from '@sgratzl/chartjs-chart-boxplot'
import { chartTheme } from '../../lib/charts/palette'
import type { Build, Texts, ValueLabelOptions } from './builders'

/** Pinta el fondo para que el PNG descargado no quede transparente. */
const background: Plugin = {
  id: 'background',
  beforeDraw(chart, _args, opts: { color?: string }) {
    if (!opts?.color) return
    const { ctx, width, height } = chart
    ctx.save()
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = opts.color
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
  },
}

/** Porciones de torta más pequeñas que esto no llevan etiqueta (no caben). */
const MIN_SLICE_FOR_LABEL = 0.04
/** Altura mínima (px) de una barra para escribir el número adentro. */
const MIN_BAR_FOR_INSIDE_LABEL = 24

/** Números sobre las barras y porcentajes dentro de la torta. */
const valueLabels: Plugin = {
  id: 'valueLabels',
  afterDatasetsDraw(chart, _args, opts: ValueLabelOptions) {
    if (!opts?.enabled) return
    const { ctx } = chart
    ctx.save()
    ctx.font = '600 12px system-ui, sans-serif'
    ctx.textAlign = 'center'
    for (const i of opts.datasets) {
      const meta = chart.getDatasetMeta(i)
      if (meta.hidden) continue
      const data = chart.data.datasets[i].data as number[]
      const total = data.reduce((s, v) => s + v, 0)
      meta.data.forEach((el, j) => {
        const v = data[j]
        if (meta.type === 'pie') {
          if (v / total < MIN_SLICE_FOR_LABEL) return
          const { x, y } = el.tooltipPosition(true)
          ctx.fillStyle = opts.colorFor?.(j) ?? opts.color
          ctx.textBaseline = 'middle'
          ctx.fillText(opts.format(v, j), x ?? 0, y ?? 0)
        } else {
          const base = (el as unknown as { base: number }).base
          const fitsInside = opts.inside && base - el.y >= MIN_BAR_FOR_INSIDE_LABEL
          ctx.fillStyle = fitsInside ? opts.inside!.color : opts.color
          ctx.textBaseline = fitsInside ? 'top' : 'bottom'
          ctx.fillText(opts.format(v, j), el.x, fitsInside ? el.y + 6 : el.y - 4)
        }
      })
    }
    ctx.restore()
  },
}

Chart.register(...registerables, BoxPlotController, BoxAndWiskers, background, valueLabels)

export { Chart }

export const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'grafico'

/** JPEG para el PDF: el PNG sin comprimir dentro de jsPDF pesa ~1,5 MB por gráfico. */
const JPEG_QUALITY = 0.9

/** Dibuja un gráfico en un canvas fuera de pantalla (siempre en tema claro, para imprimir) y devuelve la imagen. */
export function renderChartImage(build: Build, texts: Texts, locale: string, type: 'image/png' | 'image/jpeg' = 'image/png', width = 1000, height = 500): string {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const cfg = build(chartTheme(false, locale), texts)
  const chart = new Chart(canvas, { ...cfg, options: { ...cfg.options, responsive: false, animation: false, devicePixelRatio: 1 } })
  try {
    return chart.toBase64Image(type, type === 'image/jpeg' ? JPEG_QUALITY : 1)
  } finally {
    chart.destroy()
  }
}

export function downloadDataUrl(url: string, filename: string): void {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
}
