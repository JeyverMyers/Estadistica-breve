import { describe as suite, expect, it } from 'vitest'
import { frequencyTable, paretoRows } from './qualitative'
import { centerRecommendation, interpretCV, interpretKurtosis, interpretSkewness } from './interpret'

const COLORS = ['rojo', 'azul', 'rojo', 'verde', 'rojo', 'azul']

suite('tabla de frecuencias cualitativa', () => {
  const t = frequencyTable(COLORS)
  it('frecuencias absolutas, relativas y acumuladas en orden de aparición', () => {
    expect(t.rows.map((r) => [r.value, r.abs, r.cumAbs])).toEqual([['rojo', 3, 3], ['azul', 2, 5], ['verde', 1, 6]])
    expect(t.rows[0].rel).toBe(0.5)
    expect(t.rows.at(-1)!.cumRel).toBe(1)
  })
  it('moda', () => {
    expect(t.modes).toEqual(['rojo'])
  })
  it('orden ordinal con categorías sin datos', () => {
    const o = frequencyTable(['medio', 'alto', 'medio'], ['bajo', 'medio', 'alto'])
    expect(o.rows.map((r) => [r.value, r.abs])).toEqual([['bajo', 0], ['medio', 2], ['alto', 1]])
  })
  it('números discretos se ordenan de menor a mayor', () => {
    expect(frequencyTable([3, 1, 2, 1]).rows.map((r) => r.value)).toEqual([1, 2, 3])
  })
  it('vacío lanza error', () => {
    expect(() => frequencyTable([])).toThrow('No hay datos')
  })
  it('Pareto ordena de mayor a menor y recalcula acumulados', () => {
    const p = paretoRows(frequencyTable(['b', 'a', 'a', 'c', 'a', 'b']).rows)
    expect(p.map((r) => [r.value, r.cumAbs])).toEqual([['a', 3], ['b', 5], ['c', 6]])
    expect(p.at(-1)!.cumRel).toBe(1)
  })
})

suite('interpretación', () => {
  it('asimetría', () => {
    expect(interpretSkewness(0.1)).toMatch(/simétrica/)
    expect(interpretSkewness(1.2)).toMatch(/derecha/)
    expect(interpretSkewness(-0.9)).toMatch(/izquierda/)
    expect(interpretSkewness(null)).toMatch(/No se puede/)
  })
  it('curtosis', () => {
    expect(interpretKurtosis(0)).toMatch(/Mesocúrtica/)
    expect(interpretKurtosis(2)).toMatch(/Leptocúrtica/)
    expect(interpretKurtosis(-1)).toMatch(/Platicúrtica/)
  })
  it('coeficiente de variación', () => {
    expect(interpretCV(0.1)).toMatch(/baja/)
    expect(interpretCV(0.5)).toMatch(/alta/)
  })
  it('recomienda la mediana si hay sesgo o atípicos', () => {
    expect(centerRecommendation(1, 0)).toMatch(/mediana/)
    expect(centerRecommendation(0.1, 2)).toMatch(/mediana/)
    expect(centerRecommendation(0.1, 0)).toMatch(/media es una buena/)
  })
})
