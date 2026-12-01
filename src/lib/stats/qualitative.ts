import { modesOf } from './descriptive'

export interface FrequencyRow<T> {
  value: T
  /** Frecuencia absoluta */
  abs: number
  /** Frecuencia relativa (0–1); el porcentaje es rel × 100 */
  rel: number
  cumAbs: number
  cumRel: number
}

export interface FrequencyTable<T> { n: number; rows: FrequencyRow<T>[]; modes: T[] }

/**
 * Tabla de frecuencias. Orden: el de `order` si se da (variables ordinales), si no
 * ascendente para números y por primera aparición para categorías.
 * Categorías de `order` que no aparecen quedan con frecuencia 0.
 */
export function frequencyTable<T extends string | number>(xs: readonly T[], order?: readonly T[]): FrequencyTable<T> {
  if (xs.length === 0) throw new Error('No hay datos para calcular.')
  const counts = new Map<T, number>()
  for (const v of order ?? []) counts.set(v, 0)
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1)
  let entries = [...counts]
  if (!order && typeof xs[0] === 'number') entries = entries.sort(([a], [b]) => (a as number) - (b as number))
  const n = xs.length
  let cum = 0
  const rows = entries.map(([value, abs]) => {
    cum += abs
    return { value, abs, rel: abs / n, cumAbs: cum, cumRel: cum / n }
  })
  return { n, rows, modes: modesOf(xs) }
}

/** Categorías únicas en el orden guardado por el usuario; las nuevas van al final, las que ya no existen se descartan. */
export function orderedCategories(categories: readonly string[], order: readonly string[]): string[] {
  const unique = [...new Set(categories)]
  return [...order.filter((c) => unique.includes(c)), ...unique.filter((c) => !order.includes(c))]
}

/** Filas ordenadas de mayor a menor frecuencia con acumulado recalculado (diagrama de Pareto). */
export function paretoRows<T>(rows: readonly FrequencyRow<T>[]): FrequencyRow<T>[] {
  const n = rows.reduce((s, r) => s + r.abs, 0)
  let cum = 0
  return [...rows]
    .sort((a, b) => b.abs - a.abs)
    .map((r) => {
      cum += r.abs
      return { ...r, cumAbs: cum, cumRel: cum / n }
    })
}
