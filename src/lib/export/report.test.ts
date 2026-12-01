import { describe, expect, it } from 'vitest'
import { buildReport, type ReportInput } from './report'
import { pdfText } from './pdfText'

const fmt = (n: number) => new Intl.NumberFormat('es-CO', { maximumFractionDigits: 4 }).format(n)
const pct = (r: number) => `${fmt(r * 100)} %`
const base: Omit<ReportInput, 'data' | 'kind' | 'kindLabel'> = { title: 'Prueba', varianceKind: 'population', order: [], fmt, pct }
const value = (r: ReturnType<typeof buildReport>, label: string) => r.rows.find((x) => x.label === label)

describe('buildReport', () => {
  it('cuantitativa: números reales para Excel y texto formateado para PDF', () => {
    const r = buildReport({ ...base, kind: 'discreta', kindLabel: 'Cuantitativa discreta', data: { type: 'raw', values: [2, 4, 4, 4, 5, 5, 7, 9], weights: null } })
    expect(r.subtitle).toBe('Variable cuantitativa discreta · 8 datos')
    expect(value(r, 'Media')).toEqual({ section: 'Tendencia central', label: 'Media', value: 5, display: '5' })
    expect(value(r, 'Varianza poblacional')?.value).toBe(4)
    expect(value(r, 'Coeficiente de variación (%)')?.value).toBe(40)
    expect(value(r, 'Media ponderada')).toBeUndefined()
    expect(r.table.headers[0]).toBe('Valor')
    expect(r.table.rows[0]).toEqual(['2', 1, 0.125, 12.5, 1, 12.5])
    expect(r.charts.map((c) => c.title)).toEqual(['Histograma', 'Diagrama de caja', 'Ojiva (frecuencia acumulada)'])
    expect(r.data).toHaveLength(8)
  })
  it('con pesos incluye la media ponderada', () => {
    const r = buildReport({ ...base, kind: 'discreta', kindLabel: 'x', data: { type: 'raw', values: [4, 3, 5], weights: [2, 3, 5] } })
    expect(value(r, 'Media ponderada')?.value).toBeCloseTo(4.2, 12)
  })
  it('agrupados', () => {
    const classes = [{ lower: 10, upper: 20, freq: 3 }, { lower: 20, upper: 30, freq: 5 }]
    const r = buildReport({ ...base, kind: 'continua', kindLabel: 'x', data: { type: 'grouped', classes } })
    expect(r.table.headers).toEqual(['Clase', 'Marca de clase', 'f', 'fr', '%', 'F', '% acumulado'])
    expect(r.table.rows[1][0]).toBe('[20 ; 30]')
    expect(r.charts).toHaveLength(3)
  })
  it('cualitativa con orden ordinal', () => {
    const r = buildReport({ ...base, kind: 'ordinal', kindLabel: 'x', order: ['Bajo', 'Alto'], data: { type: 'categorical', categories: ['Alto', 'Bajo', 'Alto'] } })
    expect(r.table.rows.map((x) => x[0])).toEqual(['Bajo', 'Alto'])
    expect(value(r, 'Moda')?.value).toBe('Alto')
    expect(r.charts.map((c) => c.title)).toEqual(['Diagrama de barras', 'Diagrama circular', 'Diagrama de Pareto'])
  })
})

describe('pdfText', () => {
  it('reemplaza símbolos que las fuentes del PDF no tienen', () => {
    expect(pdfText('x̄ − 3 ≤ σ = √2 «ok» Bogotá…')).toBe('media - 3 <= sigma = raíz 2 «ok» Bogotá…')
    expect(pdfText('emoji ⚠ fuera')).toBe('emoji ? fuera')
  })
})
