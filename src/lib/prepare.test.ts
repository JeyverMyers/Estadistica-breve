import { describe, expect, it } from 'vitest'
import { detectDatasetKind, prepare, type Dataset, type Row } from './prepare'

let id = 0
const rows = (...cells: Record<string, string>[]): Row[] => cells.map((c) => ({ id: String(id++), ...c }))
const ds = (patch: Partial<Dataset>): Dataset => ({ mode: 'lista', list: '', table: [], freq: [], classes: [], ...patch })

describe('lista de valores', () => {
  it('cuantitativa', () => {
    expect(prepare(ds({ list: '2 4 4,5' }), 'continua', ',').data).toEqual({ type: 'raw', values: [2, 4, 4.5], weights: null })
  })
  it('informa valores no numéricos con ejemplos', () => {
    const r = prepare(ds({ list: '1 a 2 b' }), 'discreta', ',')
    expect(r.data).toBeNull()
    expect(r.errors[0]).toBe('Hay 2 valores que no son números: "a", "b"')
  })
  it('vacía', () => {
    expect(prepare(ds({ list: '  ' }), 'discreta', ',').errors[0]).toMatch(/Aún no hay datos/)
  })
  it('cualitativa', () => {
    expect(prepare(ds({ list: 'sí no sí' }), 'nominal', ',').data).toEqual({ type: 'categorical', categories: ['sí', 'no', 'sí'] })
  })
})

describe('tabla editable', () => {
  it('omite filas vacías en medio y avisa; ignora las del final', () => {
    const r = prepare(ds({ mode: 'tabla', table: rows({ value: '1' }, { value: '' }, { value: '3' }, { value: '' }) }), 'discreta', ',')
    expect(r.data).toEqual({ type: 'raw', values: [1, 3], weights: null })
    expect(r.warnings).toEqual(['Se omitió 1 fila vacía.'])
  })
  it('con pesos', () => {
    const r = prepare(ds({ mode: 'tabla', table: rows({ value: '4', weight: '2' }, { value: '3', weight: '3' }) }), 'discreta', ',')
    expect(r.data).toEqual({ type: 'raw', values: [4, 3], weights: [2, 3] })
  })
  it('pesos incompletos o negativos', () => {
    const r = prepare(ds({ mode: 'tabla', table: rows({ value: '4', weight: '2' }, { value: '3' }, { value: '1', weight: '-1' }) }), 'discreta', ',')
    expect(r.data).toBeNull()
    expect(r.errors).toHaveLength(2)
    expect(r.errors[0]).toMatch(/Falta el peso en 1 fila/)
  })
})

describe('tabla de frecuencias', () => {
  it('expande valores cuantitativos', () => {
    const r = prepare(ds({ mode: 'frecuencias', freq: rows({ value: '1', freq: '2' }, { value: '5', freq: '1' }) }), 'discreta', ',')
    expect(r.data).toEqual({ type: 'raw', values: [1, 1, 5], weights: null })
  })
  it('expande categorías', () => {
    const r = prepare(ds({ mode: 'frecuencias', freq: rows({ value: 'A', freq: '1' }, { value: 'B', freq: '2' }) }), 'nominal', ',')
    expect(r.data).toEqual({ type: 'categorical', categories: ['A', 'B', 'B'] })
  })
  it('frecuencias inválidas y filas sin valor', () => {
    const r = prepare(ds({ mode: 'frecuencias', freq: rows({ value: '1', freq: '2,5' }, { value: '', freq: '3' }) }), 'discreta', ',')
    expect(r.errors.join(' ')).toMatch(/sin valor/)
    expect(r.errors.join(' ')).toMatch(/entero/)
  })
  it('límite de tamaño', () => {
    const r = prepare(ds({ mode: 'frecuencias', freq: rows({ value: '1', freq: '2000000' }) }), 'discreta', ',')
    expect(r.errors[0]).toMatch(/demasiado grande/)
  })
})

describe('datos importados', () => {
  it('avisa las celdas vacías omitidas al importar', () => {
    const r = prepare(ds({ mode: 'tabla', table: rows({ value: '1' }), source: { file: 'a.xlsx', sheet: 'Hoja1', column: 'Nota (B)', omitted: 2 } }), 'discreta', ',')
    expect(r.warnings).toEqual(['Al importar se omitieron 2 celdas vacías de la columna "Nota (B)".'])
  })
})

describe('datos agrupados', () => {
  const classes = rows({ lower: '10', upper: '20', freq: '3' }, { lower: '20', upper: '30', freq: '5' })
  it('válidos', () => {
    const r = prepare(ds({ mode: 'agrupados', classes }), 'continua', ',')
    expect(r.data).toEqual({ type: 'grouped', classes: [{ lower: 10, upper: 20, freq: 3 }, { lower: 20, upper: 30, freq: 5 }] })
  })
  it('traslape informado por el motor', () => {
    const r = prepare(ds({ mode: 'agrupados', classes: rows({ lower: '0', upper: '10', freq: '1' }, { lower: '5', upper: '15', freq: '1' }) }), 'continua', ',')
    expect(r.errors[0]).toMatch(/se traslapan/)
  })
  it('campos vacíos', () => {
    expect(prepare(ds({ mode: 'agrupados', classes: rows({ lower: '0', freq: '1' }) }), 'continua', ',').errors[0]).toMatch(/fila 1/)
  })
  it('no aplica a cualitativas', () => {
    expect(prepare(ds({ mode: 'agrupados', classes }), 'nominal', ',').errors[0]).toMatch(/solo aplican a variables cuantitativas/)
  })
  it('siempre se detecta como continua', () => {
    expect(detectDatasetKind(ds({ mode: 'agrupados', classes }), ',')).toBe('continua')
  })
})
