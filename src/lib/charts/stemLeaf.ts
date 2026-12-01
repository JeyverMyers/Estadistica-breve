/**
 * Diagrama de tallo y hojas. La unidad de la hoja (1, 0,1, 10…) se elige para que
 * haya un número razonable de tallos; los valores se redondean a esa unidad.
 */
export interface StemLeaf {
  /** Valor que representa una hoja: con leafUnit 0,1, "3 | 2" significa 3,2 */
  leafUnit: number
  rows: { stem: string; leaves: number[] }[]
}

/** Más tallos que esto vuelven el diagrama ilegible; se sube la unidad de la hoja. */
const MAX_STEMS = 25

export function stemAndLeaf(values: readonly number[]): StemLeaf {
  if (values.length === 0) throw new Error('No hay datos para calcular.')
  const min = values.reduce((a, b) => Math.min(a, b))
  const max = values.reduce((a, b) => Math.max(a, b))
  const spread = max - min || Math.abs(max) || 1
  // La hoja nunca es más fina que la precisión de los datos (enteros → hoja de 1).
  const decimals = values.reduce((d, v) => Math.max(d, (String(v).split('.')[1] ?? '').length), 0)
  let exp = Math.max(Math.floor(Math.log10(spread)) - 1, -Math.min(decimals, 6))
  const stemCount = (e: number) => Math.floor(Math.round(max / 10 ** e) / 10) - Math.floor(Math.round(min / 10 ** e) / 10) + 1
  while (stemCount(exp) > MAX_STEMS) exp++

  const leafUnit = 10 ** exp
  // Tallo con signo: los negativos van en tallos "-0", "-1"…; la clave numérica mantiene el orden.
  const parts = values.map((v) => {
    const scaled = Math.round(Math.abs(v) / leafUnit)
    const neg = v < 0 && scaled !== 0
    const stemAbs = Math.floor(scaled / 10)
    return { key: neg ? -stemAbs - 1 : stemAbs, leaf: scaled % 10 }
  })
  const keys = parts.map((p) => p.key)
  const lo = keys.reduce((a, b) => Math.min(a, b))
  const hi = keys.reduce((a, b) => Math.max(a, b))
  const rows = Array.from({ length: hi - lo + 1 }, (_, i) => {
    const key = lo + i
    return { stem: key < 0 ? `-${-key - 1}` : `${key}`, leaves: parts.filter((p) => p.key === key).map((p) => p.leaf).sort((a, b) => a - b) }
  })
  return { leafUnit: Number(leafUnit.toPrecision(12)), rows }
}

/** Texto plano del diagrama, listo para copiar. */
export function stemLeafText(sl: StemLeaf, formatUnit: (n: number) => string): string {
  const width = Math.max(...sl.rows.map((r) => r.stem.length))
  const lines = sl.rows.map((r) => `${r.stem.padStart(width)} | ${r.leaves.join(' ')}`)
  return [...lines, '', `Unidad de la hoja: ${formatUnit(sl.leafUnit)}`].join('\n')
}
