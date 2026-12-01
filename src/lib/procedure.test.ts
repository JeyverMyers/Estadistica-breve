import { describe, expect, it } from 'vitest'
import { groupedProcedures, listTerms, modeShareProcedure, quantileProcedure, rawProcedures } from './procedure'
import { describe as summarize } from './stats/descriptive'
import { describeGrouped } from './stats/grouped'

const fmt = (n: number) => new Intl.NumberFormat('es-CO', { maximumFractionDigits: 4 }).format(n)
const BASE = [2, 4, 4, 4, 5, 5, 7, 9]

describe('listTerms', () => {
  it('abrevia listas largas', () => {
    expect(listTerms([1, 2, 3], String)).toBe('1 + 2 + 3')
    expect(listTerms([1, 2, 3, 4, 5, 6, 7], String)).toBe('1 + 2 + 3 + 4 + … + 7')
  })
})

describe('procedimientos de datos sin agrupar', () => {
  const p = rawProcedures(BASE, summarize(BASE, 'population'), 'population', fmt, { p: 90, weights: null, weightedMean: null })
  it('media: suma sustituida y resultado', () => {
    expect(p.mean.steps[0]).toBe('Suma todos los datos: Σx = 2 + 4 + 4 + 4 + … + 9 = 40.')
    expect(p.mean.result).toBe('x̄ = 5')
  })
  it('mediana con n par', () => {
    expect(p.median.steps[1]).toContain('posiciones 4 y 5: (4 + 5) / 2')
    expect(p.median.result).toBe('Me = 4,5')
  })
  it('varianza poblacional con Σ(x − x̄)² = 32', () => {
    expect(p.variance.formula).toBe('σ² = Σ(x − x̄)² / (n)')
    expect(p.variance.steps[1]).toContain('= 32.')
    expect(p.variance.result).toBe('σ² = 4')
    expect(p.stdDev.result).toBe('σ = 2')
  })
  it('moda', () => {
    expect(p.mode.steps[1]).toBe('4 aparece 3 veces, más que cualquier otro valor.')
  })
  it('atípicos con sus límites', () => {
    expect(p.outliers.steps[2]).toContain('= 7,75')
    expect(p.outliers.result).toBe('Atípicos: 9')
  })
  it('cuartil por interpolación', () => {
    const q = quantileProcedure(BASE, 0.75, 'Cuartil 3', 'Q3', fmt)
    expect(q.steps[1]).toBe('Posición = (n − 1) · p + 1 = (8 − 1) · 0,75 + 1 = 6,25.')
    expect(q.steps[2]).toBe('Está entre el dato 6 (5) y el 7 (7): Q3 = 5 + 0,25 · (7 − 5).')
    expect(q.result).toBe('Q3 = 5,5')
  })
  it('mediana con n impar y media ponderada', () => {
    const xs = [4, 3, 5]
    const r = rawProcedures(xs, summarize(xs, 'sample'), 'sample', fmt, { p: 50, weights: [2, 3, 5], weightedMean: 4.2 })
    expect(r.median.steps[1]).toContain('impar')
    expect(r.weightedMean.steps[0]).toContain('= 42.')
    expect(r.variance.formula).toBe('s² = Σ(x − x̄)² / (n − 1)')
  })
  it('un dato: sin varianza ni forma', () => {
    const r = rawProcedures([7], summarize([7], 'sample'), 'sample', fmt, { p: 50, weights: null, weightedMean: null })
    expect(r.variance).toBeUndefined()
    expect(r.skewness).toBeUndefined()
    expect(r.mean.result).toBe('x̄ = 7')
  })
  it('negativos entre paréntesis', () => {
    const xs = [-2, 3]
    expect(rawProcedures(xs, summarize(xs, 'sample'), 'sample', fmt, { p: 50, weights: null, weightedMean: null }).mean.steps[0]).toContain('(-2) + 3')
  })
})

describe('procedimientos de datos agrupados', () => {
  const cs = [{ lower: 10, upper: 20, freq: 3 }, { lower: 20, upper: 30, freq: 5 }, { lower: 30, upper: 40, freq: 8 }, { lower: 40, upper: 50, freq: 4 }]
  const s = describeGrouped(cs, 'population')
  const p = groupedProcedures(cs, s, 'population', fmt, 90, 46)
  it('media con marcas', () => {
    expect(p.mean.steps[0]).toBe('Σ(f · m) = 3 · 15 + 5 · 25 + 8 · 35 + 4 · 45 = 630.')
    expect(p.mean.result).toBe('x̄ = 31,5')
  })
  it('mediana interpolada', () => {
    expect(p.median.steps[1]).toBe('L = 30 (límite inferior), F = 8 (frecuencia acumulada anterior), f = 8, A = 10 (amplitud).')
    expect(p.median.result).toBe('Me = 32,5')
  })
  it('moda con d1 y d2', () => {
    expect(p.mode.steps[1]).toContain('= 3 (con la clase anterior)')
    expect(p.mode.steps[1]).toContain('= 4 (con la siguiente)')
  })
  it('varianza', () => {
    expect(p.variance.steps[1]).toContain('= 1.855.')
  })
})

describe('cualitativos', () => {
  it('frecuencia relativa de la moda', () => {
    expect(modeShareProcedure('Bus', 12, 28, fmt).steps[1]).toBe('fr = 12 / 28 = 0,4286.')
  })
})
