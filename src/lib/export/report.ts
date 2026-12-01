/**
 * Modelo único del reporte: lo usan la exportación a PDF, a Excel y la lista de gráficos.
 * `value` guarda el número (para Excel) y `display` el texto formateado (para el PDF).
 */
import * as B from '../../components/charts/builders'
import { MAX_SLICES } from '../charts/palette'
import { boxStats, foldCategories } from '../charts/series'
import type { VariableKind } from '../parse'
import type { Prepared } from '../prepare'
import { describe, weightedMean, type VarianceKind } from '../stats/descriptive'
import { describeGrouped, groupData, sturges, type ClassInterval } from '../stats/grouped'
import { interpretKurtosis, interpretSkewness } from '../stats/interpret'
import { frequencyTable, orderedCategories, paretoRows } from '../stats/qualitative'
import { categoricalSummary, quantitativeSummary } from '../summary'

type Fmt = (n: number) => string
export interface ReportRow { section: string; label: string; value: number | string | null; display: string }
export interface ReportChart { title: string; x: string; y: string; build: B.Build }
export interface ReportTable { headers: string[]; rows: (string | number)[][] }
export interface Report { title: string; subtitle: string; summary: string[]; rows: ReportRow[]; table: ReportTable; data: (string | number)[]; charts: ReportChart[] }

export interface ReportInput {
  title: string
  data: Prepared
  kind: VariableKind
  kindLabel: string
  varianceKind: VarianceKind
  order: string[]
  fmt: Fmt
  pct: Fmt
}

/** Con más valores distintos que esto, una variable discreta se tabula en intervalos. */
const MAX_DISCRETE_ROWS = 20
const FREQ_HEADERS = ['f', 'fr', '%', 'F', '% acumulado']

function row(section: string, label: string, value: number | string | null, fmt: Fmt, display?: string): ReportRow {
  return { section, label, value, display: display ?? (value === null ? 'No aplica' : typeof value === 'number' ? fmt(value) : value) }
}

const round = (n: number, d = 6) => Number(n.toFixed(d))
const cvRow = (section: string, cv: number | null, fmt: Fmt, pct: Fmt) =>
  row(section, 'Coeficiente de variación (%)', cv === null ? null : round(cv * 100, 4), fmt, cv === null ? 'No aplica' : pct(cv))

function freqRows(labels: string[], counts: number[], marks?: string[]): (string | number)[][] {
  const n = counts.reduce((a, b) => a + b, 0)
  let cum = 0
  return counts.map((f, i) => {
    cum += f
    return [labels[i], ...(marks ? [marks[i]] : []), f, round(f / n), round((f / n) * 100, 2), cum, round((cum / n) * 100, 2)]
  })
}

function classTable(classes: ClassInterval[], fmt: Fmt): ReportTable {
  return {
    headers: ['Clase', 'Marca de clase', ...FREQ_HEADERS],
    rows: freqRows(
      classes.map((c, i) => `[${fmt(c.lower)} ; ${fmt(c.upper)}${i === classes.length - 1 ? ']' : ')'}`),
      classes.map((c) => c.freq),
      classes.map((c) => fmt((c.lower + c.upper) / 2)),
    ),
  }
}

const histogramChart = (classes: ClassInterval[]): ReportChart => ({ title: 'Histograma', x: 'Clases', y: 'Frecuencia', build: B.histogram(classes) })
const polygonChart = (classes: ClassInterval[]): ReportChart => ({ title: 'Polígono de frecuencias', x: 'Marca de clase', y: 'Frecuencia', build: B.polygon(classes) })
const ogiveChart = (classes: ClassInterval[]): ReportChart => ({ title: 'Ojiva (frecuencia acumulada)', x: 'Límite superior de clase', y: 'Frecuencia acumulada', build: B.ogive(classes) })

function rawReport(values: number[], weights: number[] | null, inp: ReportInput): Omit<Report, 'title' | 'subtitle'> {
  const { fmt, pct, varianceKind } = inp
  const s = describe(values, varianceKind)
  const lbl = varianceKind === 'sample' ? 'muestral' : 'poblacional'
  const [T, P, D, F, G, O] = ['Tendencia central', 'Posición', 'Dispersión', 'Forma', 'Datos generales', 'Valores atípicos']
  let wMean: number | null = null
  try { wMean = weights ? weightedMean(values, weights) : null } catch { wMean = null }
  const modes = s.modes.length ? s.modes.map(fmt).join(' ; ') : 'Sin moda'
  const outliers = s.outliers.values.length ? s.outliers.values.map(fmt).join(' ; ') : 'Ninguno'
  const rows: ReportRow[] = [
    row(G, 'Cantidad de datos (n)', s.n, fmt), row(G, 'Mínimo', s.min, fmt), row(G, 'Máximo', s.max, fmt), row(G, 'Suma', s.sum, fmt),
    row(T, 'Media', s.mean, fmt), row(T, 'Mediana', s.median, fmt),
    row(T, s.modes.length > 1 ? 'Modas' : 'Moda', s.modes.length === 1 ? s.modes[0] : modes, fmt, modes),
    ...(weights ? [row(T, 'Media ponderada', wMean, fmt)] : []),
    row(T, 'Media geométrica', s.geometricMean, fmt), row(T, 'Media armónica', s.harmonicMean, fmt),
    row(P, 'Cuartil 1 (Q1)', s.quartiles[0], fmt), row(P, 'Cuartil 2 (Q2)', s.quartiles[1], fmt), row(P, 'Cuartil 3 (Q3)', s.quartiles[2], fmt),
    ...s.deciles.map((d, i) => row(P, `Decil ${i + 1}`, d, fmt)),
    row(D, 'Rango', s.range, fmt), row(D, `Varianza ${lbl}`, s.variance, fmt), row(D, `Desviación estándar ${lbl}`, s.stdDev, fmt),
    cvRow(D, s.coefficientOfVariation, fmt, pct),
    row(D, 'Rango intercuartílico (RIC)', s.iqr, fmt), row(D, 'Desviación media', s.meanAbsoluteDeviation, fmt), row(D, 'Error estándar de la media', s.standardError, fmt),
    row(F, 'Asimetría', s.skewness, fmt), row(F, 'Interpretación de la asimetría', interpretSkewness(s.skewness), fmt),
    row(F, 'Curtosis (exceso)', s.kurtosis, fmt), row(F, 'Interpretación de la curtosis', interpretKurtosis(s.kurtosis), fmt),
    row(O, 'Límite inferior', s.outliers.lowerFence, fmt), row(O, 'Límite superior', s.outliers.upperFence, fmt), row(O, 'Atípicos', outliers, fmt),
  ]
  const classes = groupData(values, sturges(values.length))
  const discrete = inp.kind === 'discreta' ? frequencyTable(values) : null
  const table = discrete && discrete.rows.length <= MAX_DISCRETE_ROWS
    ? { headers: ['Valor', ...FREQ_HEADERS], rows: freqRows(discrete.rows.map((r) => fmt(r.value)), discrete.rows.map((r) => r.abs)) }
    : classTable(classes, fmt)
  const charts = [histogramChart(classes), { title: 'Diagrama de caja', x: 'Valor', y: '', build: B.boxplot(boxStats(values, s)) }, ogiveChart(classes)]
  return { summary: quantitativeSummary({ ...s, outlierCount: s.outliers.values.length }, fmt), rows, table, data: values, charts }
}

function groupedReport(classes: ClassInterval[], inp: ReportInput): Omit<Report, 'title' | 'subtitle'> {
  const { fmt, pct, varianceKind } = inp
  const s = describeGrouped(classes, varianceKind)
  const lbl = varianceKind === 'sample' ? 'muestral' : 'poblacional'
  const modes = s.modes.length ? s.modes.map(fmt).join(' ; ') : 'Sin moda'
  const rows: ReportRow[] = [
    row('Datos generales', 'Cantidad de datos (n)', s.n, fmt),
    row('Tendencia central', 'Media', s.mean, fmt), row('Tendencia central', 'Mediana', s.median, fmt),
    row('Tendencia central', 'Moda', s.modes.length === 1 ? round(s.modes[0]) : modes, fmt, modes),
    row('Posición', 'Cuartil 1 (Q1)', s.quartiles[0], fmt), row('Posición', 'Cuartil 3 (Q3)', s.quartiles[2], fmt),
    row('Dispersión', 'Rango', s.range, fmt), row('Dispersión', `Varianza ${lbl}`, s.variance, fmt), row('Dispersión', `Desviación estándar ${lbl}`, s.stdDev, fmt),
    cvRow('Dispersión', s.coefficientOfVariation, fmt, pct), row('Dispersión', 'Rango intercuartílico (RIC)', s.iqr, fmt),
    row('Forma', 'Asimetría', s.skewness, fmt), row('Forma', 'Curtosis (exceso)', s.kurtosis, fmt),
  ]
  const summary = [...quantitativeSummary({ ...s, outlierCount: 0 }, fmt), 'Con datos agrupados los resultados son aproximados.']
  const data = classes.map((c) => `[${fmt(c.lower)} ; ${fmt(c.upper)}): ${fmt(c.freq)}`)
  return { summary, rows, table: classTable(classes, fmt), data, charts: [histogramChart(classes), polygonChart(classes), ogiveChart(classes)] }
}

function categoricalReport(categories: string[], inp: ReportInput): Omit<Report, 'title' | 'subtitle'> {
  const { fmt, pct } = inp
  const t = frequencyTable(categories, inp.kind === 'ordinal' ? orderedCategories(categories, inp.order) : undefined)
  const share = t.modes.length ? t.rows.find((r) => r.value === t.modes[0])!.rel : 0
  const rows: ReportRow[] = [
    row('Medidas', 'Cantidad de datos (n)', t.n, fmt), row('Medidas', 'Categorías distintas', t.rows.length, fmt),
    row('Medidas', t.modes.length > 1 ? 'Modas' : 'Moda', t.modes.length ? t.modes.join(' ; ') : 'Sin moda', fmt),
  ]
  const slices = foldCategories(t.rows, MAX_SLICES)
  const p = paretoRows(t.rows)
  return {
    summary: categoricalSummary(t.n, t.rows.length, t.modes, share, fmt, pct),
    rows,
    table: { headers: ['Categoría', ...FREQ_HEADERS], rows: freqRows(t.rows.map((r) => r.value), t.rows.map((r) => r.abs)) },
    data: categories,
    charts: [
      { title: 'Diagrama de barras', x: 'Categoría', y: 'Frecuencia', build: B.bars(t.rows.map((r) => r.value), t.rows.map((r) => r.abs)) },
      { title: 'Diagrama circular', x: '', y: '', build: B.pie(slices.map((r) => r.label), slices.map((r) => r.abs)) },
      { title: 'Diagrama de Pareto', x: 'Categoría', y: 'Porcentaje', build: B.pareto(p.map((r) => r.value), p.map((r) => r.rel), p.map((r) => r.cumRel)) },
    ],
  }
}

export function buildReport(inp: ReportInput): Report {
  const d = inp.data
  const body = d.type === 'raw' ? rawReport(d.values, d.weights, inp) : d.type === 'grouped' ? groupedReport(d.classes, inp) : categoricalReport(d.categories, inp)
  const n = d.type === 'raw' ? d.values.length : d.type === 'grouped' ? d.classes.reduce((a, c) => a + c.freq, 0) : d.categories.length
  return { title: inp.title, subtitle: `Variable ${inp.kindLabel.toLowerCase()} · ${inp.fmt(n)} datos`, ...body }
}
