import { describe, expect, it } from 'vitest'
import { formatNumber } from './format'

describe('formatNumber', () => {
  it('usa coma decimal y punto de miles en es-CO', () => {
    expect(formatNumber(1234.5, ',')).toBe('1.234,5')
  })
  it('usa punto decimal cuando se elige', () => {
    expect(formatNumber(1234.5, '.')).toBe('1,234.5')
  })
  it('muestra guion para valores no finitos', () => {
    expect(formatNumber(NaN, ',')).toBe('—')
  })
})
