/**
 * Convierte lo que el usuario escribió (texto) en datos listos para el motor estadístico,
 * con errores y avisos en lenguaje claro.
 */
import type { DecimalSeparator } from './format'
import { detectKind, isQuantitative, parseNumber, splitList, type VariableKind } from './parse'
import { validateClasses, type ClassInterval } from './stats/grouped'

export type InputMode = 'tabla' | 'lista' | 'frecuencias' | 'agrupados'

export interface Row { id: string; [column: string]: string }

export interface Dataset {
  mode: InputMode
  list: string
  /** columnas: value, weight */
  table: Row[]
  /** columnas: value, freq */
  freq: Row[]
  /** columnas: lower, upper, freq */
  classes: Row[]
  /** Presente si los datos vinieron de un archivo de Excel/CSV. */
  source?: { file: string; sheet: string; column: string; omitted: number }
}

export type Prepared =
  | { type: 'raw'; values: number[]; weights: number[] | null }
  | { type: 'grouped'; classes: ClassInterval[] }
  | { type: 'categorical'; categories: string[] }

export interface PrepareResult { data: Prepared | null; errors: string[]; warnings: string[] }

/** Límite de datos al expandir una tabla de frecuencias, para no agotar la memoria del celular. */
export const MAX_TOTAL = 1_000_000

const EMPTY = 'Aún no hay datos. Escribe o pega al menos un valor.'
const cell = (r: Row, k: string) => (r[k] ?? '').trim()
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

function invalidNumbers(tokens: string[], what = 'valor'): string {
  const n = tokens.length
  const sample = tokens.slice(0, 3).map((t) => `"${t}"`).join(', ') + (n > 3 ? '…' : '')
  return `Hay ${n} ${plural(n, `${what} que no es un número`, `${what}es que no son números`)}: ${sample}`
}

/** Filas con contenido y cuántas filas vacías quedaron en medio de los datos. */
function filledRows(rows: Row[], keys: string[]): { filled: Row[]; gaps: number } {
  const hasData = (r: Row) => keys.some((k) => cell(r, k) !== '')
  const last = rows.map(hasData).lastIndexOf(true)
  const filled = rows.filter(hasData)
  return { filled, gaps: last + 1 - filled.length }
}

/** "Se omitió 1 fila vacía" / "Se omitieron 3 filas vacías". */
export const omittedText = (n: number, one: string, many: string) => (n === 1 ? `se omitió 1 ${one}` : `se omitieron ${n} ${many}`)
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const gapWarning = (gaps: number) => (gaps > 0 ? [`${capitalize(omittedText(gaps, 'fila vacía', 'filas vacías'))}.`] : [])

/** Valores que usa la detección automática del tipo de variable. */
export function valueTokens(ds: Dataset, decimal: DecimalSeparator): string[] {
  if (ds.mode === 'lista') return splitList(ds.list, decimal)
  if (ds.mode === 'tabla') return ds.table.map((r) => cell(r, 'value')).filter(Boolean)
  if (ds.mode === 'frecuencias') return ds.freq.map((r) => cell(r, 'value')).filter(Boolean)
  return []
}

export function detectDatasetKind(ds: Dataset, decimal: DecimalSeparator): VariableKind {
  return ds.mode === 'agrupados' ? 'continua' : detectKind(valueTokens(ds, decimal), decimal)
}

function fromTokens(tokens: string[], quant: boolean, decimal: DecimalSeparator, warnings: string[] = []): PrepareResult {
  if (tokens.length === 0) return { data: null, errors: [EMPTY], warnings }
  if (!quant) return { data: { type: 'categorical', categories: tokens }, errors: [], warnings }
  const values = tokens.map((t) => parseNumber(t, decimal))
  const bad = tokens.filter((_, i) => values[i] === null)
  if (bad.length) return { data: null, errors: [invalidNumbers(bad)], warnings }
  return { data: { type: 'raw', values: values as number[], weights: null }, errors: [], warnings }
}

function fromTable(ds: Dataset, quant: boolean, decimal: DecimalSeparator): PrepareResult {
  const { filled, gaps } = filledRows(ds.table, ['value'])
  const result = fromTokens(filled.map((r) => cell(r, 'value')), quant, decimal, gapWarning(gaps))
  if (result.data?.type !== 'raw' || !filled.some((r) => cell(r, 'weight'))) return result

  const missing = filled.filter((r) => !cell(r, 'weight')).length
  const weights = filled.map((r) => parseNumber(cell(r, 'weight'), decimal))
  const bad = filled.map((r) => cell(r, 'weight')).filter((w, i) => w && (weights[i] === null || weights[i]! < 0))
  const errors = [
    ...(missing ? [`Falta el peso en ${missing} ${plural(missing, 'fila', 'filas')}. Llena todos los pesos o déjalos todos vacíos.`] : []),
    ...(bad.length ? [`${invalidNumbers(bad, 'peso')}. Los pesos deben ser números mayores o iguales a 0.`] : []),
  ]
  if (errors.length) return { data: null, errors, warnings: result.warnings }
  return { ...result, data: { ...result.data, weights: weights as number[] } }
}

function fromFrequencies(ds: Dataset, quant: boolean, decimal: DecimalSeparator): PrepareResult {
  const { filled, gaps } = filledRows(ds.freq, ['value', 'freq'])
  const warnings = gapWarning(gaps)
  if (filled.length === 0) return { data: null, errors: [EMPTY], warnings }
  const noValue = filled.filter((r) => !cell(r, 'value')).length
  const freqs = filled.map((r) => parseNumber(cell(r, 'freq'), decimal))
  const badFreq = freqs.filter((f) => f === null || !Number.isInteger(f) || f < 0).length
  const values = filled.map((r) => (quant ? parseNumber(cell(r, 'value'), decimal) : cell(r, 'value')))
  const badValues = filled.map((r) => cell(r, 'value')).filter((v, i) => v && values[i] === null)
  const errors = [
    ...(noValue ? [`Hay ${noValue} ${plural(noValue, 'fila', 'filas')} con frecuencia pero sin valor.`] : []),
    ...(badFreq ? [`Hay ${badFreq} ${plural(badFreq, 'frecuencia que no es', 'frecuencias que no son')} un número entero mayor o igual a 0.`] : []),
    ...(badValues.length ? [invalidNumbers(badValues)] : []),
  ]
  if (errors.length) return { data: null, errors, warnings }

  const total = (freqs as number[]).reduce((s, f) => s + f, 0)
  if (total === 0) return { data: null, errors: ['Todas las frecuencias son 0.'], warnings }
  if (total > MAX_TOTAL) return { data: null, errors: [`La suma de frecuencias es demasiado grande (máximo ${MAX_TOTAL.toLocaleString('es-CO')}).`], warnings }
  const expanded = values.flatMap((v, i) => new Array<typeof v>(freqs[i]!).fill(v))
  const data: Prepared = quant
    ? { type: 'raw', values: expanded as number[], weights: null }
    : { type: 'categorical', categories: expanded as string[] }
  return { data, errors: [], warnings }
}

function fromClasses(ds: Dataset, quant: boolean, decimal: DecimalSeparator): PrepareResult {
  const { filled, gaps } = filledRows(ds.classes, ['lower', 'upper', 'freq'])
  const warnings = gapWarning(gaps)
  if (!quant) return { data: null, errors: ['Los datos agrupados en intervalos solo aplican a variables cuantitativas.'], warnings }
  if (filled.length === 0) return { data: null, errors: [EMPTY], warnings }
  const parsed = filled.map((r) => ['lower', 'upper', 'freq'].map((k) => parseNumber(cell(r, k), decimal)))
  const errors = parsed.flatMap(([lower, upper, freq], i) =>
    lower === null || upper === null || freq === null
      ? [`La fila ${i + 1} tiene campos vacíos o que no son números.`]
      : !Number.isInteger(freq) ? [`La frecuencia de la fila ${i + 1} debe ser un número entero.`] : [],
  )
  if (errors.length) return { data: null, errors, warnings }
  try {
    const classes = parsed.map(([lower, upper, freq]) => ({ lower: lower!, upper: upper!, freq: freq! }))
    return { data: { type: 'grouped', classes: validateClasses(classes) }, errors: [], warnings }
  } catch (e) {
    return { data: null, errors: [e instanceof Error ? e.message : 'Los intervalos no son válidos.'], warnings }
  }
}

function prepareMode(ds: Dataset, quant: boolean, decimal: DecimalSeparator): PrepareResult {
  switch (ds.mode) {
    case 'lista': return fromTokens(splitList(ds.list, decimal), quant, decimal)
    case 'tabla': return fromTable(ds, quant, decimal)
    case 'frecuencias': return fromFrequencies(ds, quant, decimal)
    case 'agrupados': return fromClasses(ds, quant, decimal)
  }
}

export function prepare(ds: Dataset, kind: VariableKind, decimal: DecimalSeparator): PrepareResult {
  const r = prepareMode(ds, isQuantitative(kind), decimal)
  const omitted = ds.source?.omitted ?? 0
  const imported = omitted > 0 ? [`Al importar ${omittedText(omitted, 'celda vacía', 'celdas vacías')} de la columna "${ds.source!.column}".`] : []
  return { ...r, warnings: [...imported, ...r.warnings] }
}
