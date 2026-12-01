import { describe as suite, expect, it } from 'vitest'
import { describeGrouped, groupData, groupedModes, groupedQuantile, sturges, validateClasses } from './grouped'

// Ejemplo de libro: n = 20, marcas 15, 25, 35, 45.
const CLASSES = [
  { lower: 10, upper: 20, freq: 3 },
  { lower: 20, upper: 30, freq: 5 },
  { lower: 30, upper: 40, freq: 8 },
  { lower: 40, upper: 50, freq: 4 },
]

suite('datos agrupados', () => {
  const s = describeGrouped(CLASSES, 'population')
  it('media con marcas de clase: 630 / 20 = 31,5', () => {
    expect(s.n).toBe(20)
    expect(s.mean).toBe(31.5)
  })
  it('mediana interpolada: 30 + (10 − 8)/8 · 10 = 32,5', () => {
    expect(s.median).toBe(32.5)
  })
  it('moda interpolada: 30 + 3/(3+4) · 10', () => {
    expect(s.modes).toHaveLength(1)
    expect(s.modes[0]).toBeCloseTo(30 + 30 / 7, 12)
  })
  it('cuartiles interpolados: Q1 = 24, Q3 = 38,75', () => {
    expect(s.quartiles).toEqual([24, 32.5, 38.75])
    expect(s.iqr).toBe(14.75)
  })
  it('varianza poblacional 1855/20 y muestral 1855/19', () => {
    expect(s.variance).toBeCloseTo(92.75, 12)
    expect(describeGrouped(CLASSES, 'sample').variance).toBeCloseTo(1855 / 19, 12)
  })
  it('rango, mínimo y máximo usan los límites extremos', () => {
    expect([s.min, s.max, s.range]).toEqual([10, 50, 40])
  })
  it('acepta las clases desordenadas', () => {
    expect(describeGrouped([...CLASSES].reverse(), 'population').mean).toBe(31.5)
  })
  it('percentiles extremos', () => {
    expect(groupedQuantile(CLASSES, 0)).toBe(10)
    expect(groupedQuantile(CLASSES, 1)).toBe(50)
  })
  it('dos clases modales no contiguas → bimodal', () => {
    const cs = [{ lower: 0, upper: 10, freq: 5 }, { lower: 10, upper: 20, freq: 2 }, { lower: 20, upper: 30, freq: 5 }]
    expect(groupedModes(cs)).toHaveLength(2)
  })
  it('todas las clases con la misma frecuencia → sin moda', () => {
    expect(groupedModes([{ lower: 0, upper: 1, freq: 3 }, { lower: 1, upper: 2, freq: 3 }])).toEqual([])
  })
})

suite('validación de clases', () => {
  it.each([
    [[], /No hay intervalos/],
    [[{ lower: 5, upper: 5, freq: 1 }], /límite superior/],
    [[{ lower: 0, upper: 5, freq: -1 }], /negativa/],
    [[{ lower: 0, upper: 10, freq: 1 }, { lower: 5, upper: 15, freq: 1 }], /se traslapan/],
    [[{ lower: 0, upper: 10, freq: 0 }], /Todas las frecuencias son 0/],
    [[{ lower: 0, upper: NaN, freq: 1 }], /no son números/],
  ])('rechaza clases inválidas %#', (cs, msg) => {
    expect(() => validateClasses(cs)).toThrow(msg)
  })
})

suite('regla de Sturges y agrupación', () => {
  it('k = ⌈1 + 3,322 log10 n⌉', () => {
    expect(sturges(1)).toBe(1)
    expect(sturges(20)).toBe(6)
    expect(sturges(100)).toBe(8)
    expect(sturges(10_000)).toBe(15)
  })
  it('agrupa cubriendo todos los datos, el máximo en la última clase', () => {
    const xs = [1, 2, 2, 3, 4, 5, 6, 7, 8, 10]
    const cs = groupData(xs, 3)
    expect(cs.map((c) => c.freq)).toEqual([4, 3, 3])
    expect(cs[0].lower).toBe(1)
    expect(cs[2].upper).toBe(10)
  })
  it('datos constantes forman una sola clase con todos', () => {
    const cs = groupData([4, 4, 4], 2)
    expect(cs.reduce((s, c) => s + c.freq, 0)).toBe(3)
  })
  it('rechaza k no entero', () => {
    expect(() => groupData([1, 2], 1.5)).toThrow(/entero/)
  })
})
