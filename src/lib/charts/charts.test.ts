import { describe, expect, it } from 'vitest'
import { dotPlotPoints, foldCategories, ogivePoints, polygonPoints } from './series'
import { stemAndLeaf, stemLeafText } from './stemLeaf'

const CLASSES = [
  { lower: 10, upper: 20, freq: 3 },
  { lower: 20, upper: 30, freq: 5 },
  { lower: 30, upper: 40, freq: 2 },
]

describe('series de gráficos', () => {
  it('polígono cerrado en cero', () => {
    expect(polygonPoints(CLASSES)).toEqual([
      { x: 5, y: 0 }, { x: 15, y: 3 }, { x: 25, y: 5 }, { x: 35, y: 2 }, { x: 45, y: 0 },
    ])
  })
  it('ojiva acumulada desde el primer límite', () => {
    expect(ogivePoints(CLASSES)).toEqual([{ x: 10, y: 0 }, { x: 20, y: 3 }, { x: 30, y: 8 }, { x: 40, y: 10 }])
  })
  it('vacíos', () => {
    expect(polygonPoints([])).toEqual([])
    expect(ogivePoints([])).toEqual([])
  })
  it('diagrama de puntos apila repetidos', () => {
    expect(dotPlotPoints([4, 2, 4, 4])).toEqual([{ x: 2, y: 1 }, { x: 4, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 3 }])
  })
  it('torta: agrupa el resto en "Otros"', () => {
    const rows = ['a', 'b', 'c', 'd'].map((v, i) => ({ value: v, abs: 4 - i, rel: (4 - i) / 10, cumAbs: 0, cumRel: 0 }))
    const folded = foldCategories(rows, 3)
    expect(folded.map((r) => [r.label, r.abs])).toEqual([['a', 4], ['b', 3], ['Otros', 3]])
    expect(folded[2].rel).toBeCloseTo(0.3, 12)
    expect(foldCategories(rows, 8)).toHaveLength(4)
  })
})

describe('tallo y hojas', () => {
  it('enteros de dos cifras: tallo = decenas', () => {
    const sl = stemAndLeaf([12, 15, 21, 23, 23, 38])
    expect(sl.leafUnit).toBe(1)
    expect(sl.rows).toEqual([{ stem: '1', leaves: [2, 5] }, { stem: '2', leaves: [1, 3, 3] }, { stem: '3', leaves: [8] }])
  })
  it('incluye tallos vacíos intermedios', () => {
    expect(stemAndLeaf([11, 42]).rows.map((r) => r.stem)).toEqual(['1', '2', '3', '4'])
  })
  it('decimales: hoja de 0,1', () => {
    const sl = stemAndLeaf([3.2, 4.5, 3.8, 2.9])
    expect(sl.leafUnit).toBe(0.1)
    expect(sl.rows).toEqual([{ stem: '2', leaves: [9] }, { stem: '3', leaves: [2, 8] }, { stem: '4', leaves: [5] }])
  })
  it('un dígito', () => {
    const sl = stemAndLeaf([2, 4, 4, 9])
    expect(sl.rows.length).toBeGreaterThan(0)
    expect(sl.rows.flatMap((r) => r.leaves)).toHaveLength(4)
  })
  it('negativos en tallos -0, -1 ordenados', () => {
    const sl = stemAndLeaf([-12, -3, 4, 15])
    expect(sl.rows.map((r) => r.stem)).toEqual(['-1', '-0', '0', '1'])
    expect(sl.rows[0].leaves).toEqual([2])
    expect(sl.rows[1].leaves).toEqual([3])
  })
  it('rango grande sube la unidad de la hoja', () => {
    const sl = stemAndLeaf([1, 5000])
    expect(sl.rows.length).toBeLessThanOrEqual(25)
  })
  it('todos iguales', () => {
    expect(stemAndLeaf([7, 7, 7]).rows.flatMap((r) => r.leaves)).toHaveLength(3)
  })
  it('vacío', () => {
    expect(() => stemAndLeaf([])).toThrow('No hay datos')
  })
  it('texto alineado con la unidad', () => {
    expect(stemLeafText(stemAndLeaf([12, 15, 21]), String)).toBe('1 | 2 5\n2 | 1\n\nUnidad de la hoja: 1')
  })
})
