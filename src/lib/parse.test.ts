import { describe, expect, it } from 'vitest'
import { detectKind, parseNumber, splitList } from './parse'

describe('parseNumber', () => {
  it.each([
    ['3,5', 3.5], ['-2,25', -2.25], ['1.234,5', 1234.5], ['2.500', 2500], ['2.5', 2.5],
    ['1,234.5', 1234.5], [' 7 ', 7], ['+4', 4], ['1 000', 1000], [',5', 0.5], ['1e3', 1000],
  ])('con coma decimal: "%s" → %d', (raw, n) => {
    expect(parseNumber(raw, ',')).toBe(n)
  })
  it.each([['3.5', 3.5], ['1,234.5', 1234.5], ['2,500', 2500], ['2,5', 2.5], ['1.234,5', 1234.5]])(
    'con punto decimal: "%s" → %d', (raw, n) => {
      expect(parseNumber(raw, '.')).toBe(n)
    })
  it.each(['', 'abc', '12a', '1,2,3,4,5', '--3', '3-', '.'])('"%s" no es número', (raw) => {
    expect(parseNumber(raw, ',')).toBeNull()
  })
})

describe('splitList', () => {
  it('con coma decimal separa por espacios, saltos, punto y coma y ", "', () => {
    expect(splitList('1,5 2,5\n3;4\t5, 6', ',')).toEqual(['1,5', '2,5', '3', '4', '5', '6'])
  })
  it('con punto decimal la coma también separa', () => {
    expect(splitList('1.5,2.5, 3', '.')).toEqual(['1.5', '2.5', '3'])
  })
  it('ignora vacíos', () => {
    expect(splitList('  \n\n ', ',')).toEqual([])
  })
})

describe('detectKind', () => {
  it('enteros → discreta; decimales → continua; texto → nominal', () => {
    expect(detectKind(['1', '2', '3'], ',')).toBe('discreta')
    expect(detectKind(['1,5', '2'], ',')).toBe('continua')
    expect(detectKind(['rojo', 'azul', '3'], ',')).toBe('nominal')
  })
  it('si casi todo es numérico se toma como cuantitativa (los errores se reportan después)', () => {
    expect(detectKind(['1', '2', '3', '4', 'x'], ',')).toBe('discreta')
  })
  it('vacío → nominal', () => {
    expect(detectKind([], ',')).toBe('nominal')
  })
})
