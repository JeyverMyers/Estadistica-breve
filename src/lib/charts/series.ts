/** Series de puntos para los gráficos, calculadas como funciones puras. */
import type { ClassInterval } from '../stats/grouped'
import type { FrequencyRow } from '../stats/qualitative'
import type { Summary } from '../stats/descriptive'

export interface Point { x: number; y: number }

/** Polígono de frecuencias: marcas de clase, cerrado en 0 media clase antes y después. */
export function polygonPoints(classes: readonly ClassInterval[]): Point[] {
  if (classes.length === 0) return []
  const first = classes[0]
  const last = classes[classes.length - 1]
  const mid = (c: ClassInterval) => (c.lower + c.upper) / 2
  return [
    { x: mid(first) - (first.upper - first.lower), y: 0 },
    ...classes.map((c) => ({ x: mid(c), y: c.freq })),
    { x: mid(last) + (last.upper - last.lower), y: 0 },
  ]
}

/** Ojiva: frecuencia acumulada en el límite superior de cada clase, desde 0 en el primer límite inferior. */
export function ogivePoints(classes: readonly ClassInterval[]): Point[] {
  if (classes.length === 0) return []
  let cum = 0
  return [{ x: classes[0].lower, y: 0 }, ...classes.map((c) => ({ x: c.upper, y: (cum += c.freq) }))]
}

/** Diagrama de puntos: cada valor apilado según cuántas veces se repite (y = 1, 2, 3…). */
export function dotPlotPoints(values: readonly number[]): Point[] {
  const seen = new Map<number, number>()
  return [...values].sort((a, b) => a - b).map((x) => {
    const y = (seen.get(x) ?? 0) + 1
    seen.set(x, y)
    return { x, y }
  })
}

/** Datos del diagrama de caja: bigotes hasta el dato más extremo que no es atípico (criterio de Tukey). */
export function boxStats(values: readonly number[], s: Summary): { min: number; max: number; q1: number; median: number; q3: number; mean: number; outliers: number[] } {
  const inside = values.filter((v) => v >= s.outliers.lowerFence && v <= s.outliers.upperFence)
  return {
    min: inside.reduce((a, b) => Math.min(a, b)),
    max: inside.reduce((a, b) => Math.max(a, b)),
    q1: s.quartiles[0],
    median: s.median,
    q3: s.quartiles[2],
    mean: s.mean,
    outliers: s.outliers.values,
  }
}

/** Deja las `max − 1` categorías más frecuentes y suma el resto en "Otros" (para la torta). */
export function foldCategories<T>(rows: readonly FrequencyRow<T>[], max: number): { label: string; abs: number; rel: number }[] {
  const all = rows.map((r) => ({ label: String(r.value), abs: r.abs, rel: r.rel }))
  if (all.length <= max) return all
  const sorted = [...all].sort((a, b) => b.abs - a.abs)
  const rest = sorted.slice(max - 1)
  return [...sorted.slice(0, max - 1), { label: 'Otros', abs: rest.reduce((s, r) => s + r.abs, 0), rel: rest.reduce((s, r) => s + r.rel, 0) }]
}
