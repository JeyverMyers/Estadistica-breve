/**
 * Estadística para datos agrupados en intervalos de clase.
 * Se usan las marcas de clase para media y dispersión, e interpolación lineal
 * dentro de la clase para mediana, cuartiles, deciles, percentiles y moda.
 */
import { assertData, type VarianceKind } from './descriptive'

export interface ClassInterval { lower: number; upper: number; freq: number }

/** Valida y ordena las clases. Lanza un error en lenguaje claro si algo no cuadra. */
export function validateClasses(classes: readonly ClassInterval[]): ClassInterval[] {
  if (classes.length === 0) throw new Error('No hay intervalos de clase.')
  const sorted = [...classes].sort((a, b) => a.lower - b.lower)
  sorted.forEach((c, i) => {
    const label = `El intervalo ${i + 1}`
    if (![c.lower, c.upper, c.freq].every(Number.isFinite)) throw new Error(`${label} tiene valores que no son números.`)
    if (c.upper <= c.lower) throw new Error(`${label} tiene el límite superior menor o igual al inferior.`)
    if (c.freq < 0) throw new Error(`${label} tiene una frecuencia negativa.`)
    if (i > 0 && c.lower < sorted[i - 1].upper) throw new Error(`Los intervalos ${i} y ${i + 1} se traslapan.`)
  })
  if (sorted.every((c) => c.freq === 0)) throw new Error('Todas las frecuencias son 0.')
  return sorted
}

const mark = (c: ClassInterval) => (c.lower + c.upper) / 2
const width = (c: ClassInterval) => c.upper - c.lower

/** Cuantil por interpolación: L + ((p·n − F_anterior) / f) · A */
export function groupedQuantile(classes: readonly ClassInterval[], p: number): number {
  if (!(p >= 0 && p <= 1)) throw new Error('El percentil debe estar entre 0 y 100.')
  const cs = validateClasses(classes)
  const n = cs.reduce((s, c) => s + c.freq, 0)
  const target = p * n
  let cum = 0
  for (const c of cs) {
    if (c.freq > 0 && cum + c.freq >= target) return c.lower + ((target - cum) / c.freq) * width(c)
    cum += c.freq
  }
  return cs[cs.length - 1].upper
}

/** Moda por interpolación: L + d1 / (d1 + d2) · A. Varias clases modales → varias modas. */
export function groupedModes(classes: readonly ClassInterval[]): number[] {
  const cs = validateClasses(classes)
  const max = Math.max(...cs.map((c) => c.freq))
  const nonEmpty = cs.filter((c) => c.freq > 0)
  if (nonEmpty.length > 1 && nonEmpty.every((c) => c.freq === max)) return []
  return cs.flatMap((c, i) => {
    if (c.freq !== max) return []
    const d1 = c.freq - (cs[i - 1]?.freq ?? 0)
    const d2 = c.freq - (cs[i + 1]?.freq ?? 0)
    return [d1 + d2 === 0 ? mark(c) : c.lower + (d1 / (d1 + d2)) * width(c)]
  })
}

export interface GroupedSummary {
  n: number
  min: number
  max: number
  mean: number
  median: number
  modes: number[]
  quartiles: [number, number, number]
  deciles: number[]
  range: number
  variance: number | null
  stdDev: number | null
  coefficientOfVariation: number | null
  iqr: number
  meanAbsoluteDeviation: number
  standardError: number | null
  /** Coeficiente de Fisher con momentos (g1 = m3 / m2^1,5). */
  skewness: number | null
  /** Curtosis en exceso con momentos (g2 = m4 / m2² − 3). */
  kurtosis: number | null
}

export function describeGrouped(classes: readonly ClassInterval[], kind: VarianceKind): GroupedSummary {
  const cs = validateClasses(classes)
  const n = cs.reduce((s, c) => s + c.freq, 0)
  const m = cs.reduce((s, c) => s + c.freq * mark(c), 0) / n
  const moment = (k: number) => cs.reduce((s, c) => s + c.freq * (mark(c) - m) ** k, 0) / n
  const m2 = moment(2)
  const ss = m2 * n
  const variance = kind === 'sample' ? (n > 1 ? ss / (n - 1) : null) : ss / n
  const stdDev = variance === null ? null : Math.sqrt(variance)
  const sampleSd = n > 1 ? Math.sqrt(ss / (n - 1)) : null
  const q = (p: number) => groupedQuantile(cs, p)
  const quartiles: [number, number, number] = [q(0.25), q(0.5), q(0.75)]
  const first = cs.find((c) => c.freq > 0)!
  const last = [...cs].reverse().find((c) => c.freq > 0)!
  return {
    n,
    min: first.lower,
    max: last.upper,
    mean: m,
    median: quartiles[1],
    modes: groupedModes(cs),
    quartiles,
    deciles: Array.from({ length: 9 }, (_, i) => q((i + 1) / 10)),
    range: last.upper - first.lower,
    variance,
    stdDev,
    coefficientOfVariation: stdDev === null || m === 0 ? null : stdDev / Math.abs(m),
    iqr: quartiles[2] - quartiles[0],
    meanAbsoluteDeviation: cs.reduce((s, c) => s + c.freq * Math.abs(mark(c) - m), 0) / n,
    standardError: sampleSd === null ? null : sampleSd / Math.sqrt(n),
    skewness: m2 === 0 ? null : moment(3) / m2 ** 1.5,
    kurtosis: m2 === 0 ? null : moment(4) / m2 ** 2 - 3,
  }
}

/** Número de clases sugerido por la regla de Sturges: k = 1 + 3,322 · log10(n), redondeado hacia arriba. */
export function sturges(n: number): number {
  if (!(n >= 1)) throw new Error('Se necesita al menos 1 dato para sugerir el número de clases.')
  return Math.max(1, Math.ceil(1 + 3.322 * Math.log10(n)))
}

/** Agrupa datos en `k` clases de igual amplitud [L, U); la última incluye el máximo. */
export function groupData(xs: readonly number[], k = sturges(xs.length)): ClassInterval[] {
  assertData(xs)
  if (!Number.isInteger(k) || k < 1) throw new Error('El número de clases debe ser un entero mayor que 0.')
  const min = xs.reduce((a, b) => Math.min(a, b))
  const max = xs.reduce((a, b) => Math.max(a, b))
  const w = max === min ? 1 : (max - min) / k
  const counts = new Array<number>(k).fill(0)
  for (const x of xs) counts[Math.min(k - 1, Math.floor((x - min) / w))]++
  return counts.map((freq, i) => ({ lower: min + i * w, upper: i === k - 1 && max > min ? max : min + (i + 1) * w, freq }))
}
