/** Resumen de resultados en lenguaje natural para personas sin formación técnica. */
import { centerRecommendation, interpretCV, interpretSkewness } from './stats/interpret'

type Fmt = (n: number) => string

export interface QuantInput {
  n: number
  mean: number
  median: number
  skewness: number | null
  coefficientOfVariation: number | null
  outlierCount: number
}

export function quantitativeSummary(s: QuantInput, fmt: Fmt): string[] {
  const lines = [`Se analizaron ${fmt(s.n)} datos. El promedio es ${fmt(s.mean)} y la mitad de los datos está por debajo de ${fmt(s.median)}.`]
  if (s.n === 1) return [...lines, 'Con un solo dato no se puede medir la dispersión ni la forma.']
  if (s.n >= 3 && s.skewness !== null) lines.push(interpretSkewness(s.skewness))
  lines.push(interpretCV(s.coefficientOfVariation))
  if (s.outlierCount > 0)
    lines.push(s.outlierCount === 1 ? 'Hay 1 valor atípico: está muy lejos del resto de los datos.' : `Hay ${fmt(s.outlierCount)} valores atípicos: están muy lejos del resto de los datos.`)
  if (s.n >= 3) lines.push(centerRecommendation(s.skewness, s.outlierCount))
  return lines
}

const joinEs = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`)

/** `pctFmt` recibe una proporción (0–1) y devuelve el porcentaje formateado. */
export function categoricalSummary(n: number, categoryCount: number, modes: string[], modeShare: number, fmt: Fmt, pctFmt: Fmt): string[] {
  const lines = [`Se analizaron ${fmt(n)} respuestas en ${fmt(categoryCount)} ${categoryCount === 1 ? 'categoría' : 'categorías'}.`]
  if (modes.length === 0) return [...lines, 'Todas las categorías aparecen el mismo número de veces, así que no hay moda.']
  const pct = pctFmt(modeShare)
  return [...lines, modes.length === 1
    ? `La categoría más frecuente (moda) es «${modes[0]}», con el ${pct} de los datos.`
    : `Las categorías más frecuentes son ${joinEs(modes.map((m) => `«${m}»`))}, cada una con el ${pct} de los datos.`]
}
