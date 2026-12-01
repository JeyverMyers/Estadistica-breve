import { describe, expect, it } from 'vitest'
import { buildTable, fixNumericToken, type OcrWord } from './extract'
import { grayscaleContrast, targetSize } from './preprocess'

const w = (text: string, line: number, confidence = 95): OcrWord => ({ text, line, confidence })

describe('fixNumericToken', () => {
  it.each([['4O', '40'], ['l2', '12'], ['3,S', '3,5'], ['(12)', '12'], ['1O.5', '10.5']])('"%s" → "%s"', (raw, fixed) => {
    expect(fixNumericToken(raw)).toEqual({ text: fixed, changed: true })
  })
  it('no toca números limpios ni palabras', () => {
    expect(fixNumericToken('12,5')).toEqual({ text: '12,5', changed: false })
    expect(fixNumericToken('Bus')).toEqual({ text: 'Bus', changed: false })
    expect(fixNumericToken('Sol')).toEqual({ text: 'Sol', changed: false })
    expect(fixNumericToken('Bogotá')).toEqual({ text: 'Bogotá', changed: false })
  })
})

describe('buildTable', () => {
  it('lista de números en varias líneas y con encabezado ignorado', () => {
    const t = buildTable([w('Notas', 0), w('3,5', 1), w('4', 1), w('2,8', 2), w('5', 3)])
    expect(t.layout).toBe('lista')
    expect(t.rows.map((r) => r[0].text)).toEqual(['3,5', '4', '2,8', '5'])
    expect(t.ignoredLines).toEqual(['Notas'])
  })
  it('marca valores dudosos por baja confianza o por corrección', () => {
    const t = buildTable([w('12', 0, 95), w('l5', 1, 92), w('18', 2, 40)])
    expect(t.rows.map((r) => r[0].doubtful)).toEqual([false, true, true])
    expect(t.rows[1][0].text).toBe('15')
  })
  it('detecta tabla de frecuencias (valor + conteo por línea)', () => {
    const t = buildTable([w('Valor', 0), w('Frecuencia', 0), w('1', 1), w('4', 1), w('2', 2), w('7', 2), w('3', 3), w('2', 3)])
    expect(t.layout).toBe('frecuencias')
    expect(t.rows.map((r) => r.map((c) => c.text))).toEqual([['1', '4'], ['2', '7'], ['3', '2']])
  })
  it('categorías con conteo también son frecuencias', () => {
    const t = buildTable([w('Bus', 0), w('12', 0), w('Carro', 1), w('8', 1)])
    expect(t.layout).toBe('frecuencias')
  })
  it('texto sin números se conserva (variable cualitativa)', () => {
    const t = buildTable([w('Bus', 0), w('Carro', 1), w('Bus', 2)])
    expect(t.rows.map((r) => r[0].text)).toEqual(['Bus', 'Carro', 'Bus'])
    expect(t.ignoredLines).toEqual([])
  })
  it('descarta signos sueltos y calcula la confianza media', () => {
    const t = buildTable([w('10', 0, 80), w(';', 0, 30), w('20', 0, 60)])
    expect(t.rows).toHaveLength(2)
    expect(t.meanConfidence).toBe(70)
  })
  it('vacío', () => {
    expect(buildTable([])).toEqual({ rows: [], layout: 'lista', ignoredLines: [], meanConfidence: 0 })
  })
})

describe('preprocesado', () => {
  it('pasa a gris y estira el contraste hasta 0–255', () => {
    const px = new Uint8ClampedArray(400)
    for (let i = 0; i < 100; i++) px.set(i < 50 ? [100, 100, 100, 255] : [150, 150, 150, 255], i * 4)
    const out = grayscaleContrast(px)
    expect([out[0], out[1], out[2], out[3]]).toEqual([0, 0, 0, 255])
    expect(out[99 * 4]).toBe(255)
  })
  it('imagen de un solo tono no se rompe', () => {
    const out = grayscaleContrast(new Uint8ClampedArray([80, 80, 80, 255, 80, 80, 80, 255]))
    expect(out[0]).toBe(80)
  })
  it('amplía capturas pequeñas y reduce fotos enormes', () => {
    expect(targetSize(600, 300)).toEqual({ width: 1200, height: 600 })
    expect(targetSize(200, 100)).toEqual({ width: 600, height: 300 })
    expect(targetSize(4800, 3600)).toEqual({ width: 2400, height: 1800 })
    expect(targetSize(1600, 900)).toEqual({ width: 1600, height: 900 })
  })
})
