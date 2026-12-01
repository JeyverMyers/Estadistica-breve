/**
 * Importación de Excel/CSV. La lectura del archivo usa SheetJS (carga diferida);
 * el resto son funciones puras sobre filas de celdas.
 */
import type { DecimalSeparator } from './format'
import { parseNumber } from './parse'
import type { Dataset, Row } from './prepare'

export type Cell = string | number | boolean | null
export interface Sheet { name: string; rows: Cell[][] }
export type ExtraRole = 'peso' | 'frecuencia'

export const MAX_FILE_MB = 20
export const ACCEPT = '.xlsx,.xls,.csv'

const isEmpty = (c: Cell) => c === null || (typeof c === 'string' && c.trim() === '')

/** Texto del CSV: UTF-8 si es válido; si no, Windows-1252 (CSV guardado por Excel en Windows). */
export function decodeText(buf: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, '')
  } catch {
    return new TextDecoder('windows-1252').decode(buf)
  }
}

export async function readWorkbook(file: File): Promise<Sheet[]> {
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`El archivo pesa más de ${MAX_FILE_MB} MB. Divide los datos o guarda solo la hoja que necesitas.`)
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (!['xlsx', 'xls', 'csv'].includes(ext ?? '')) throw new Error('Formato no soportado. Usa un archivo .xlsx, .xls o .csv.')
  const XLSX = await import('xlsx')
  const buf = await file.arrayBuffer()
  try {
    // raw en CSV: deja "3,5" y "1.234" como texto; los convierte parseNumber según el separador elegido.
    const wb = ext === 'csv' ? XLSX.read(decodeText(buf), { type: 'string', raw: true }) : XLSX.read(buf, { type: 'array' })
    return wb.SheetNames.map((name) => ({
      name,
      rows: XLSX.utils.sheet_to_json<Cell[]>(wb.Sheets[name], { header: 1, raw: true, defval: null, blankrows: false }),
    }))
  } catch {
    throw new Error('No pudimos leer el archivo. Verifica que sea .xlsx, .xls o .csv y que no tenga contraseña.')
  }
}

const letter = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : letter(Math.floor(i / 26) - 1) + letter(i % 26))

/** La primera fila parece encabezado si tiene texto no numérico donde la segunda tiene números. */
export function guessHeader(rows: Cell[][], decimal: DecimalSeparator): boolean {
  if (rows.length < 2) return false
  const isText = (c: Cell) => typeof c === 'string' && c.trim() !== '' && parseNumber(c, decimal) === null
  const isNum = (c: Cell) => typeof c === 'number' || (typeof c === 'string' && parseNumber(c, decimal) !== null)
  const [first, second] = rows
  return first.some((c, i) => isText(c) && isNum(second[i] ?? null))
}

export function columnNames(rows: Cell[][], header: boolean): string[] {
  const width = rows.reduce((w, r) => Math.max(w, r.length), 0)
  return Array.from({ length: width }, (_, i) => {
    const h = header ? rows[0]?.[i] ?? null : null
    return isEmpty(h) ? `Columna ${letter(i)}` : `${String(h).trim()} (${letter(i)})`
  })
}

/** Primera columna mayoritariamente numérica (lo más probable a analizar); si no hay, la primera. */
export function suggestColumn(rows: Cell[][], header: boolean, decimal: DecimalSeparator): number {
  const body = header ? rows.slice(1) : rows
  const width = rows.reduce((w, r) => Math.max(w, r.length), 0)
  const numericShare = (i: number) => {
    const cells = body.map((r) => r[i] ?? null).filter((c) => !isEmpty(c))
    const nums = cells.filter((c) => typeof c === 'number' || (typeof c === 'string' && parseNumber(c, decimal) !== null))
    return cells.length ? nums.length / cells.length : 0
  }
  const idx = Array.from({ length: width }, (_, i) => i).find((i) => numericShare(i) >= 0.8)
  return idx ?? 0
}

/** Celda a texto con el separador decimal del usuario y sin miles, para que parseNumber la lea igual. */
export function cellToText(c: Cell, decimal: DecimalSeparator): string {
  if (c === null) return ''
  if (typeof c === 'number') return String(c).replace('.', decimal)
  if (typeof c === 'boolean') return c ? 'Verdadero' : 'Falso'
  return c.trim()
}

let seq = 0
const row = (cells: Record<string, string>): Row => ({ ...cells, id: `i${Date.now().toString(36)}${seq++}` })

export interface ImportOptions { header: boolean; valueCol: number; extraCol: number | null; extraRole: ExtraRole }

/** Convierte la columna elegida (y la opcional de pesos o frecuencias) en un Dataset, sin celdas vacías. */
export function toDataset(rows: Cell[][], opts: ImportOptions, decimal: DecimalSeparator): { patch: Partial<Dataset>; count: number; omitted: number } {
  const body = opts.header ? rows.slice(1) : rows
  const filled = body.filter((r) => !isEmpty(r[opts.valueCol] ?? null))
  const omitted = body.length - filled.length
  const value = (r: Cell[]) => cellToText(r[opts.valueCol] ?? null, decimal)
  const extra = (r: Cell[]) => (opts.extraCol === null ? '' : cellToText(r[opts.extraCol] ?? null, decimal))
  const patch: Partial<Dataset> = opts.extraCol !== null && opts.extraRole === 'frecuencia'
    ? { mode: 'frecuencias', freq: filled.map((r) => row({ value: value(r), freq: extra(r) })) }
    : { mode: 'tabla', table: filled.map((r) => row({ value: value(r), weight: extra(r) })) }
  return { patch, count: filled.length, omitted }
}
