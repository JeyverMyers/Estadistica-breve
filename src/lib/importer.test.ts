import { describe, expect, it } from 'vitest'
import { cellToText, columnNames, decodeText, guessHeader, readWorkbook, suggestColumn, toDataset, type Cell } from './importer'
import { prepare } from './prepare'

const ROWS: Cell[][] = [
  ['Nombre', 'Nota', 'Créditos'],
  ['Ana', 3.5, 2],
  ['Luis', null, 3],
  ['Eva', '4,2', 1],
  ['Sol', 1.234, ''],
]

describe('encabezado y columnas', () => {
  it('detecta encabezado de texto sobre números', () => {
    expect(guessHeader(ROWS, ',')).toBe(true)
    expect(guessHeader([[1, 2], [3, 4]], ',')).toBe(false)
    expect(guessHeader([['a'], ['b']], ',')).toBe(false)
    expect(guessHeader([['Nota']], ',')).toBe(false)
  })
  it('nombres con letra de columna', () => {
    expect(columnNames(ROWS, true)).toEqual(['Nombre (A)', 'Nota (B)', 'Créditos (C)'])
    expect(columnNames(ROWS, false)).toEqual(['Columna A', 'Columna B', 'Columna C'])
    expect(columnNames([Array.from({ length: 27 }, (_, i) => i)], false).at(-1)).toBe('Columna AA')
  })
})

describe('suggestColumn', () => {
  it('elige la primera columna numérica', () => {
    expect(suggestColumn(ROWS, true, ',')).toBe(1)
    expect(suggestColumn([['a'], ['b']], false, ',')).toBe(0)
  })
})

describe('celdas a texto', () => {
  it('números con el separador del usuario y sin miles (1,234 no se vuelve 1234)', () => {
    expect(cellToText(1.234, ',')).toBe('1,234')
    expect(cellToText(1.234, '.')).toBe('1.234')
    expect(cellToText(' Bogotá ', ',')).toBe('Bogotá')
    expect(cellToText(null, ',')).toBe('')
    expect(cellToText(true, ',')).toBe('Verdadero')
  })
})

describe('toDataset', () => {
  it('columna numérica: omite vacías y respeta coma decimal', () => {
    const r = toDataset(ROWS, { header: true, valueCol: 1, extraCol: null, extraRole: 'peso' }, ',')
    expect(r.count).toBe(3)
    expect(r.omitted).toBe(1)
    expect(r.patch.mode).toBe('tabla')
    const p = prepare({ mode: 'tabla', list: '', table: r.patch.table!, freq: [], classes: [] }, 'continua', ',')
    expect(p.data).toEqual({ type: 'raw', values: [3.5, 4.2, 1.234], weights: null })
  })
  it('lo mismo con punto decimal', () => {
    const r = toDataset(ROWS, { header: true, valueCol: 1, extraCol: null, extraRole: 'peso' }, '.')
    const p = prepare({ mode: 'tabla', list: '', table: r.patch.table!, freq: [], classes: [] }, 'continua', '.')
    expect(p.data).toEqual({ type: 'raw', values: [3.5, 4.2, 1.234], weights: null })
  })
  it('con columna de frecuencias pasa a modo frecuencias', () => {
    const r = toDataset(ROWS, { header: true, valueCol: 0, extraCol: 2, extraRole: 'frecuencia' }, ',')
    expect(r.patch.mode).toBe('frecuencias')
    expect(r.patch.freq!.map((x) => [x.value, x.freq])).toEqual([['Ana', '2'], ['Luis', '3'], ['Eva', '1'], ['Sol', '']])
  })
  it('con columna de pesos queda en la tabla', () => {
    const r = toDataset(ROWS, { header: true, valueCol: 1, extraCol: 2, extraRole: 'peso' }, ',')
    expect(r.patch.table!.map((x) => x.weight)).toEqual(['2', '1', ''])
  })
  it('sin encabezado usa todas las filas', () => {
    expect(toDataset(ROWS, { header: false, valueCol: 0, extraCol: null, extraRole: 'peso' }, ',').count).toBe(5)
  })
})

describe('readWorkbook (archivos reales)', () => {
  it('CSV con punto y coma, coma decimal y tildes en Windows-1252', async () => {
    const bytes = Uint8Array.from('Ciudad;Nota\nBogotá;3,5\nCali;4\n', (ch) => ch.charCodeAt(0))
    const sheets = await readWorkbook(new File([bytes], 'notas.csv'))
    expect(sheets[0].rows).toEqual([['Ciudad', 'Nota'], ['Bogotá', '3,5'], ['Cali', '4']])
  })
  it('XLSX con varias hojas conserva números', async () => {
    const XLSX = await import('xlsx')
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['x'], [1.5], [2]]), 'Uno')
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['c'], ['a']]), 'Dos')
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    const sheets = await readWorkbook(new File([buf], 'libro.xlsx'))
    expect(sheets.map((s) => s.name)).toEqual(['Uno', 'Dos'])
    expect(sheets[0].rows).toEqual([['x'], [1.5], [2]])
  })
  it('rechaza otros formatos y archivos dañados', async () => {
    await expect(readWorkbook(new File(['hola'], 'notas.txt'))).rejects.toThrow(/Formato no soportado/)
    await expect(readWorkbook(new File([new Uint8Array([0x50, 0x4b, 3, 4, 9, 9])], 'roto.xlsx'))).rejects.toThrow(/No pudimos leer/)
  })
})

describe('decodeText', () => {
  it('UTF-8 con BOM', () => {
    expect(decodeText(new TextEncoder().encode('﻿añ').buffer as ArrayBuffer)).toBe('añ')
  })
  it('Windows-1252 cuando no es UTF-8 válido', () => {
    expect(decodeText(new Uint8Array([0x42, 0x6f, 0x67, 0x6f, 0x74, 0xe1]).buffer)).toBe('Bogotá')
  })
})
