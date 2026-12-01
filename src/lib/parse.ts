import type { DecimalSeparator } from './format'

const escape = (c: string) => `\\${c}`

/**
 * Convierte texto a número aceptando coma o punto decimal y separador de miles.
 * Si aparecen ambos signos, el último es el decimal ("1.234,5" o "1,234.5").
 * Si solo aparece el "otro" signo, se toma como miles cuando tiene forma de miles ("2.500" → 2500)
 * y como decimal en otro caso ("2.5" → 2,5). Devuelve null si no es un número.
 */
export function parseNumber(raw: string, decimal: DecimalSeparator): number | null {
  let s = raw.trim().replace(/\s+/g, '').replace(/^\+/, '')
  if (s === '') return null
  const other = decimal === ',' ? '.' : ','
  const hasDecimal = s.includes(decimal)
  const hasOther = s.includes(other)
  if (hasDecimal && hasOther) {
    const decimalLast = s.lastIndexOf(decimal) > s.lastIndexOf(other)
    const [thousands, dec] = decimalLast ? [other, decimal] : [decimal, other]
    s = s.split(thousands).join('').replace(dec, '.')
  } else if (hasOther) {
    const looksLikeThousands = new RegExp(`^-?\\d{1,3}(${escape(other)}\\d{3})+$`).test(s)
    s = looksLikeThousands ? s.split(other).join('') : s.replace(other, '.')
  } else if (hasDecimal) {
    s = s.replace(decimal, '.')
  }
  return /^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? Number(s) : null
}

/**
 * Separa una lista de valores escrita o pegada por el usuario.
 * Separadores: salto de línea, punto y coma, tabulación y espacios.
 * La coma separa solo si el decimal es punto, o si va seguida de espacio ("1, 2, 3").
 */
export function splitList(text: string, decimal: DecimalSeparator): string[] {
  const separators = decimal === ',' ? /[\r\n;\t]+|,\s+|\s+/ : /[\r\n;\t,\s]+/
  return text.split(separators).map((t) => t.trim()).filter(Boolean)
}

export type VariableKind = 'discreta' | 'continua' | 'nominal' | 'ordinal'

export const isQuantitative = (k: VariableKind): boolean => k === 'discreta' || k === 'continua'

/** Proporción mínima de valores numéricos para considerar la variable cuantitativa (el resto se reporta como error). */
const NUMERIC_RATIO = 0.8

/** Detecta el tipo de variable a partir de los valores escritos. */
export function detectKind(tokens: readonly string[], decimal: DecimalSeparator): VariableKind {
  const nums = tokens.map((t) => parseNumber(t, decimal)).filter((n): n is number => n !== null)
  if (tokens.length === 0 || nums.length / tokens.length < NUMERIC_RATIO) return 'nominal'
  return nums.every(Number.isInteger) ? 'discreta' : 'continua'
}
