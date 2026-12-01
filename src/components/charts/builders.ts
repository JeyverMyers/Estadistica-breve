/** Configuraciones de Chart.js para cada gráfico. Reciben tema y textos; no tocan el DOM. */
import type { ChartConfiguration, ChartOptions } from 'chart.js'
import { dotPlotPoints, ogivePoints, polygonPoints, type Point } from '../../lib/charts/series'
import { inkOn, type ChartTheme } from '../../lib/charts/palette'
import type { ClassInterval } from '../../lib/stats/grouped'

export interface Texts { title: string; x: string; y: string }
export type Build = (t: ChartTheme, txt: Texts) => ChartConfiguration
export interface BoxStats { min: number; q1: number; median: number; q3: number; max: number; mean: number; outliers: number[] }

export interface ValueLabelOptions {
  enabled: boolean
  /** Índices de los datasets que llevan número encima. */
  datasets: number[]
  format: (value: number, index: number) => string
  color: string
  /** En la torta, color del texto según la porción. */
  colorFor?: (index: number) => string
  /** Número dentro de la barra (Pareto: evita chocar con la línea acumulada). */
  inside?: { color: string }
}

const nf = (t: ChartTheme, max = 2) => new Intl.NumberFormat(t.locale, { maximumFractionDigits: max })

interface Scale { title: object; ticks: object; grid: object; border: object; beginAtZero?: boolean }

function scale(t: ChartTheme, title: string): Scale {
  return {
    title: { display: !!title, text: title, color: t.text, font: { weight: 600 } },
    ticks: { color: t.muted },
    grid: { color: t.grid },
    border: { color: t.grid },
  }
}

function base(t: ChartTheme, txt: Texts, extraPlugins: object = {}): ChartOptions {
  return {
    responsive: true,
    maintainAspectRatio: false,
    devicePixelRatio: Math.max(2, globalThis.devicePixelRatio ?? 1),
    locale: t.locale,
    animation: false,
    layout: { padding: { top: 24, right: 8 } },
    plugins: {
      title: { display: !!txt.title, text: txt.title, color: t.text, font: { size: 16, weight: 'bold' }, padding: { bottom: 12 } },
      legend: { display: false, labels: { color: t.text, usePointStyle: true, padding: 16 } },
      tooltip: { backgroundColor: t.dark ? '#f1f5f9' : '#0f172a', titleColor: t.dark ? '#0f172a' : '#f1f5f9', bodyColor: t.dark ? '#0f172a' : '#f1f5f9', padding: 10 },
      ...({ background: { color: t.surface } } as object),
      ...extraPlugins,
    },
  }
}

const barLabels = (t: ChartTheme, format: (v: number) => string) =>
  ({ valueLabels: { enabled: true, datasets: [0], format, color: t.text } satisfies ValueLabelOptions })

const axes = (t: ChartTheme, txt: Texts, x: object = {}, y: object = {}) =>
  ({ x: { ...scale(t, txt.x), ...x }, y: { ...scale(t, txt.y), beginAtZero: true, ...y } })

export const histogram = (classes: ClassInterval[]): Build => (t, txt) => ({
  type: 'bar',
  data: {
    labels: classes.map((c) => `${nf(t).format(c.lower)}–${nf(t).format(c.upper)}`),
    datasets: [{ label: 'Frecuencia', data: classes.map((c) => c.freq), backgroundColor: t.series[0], borderColor: t.surface, borderWidth: 2, borderRadius: 4, barPercentage: 1, categoryPercentage: 1 }],
  },
  options: { ...base(t, txt, barLabels(t, (v) => nf(t).format(v))), scales: axes(t, txt) },
})

function linear(t: ChartTheme, txt: Texts, points: Point[], label: string): ChartConfiguration {
  return {
    type: 'line',
    data: { datasets: [{ label, data: points, borderColor: t.series[0], backgroundColor: t.series[0], borderWidth: 2, pointRadius: 4, pointHoverRadius: 6 }] },
    options: { ...base(t, txt), interaction: { mode: 'nearest', intersect: false }, scales: axes(t, txt, { type: 'linear' }) },
  }
}

export const polygon = (classes: ClassInterval[]): Build => (t, txt) => linear(t, txt, polygonPoints(classes), 'Frecuencia')

export const ogive = (classes: ClassInterval[]): Build => (t, txt) => linear(t, txt, ogivePoints(classes), 'Frecuencia acumulada')

/** Puntos más pequeños cuando hay muchos datos, para que no se tapen. */
const DENSE_DOTS = 300

export const dotPlot = (values: number[]): Build => (t, txt) => {
  const pts = dotPlotPoints(values)
  const maxY = pts.reduce((m, p) => Math.max(m, p.y), 1)
  return {
    type: 'scatter',
    data: { datasets: [{ label: 'Dato', data: pts, backgroundColor: t.series[0], borderColor: t.surface, borderWidth: 2, pointRadius: values.length > DENSE_DOTS ? 4 : 7, pointHoverRadius: 9 }] },
    options: { ...base(t, txt), scales: axes(t, txt, { type: 'linear' }, { min: 0, max: maxY + 1, ticks: { color: t.muted, stepSize: 1, precision: 0 } }) },
  }
}

export const boxplot = (stats: BoxStats): Build => (t, txt) => ({
  type: 'boxplot',
  data: {
    labels: [''],
    datasets: [{
      label: 'Datos',
      data: [stats],
      backgroundColor: `${t.series[0]}55`,
      borderColor: t.series[0],
      borderWidth: 2,
      outlierBackgroundColor: t.series[1],
      outlierBorderColor: t.series[1],
      outlierRadius: 5,
      meanBackgroundColor: t.text,
      meanBorderColor: t.text,
      meanRadius: 4,
      itemRadius: 0,
    }],
  },
  options: { ...base(t, txt), indexAxis: 'y', scales: axes(t, txt, { beginAtZero: false }, { beginAtZero: false, grid: { display: false } }) },
} as unknown as ChartConfiguration)

export const bars = (labels: string[], counts: number[]): Build => (t, txt) => ({
  type: 'bar',
  data: { labels, datasets: [{ label: 'Frecuencia', data: counts, backgroundColor: t.series[0], borderRadius: 4, maxBarThickness: 64 }] },
  options: { ...base(t, txt, barLabels(t, (v) => nf(t).format(v))), scales: axes(t, txt) },
})

export const pie = (labels: string[], counts: number[]): Build => (t, txt) => {
  const total = counts.reduce((s, c) => s + c, 0)
  const colors = labels.map((_, i) => t.series[i])
  const o = base(t, txt, {
    valueLabels: { enabled: true, datasets: [0], color: t.text, colorFor: (i: number) => inkOn(colors[i]), format: (v: number) => `${nf(t, 1).format((v / total) * 100)} %` } satisfies ValueLabelOptions,
  })
  return {
    type: 'pie',
    data: { labels, datasets: [{ data: counts, backgroundColor: colors, borderColor: t.surface, borderWidth: 2 }] },
    options: { ...o, plugins: { ...o.plugins, legend: { display: true, position: 'bottom', labels: { color: t.text, usePointStyle: true, padding: 14 } } } },
  }
}

/** Pareto en un solo eje (0–100 %): barras con el % de cada categoría y línea con el % acumulado. */
export const pareto = (labels: string[], rel: number[], cumRel: number[]): Build => (t, txt) => {
  const pct = (v: number) => `${nf(t, 1).format(v)} %`
  const o = base(t, txt, { valueLabels: { enabled: true, datasets: [0], format: pct, color: t.text, inside: { color: inkOn(t.series[0]) } } satisfies ValueLabelOptions })
  return {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { type: 'bar', label: '% de la categoría', data: rel.map((r) => r * 100), backgroundColor: t.series[0], borderRadius: 4, maxBarThickness: 64, order: 2 },
        { type: 'line', label: '% acumulado', data: cumRel.map((r) => r * 100), borderColor: t.series[1], backgroundColor: t.series[1], borderWidth: 2, pointRadius: 4, order: 1 },
      ],
    },
    options: {
      ...o,
      plugins: { ...o.plugins, legend: { display: true, position: 'bottom', labels: { color: t.text, usePointStyle: true, padding: 16 } } },
      scales: axes(t, txt, {}, { max: 100, ticks: { color: t.muted, callback: (v: number | string) => `${v} %` } }),
    },
  }
}
