/**
 * Estadística descriptiva para datos sin agrupar.
 * Las fórmulas siguen las de Excel (PROMEDIO, MEDIANA, DESVEST.M/.P, CUARTIL.INC,
 * PERCENTIL.INC, COEFICIENTE.ASIMETRIA, CURTOSIS, DESVPROM) para que los resultados coincidan.
 * Una medida que no se puede calcular con los datos dados devuelve `null`.
 */

export type VarianceKind = 'sample' | 'population'

export function assertData(xs: readonly number[]): void {
  if (xs.length === 0) throw new Error('No hay datos para calcular.')
  const bad = xs.filter((x) => !Number.isFinite(x)).length
  if (bad > 0) throw new Error(bad === 1 ? 'Hay 1 valor que no es un número válido.' : `Hay ${bad} valores que no son números válidos.`)
}

const sortAsc = (xs: readonly number[]): number[] => [...xs].sort((a, b) => a - b)

export const sum = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0)

export function mean(xs: readonly number[]): number {
  assertData(xs)
  return sum(xs) / xs.length
}

/** Cuantil con interpolación lineal (método de PERCENTIL.INC / CUARTIL.INC de Excel). */
export function quantileSorted(sorted: readonly number[], p: number): number {
  if (!(p >= 0 && p <= 1)) throw new Error('El percentil debe estar entre 0 y 100.')
  const h = (sorted.length - 1) * p
  const lo = Math.floor(h)
  const hi = Math.min(lo + 1, sorted.length - 1)
  return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo])
}

export function quantile(xs: readonly number[], p: number): number {
  assertData(xs)
  return quantileSorted(sortAsc(xs), p)
}

export const median = (xs: readonly number[]): number => quantile(xs, 0.5)

/**
 * Moda(s). Devuelve [] ("sin moda") cuando hay más de un valor distinto y todos se repiten
 * igual número de veces. Si hay empate entre varios, devuelve todos (bimodal, multimodal).
 */
export function modesOf<T extends string | number>(xs: readonly T[]): T[] {
  const counts = new Map<T, number>()
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1)
  const values = [...counts.values()]
  const max = values.reduce((m, c) => Math.max(m, c), 0)
  if (counts.size > 1 && values.every((c) => c === max)) return []
  const result = [...counts].filter(([, c]) => c === max).map(([v]) => v)
  return typeof result[0] === 'number' ? ([...result] as number[]).sort((a, b) => a - b) as T[] : result
}

export function variance(xs: readonly number[], kind: VarianceKind): number | null {
  const m = mean(xs)
  const n = xs.length
  if (kind === 'sample' && n < 2) return null
  const ss = xs.reduce((s, x) => s + (x - m) ** 2, 0)
  return ss / (kind === 'sample' ? n - 1 : n)
}

export function stdDev(xs: readonly number[], kind: VarianceKind): number | null {
  const v = variance(xs, kind)
  return v === null ? null : Math.sqrt(v)
}

/** Coeficiente de variación como proporción (0,25 = 25 %). Sin sentido si la media es 0. */
export function coefficientOfVariation(xs: readonly number[], kind: VarianceKind): number | null {
  const s = stdDev(xs, kind)
  const m = mean(xs)
  return s === null || m === 0 ? null : s / Math.abs(m)
}

/** Desviación media absoluta respecto a la media (DESVPROM de Excel). */
export function meanAbsoluteDeviation(xs: readonly number[]): number {
  const m = mean(xs)
  return xs.reduce((s, x) => s + Math.abs(x - m), 0) / xs.length
}

/** Error estándar de la media: s / √n, con s muestral. */
export function standardError(xs: readonly number[]): number | null {
  const s = stdDev(xs, 'sample')
  return s === null ? null : s / Math.sqrt(xs.length)
}

/** Asimetría muestral ajustada (COEFICIENTE.ASIMETRIA de Excel). Requiere n ≥ 3 y datos no constantes. */
export function skewness(xs: readonly number[]): number | null {
  const n = xs.length
  const s = n >= 3 ? stdDev(xs, 'sample') : null
  if (!s) return null
  const m = mean(xs)
  const z3 = xs.reduce((acc, x) => acc + ((x - m) / s) ** 3, 0)
  return (n / ((n - 1) * (n - 2))) * z3
}

/** Curtosis en exceso (CURTOSIS de Excel; 0 = normal). Requiere n ≥ 4 y datos no constantes. */
export function kurtosis(xs: readonly number[]): number | null {
  const n = xs.length
  const s = n >= 4 ? stdDev(xs, 'sample') : null
  if (!s) return null
  const m = mean(xs)
  const z4 = xs.reduce((acc, x) => acc + ((x - m) / s) ** 4, 0)
  return ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * z4 - (3 * (n - 1) ** 2) / ((n - 2) * (n - 3))
}

/** Media geométrica; solo existe si todos los datos son positivos. */
export function geometricMean(xs: readonly number[]): number | null {
  assertData(xs)
  return xs.some((x) => x <= 0) ? null : Math.exp(sum(xs.map(Math.log)) / xs.length)
}

/** Media armónica; solo existe si todos los datos son positivos. */
export function harmonicMean(xs: readonly number[]): number | null {
  assertData(xs)
  return xs.some((x) => x <= 0) ? null : xs.length / sum(xs.map((x) => 1 / x))
}

export function weightedMean(values: readonly number[], weights: readonly number[]): number {
  assertData(values)
  if (weights.length !== values.length) throw new Error('Cada valor necesita su peso: hay distinta cantidad de valores y de pesos.')
  if (weights.some((w) => !Number.isFinite(w) || w < 0)) throw new Error('Los pesos deben ser números mayores o iguales a 0.')
  const total = sum(weights)
  if (total === 0) throw new Error('La suma de los pesos no puede ser 0.')
  return values.reduce((s, x, i) => s + x * weights[i], 0) / total
}

export interface Outliers { lowerFence: number; upperFence: number; values: number[] }

/** Valores atípicos por la regla de 1,5 × RIC (con cuartiles de CUARTIL.INC). */
export function outliers(xs: readonly number[]): Outliers {
  assertData(xs)
  const sorted = sortAsc(xs)
  const q1 = quantileSorted(sorted, 0.25)
  const q3 = quantileSorted(sorted, 0.75)
  const iqr = q3 - q1
  const lowerFence = q1 - 1.5 * iqr
  const upperFence = q3 + 1.5 * iqr
  return { lowerFence, upperFence, values: sorted.filter((x) => x < lowerFence || x > upperFence) }
}

export interface Summary {
  n: number
  sum: number
  min: number
  max: number
  mean: number
  median: number
  modes: number[]
  geometricMean: number | null
  harmonicMean: number | null
  quartiles: [number, number, number]
  /** D1…D9 */
  deciles: number[]
  range: number
  variance: number | null
  stdDev: number | null
  coefficientOfVariation: number | null
  iqr: number
  meanAbsoluteDeviation: number
  standardError: number | null
  skewness: number | null
  kurtosis: number | null
  outliers: Outliers
}

/** Calcula todas las medidas de una vez. `kind` decide varianza/desviación/CV muestral o poblacional. */
export function describe(xs: readonly number[], kind: VarianceKind): Summary {
  assertData(xs)
  const sorted = sortAsc(xs)
  const q = (p: number) => quantileSorted(sorted, p)
  const quartiles: [number, number, number] = [q(0.25), q(0.5), q(0.75)]
  return {
    n: xs.length,
    sum: sum(xs),
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean: mean(xs),
    median: quartiles[1],
    modes: modesOf(xs),
    geometricMean: geometricMean(xs),
    harmonicMean: harmonicMean(xs),
    quartiles,
    deciles: Array.from({ length: 9 }, (_, i) => q((i + 1) / 10)),
    range: sorted[sorted.length - 1] - sorted[0],
    variance: variance(xs, kind),
    stdDev: stdDev(xs, kind),
    coefficientOfVariation: coefficientOfVariation(xs, kind),
    iqr: quartiles[2] - quartiles[0],
    meanAbsoluteDeviation: meanAbsoluteDeviation(xs),
    standardError: standardError(xs),
    skewness: skewness(xs),
    kurtosis: kurtosis(xs),
    outliers: outliers(xs),
  }
}
