import { describe, expect, it } from 'vitest'
import { categoricalSummary, quantitativeSummary } from './summary'

const fmt = (n: number) => String(n).replace('.', ',')
const pct = (r: number) => `${(r * 100).toFixed(2).replace('.', ',')} %`

describe('resumen cuantitativo', () => {
  it('datos sesgados con atípico recomiendan la mediana', () => {
    const lines = quantitativeSummary({ n: 8, mean: 5, median: 4.5, skewness: 0.82, coefficientOfVariation: 0.43, outlierCount: 1 }, fmt)
    expect(lines[0]).toBe('Se analizaron 8 datos. El promedio es 5 y la mitad de los datos está por debajo de 4,5.')
    expect(lines.join(' ')).toMatch(/derecha/)
    expect(lines.join(' ')).toMatch(/1 valor atípico/)
    expect(lines.at(-1)).toMatch(/mediana es más representativa/)
  })
  it('un solo dato', () => {
    const lines = quantitativeSummary({ n: 1, mean: 3, median: 3, skewness: null, coefficientOfVariation: null, outlierCount: 0 }, fmt)
    expect(lines).toHaveLength(2)
    expect(lines[1]).toMatch(/un solo dato/)
  })
})

describe('resumen cualitativo', () => {
  it('una moda', () => {
    expect(categoricalSummary(28, 4, ['Bus'], 12 / 28, fmt, pct)[1]).toMatch(/«Bus», con el 42,86 %/)
  })
  it('varias modas y sin moda', () => {
    expect(categoricalSummary(4, 3, ['A', 'B'], 0.5, fmt, pct)[1]).toMatch(/«A» y «B»/)
    expect(categoricalSummary(3, 3, [], 0, fmt, pct)[1]).toMatch(/no hay moda/)
  })
})
