import { describe as suite, expect, it } from 'vitest'
import {
  coefficientOfVariation, describe, geometricMean, harmonicMean, kurtosis, mean, meanAbsoluteDeviation,
  median, modesOf, outliers, quantile, skewness, standardError, stdDev, variance, weightedMean,
} from './descriptive'

const BASE = [2, 4, 4, 4, 5, 5, 7, 9]

suite('caso de referencia [2, 4, 4, 4, 5, 5, 7, 9]', () => {
  const s = describe(BASE, 'population')
  it('media 5, mediana 4,5, moda 4', () => {
    expect(s.mean).toBe(5)
    expect(s.median).toBe(4.5)
    expect(s.modes).toEqual([4])
  })
  it('varianza poblacional 4 y desviación poblacional 2', () => {
    expect(s.variance).toBe(4)
    expect(s.stdDev).toBe(2)
  })
  it('varianza muestral 32/7', () => {
    expect(variance(BASE, 'sample')).toBeCloseTo(32 / 7, 12)
  })
  it('n, suma, mínimo, máximo, rango', () => {
    expect([s.n, s.sum, s.min, s.max, s.range]).toEqual([8, 40, 2, 9, 7])
  })
  it('cuartiles como CUARTIL.INC: 4; 4,5; 5,5 y RIC 1,5', () => {
    expect(s.quartiles).toEqual([4, 4.5, 5.5])
    expect(s.iqr).toBe(1.5)
  })
  it('CV poblacional 0,4 y error estándar s/√n', () => {
    expect(s.coefficientOfVariation).toBeCloseTo(0.4, 12)
    expect(s.standardError).toBeCloseTo(Math.sqrt(32 / 7) / Math.sqrt(8), 12)
  })
  it('atípicos: 9 queda fuera de [1,75; 7,75]', () => {
    expect(s.outliers).toEqual({ lowerFence: 1.75, upperFence: 7.75, values: [9] })
  })
})

// Valores esperados tomados de los ejemplos de la documentación oficial de Excel.
suite('coincide con Excel', () => {
  const strength = [1345, 1301, 1368, 1322, 1310, 1370, 1318, 1350, 1303, 1299]
  const d = [3, 4, 5, 2, 3, 4, 5, 6, 4, 7]
  const g = [4, 5, 8, 7, 11, 4, 3]

  it('DESVEST.M y DESVEST.P', () => {
    expect(stdDev(strength, 'sample')).toBeCloseTo(27.46391572, 7)
    expect(stdDev(strength, 'population')).toBeCloseTo(26.05455814, 7)
  })
  it('PROMEDIO y MEDIANA', () => {
    expect(mean([10, 7, 9, 27, 2])).toBe(11)
    expect(median([1, 2, 3, 4, 5, 6])).toBe(3.5)
    expect(median([1, 2, 3, 4, 5])).toBe(3)
  })
  it('MODA', () => {
    expect(modesOf([5.6, 4, 4, 3, 2, 4])).toEqual([4])
  })
  it('CUARTIL.INC y PERCENTIL.INC', () => {
    expect(quantile([1, 2, 4, 7, 8, 9, 10, 12], 0.25)).toBe(3.5)
    expect(quantile([1, 3, 2, 4], 0.3)).toBeCloseTo(1.9, 12)
  })
  it('COEFICIENTE.ASIMETRIA y CURTOSIS', () => {
    expect(skewness(d)).toBeCloseTo(0.359543071, 8)
    expect(kurtosis(d)).toBeCloseTo(-0.151799637, 8)
  })
  it('DESVPROM', () => {
    expect(meanAbsoluteDeviation([4, 5, 6, 7, 5, 4, 3])).toBeCloseTo(1.020408163, 8)
  })
  it('MEDIA.GEOM y MEDIA.ARMO', () => {
    expect(geometricMean(g)).toBeCloseTo(5.476986969, 8)
    expect(harmonicMean(g)).toBeCloseTo(5.028375962, 8)
  })
})

suite('moda', () => {
  it('bimodal devuelve ambas modas ordenadas', () => {
    expect(modesOf([3, 1, 1, 3, 2])).toEqual([1, 3])
  })
  it('sin moda cuando todos se repiten igual', () => {
    expect(modesOf([1, 2, 3])).toEqual([])
    expect(modesOf([1, 1, 2, 2])).toEqual([])
  })
  it('todos iguales: la moda es ese valor', () => {
    expect(modesOf([7, 7, 7])).toEqual([7])
  })
})

suite('media ponderada', () => {
  it('calcula Σxw / Σw', () => {
    expect(weightedMean([4, 3, 5], [2, 3, 5])).toBeCloseTo(4.2, 12)
  })
  it('valida longitudes y pesos', () => {
    expect(() => weightedMean([1, 2], [1])).toThrow(/distinta cantidad/)
    expect(() => weightedMean([1, 2], [1, -1])).toThrow(/mayores o iguales a 0/)
    expect(() => weightedMean([1, 2], [0, 0])).toThrow(/no puede ser 0/)
  })
})

suite('casos límite', () => {
  it('datos vacíos lanzan un error claro', () => {
    expect(() => describe([], 'sample')).toThrow('No hay datos para calcular.')
    expect(() => mean([])).toThrow('No hay datos para calcular.')
  })
  it('valores no numéricos se informan contados', () => {
    expect(() => mean([1, NaN, Infinity])).toThrow('Hay 2 valores que no son números válidos.')
  })
  it('un solo dato: lo que requiere más datos queda en null', () => {
    const s = describe([42], 'sample')
    expect([s.mean, s.median, s.min, s.max, s.range]).toEqual([42, 42, 42, 42, 0])
    expect(s.modes).toEqual([42])
    expect(s.variance).toBeNull()
    expect(s.standardError).toBeNull()
    expect(s.skewness).toBeNull()
    expect(s.kurtosis).toBeNull()
    expect(describe([42], 'population').variance).toBe(0)
  })
  it('todos los valores iguales: dispersión 0, forma indefinida', () => {
    const s = describe([5, 5, 5, 5, 5], 'sample')
    expect([s.variance, s.stdDev, s.coefficientOfVariation, s.iqr]).toEqual([0, 0, 0, 0])
    expect(s.skewness).toBeNull()
    expect(s.kurtosis).toBeNull()
    expect(s.outliers.values).toEqual([])
  })
  it('números negativos: sin medias geométrica/armónica, CV con |media|', () => {
    const xs = [-4, -2, 0, 3]
    expect(geometricMean(xs)).toBeNull()
    expect(harmonicMean(xs)).toBeNull()
    expect(mean(xs)).toBe(-0.75)
    expect(coefficientOfVariation(xs, 'sample')!).toBeGreaterThan(0)
  })
  it('CV es null si la media es 0', () => {
    expect(coefficientOfVariation([-1, 1], 'sample')).toBeNull()
  })
  it('percentil fuera de rango', () => {
    expect(() => quantile([1, 2], 1.5)).toThrow(/entre 0 y 100/)
  })
  it('error estándar con dos datos', () => {
    expect(standardError([1, 3])).toBeCloseTo(1, 12)
  })
  it('atípicos por ambos lados', () => {
    expect(outliers([-100, 1, 2, 3, 4, 5, 100]).values).toEqual([-100, 100])
  })
  it('100.000 datos (1…100000) en poco tiempo y con precisión', () => {
    const xs = Array.from({ length: 100_000 }, (_, i) => i + 1)
    const t = performance.now()
    const s = describe(xs, 'population')
    expect(performance.now() - t).toBeLessThan(1000)
    expect(s.mean).toBe(50000.5)
    expect(s.median).toBe(50000.5)
    expect(s.variance).toBeCloseTo((100_000 ** 2 - 1) / 12, 2)
    expect(s.skewness).toBeCloseTo(0, 10)
    expect(s.modes).toEqual([])
  })
})
