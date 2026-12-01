/**
 * Convierte las palabras reconocidas por el OCR en filas de una tabla para que el
 * usuario las revise. Corrige confusiones típicas en números y marca lo dudoso.
 */

export interface OcrWord { text: string; confidence: number; line: number }
export interface OcrCell { text: string; confidence: number; doubtful: boolean }
export interface OcrTable { rows: OcrCell[][]; layout: 'lista' | 'frecuencias'; ignoredLines: string[]; meanConfidence: number }

/** Por debajo de esta confianza (0–100) el valor se marca para revisar. */
export const LOW_CONFIDENCE = 75
/** Confianza promedio por debajo de la cual la imagen se considera ilegible. */
export const UNREADABLE_CONFIDENCE = 40

// Letras que el OCR suele confundir con dígitos dentro de un número.
const DIGIT_LOOKALIKES: Record<string, string> = { O: '0', o: '0', D: '0', Q: '0', l: '1', I: '1', '|': '1', i: '1', Z: '2', z: '2', S: '5', s: '5', B: '8', g: '9' }

/**
 * Si el token es un número con letras parecidas a dígitos ("4O", "l2", "3,S"), las reemplaza.
 * Solo actúa si todos los caracteres son dígitos, separadores o "parecidos" y hay al menos un dígito real.
 */
export function fixNumericToken(raw: string): { text: string; changed: boolean } {
  const original = raw.trim()
  const t = original.replace(/^[([{"'«]+|[)\]}"'»:]+$/g, '')
  const numberLike = /\d/.test(t) && [...t].every((ch) => /[\d.,-]/.test(ch) || ch in DIGIT_LOOKALIKES)
  const fixed = numberLike ? [...t].map((ch) => DIGIT_LOOKALIKES[ch] ?? ch).join('') : t
  return { text: fixed, changed: fixed !== original }
}

const isNumeric = (s: string) => /^-?\d+([.,]\d+)*$/.test(s)
const isCount = (s: string) => /^\d+$/.test(s)

/** Proporción mínima de líneas numéricas para tratar las líneas de solo texto como encabezados. */
const NUMERIC_LINES_RATIO = 0.6
/** Proporción mínima de líneas "valor + conteo" para sugerir tabla de frecuencias. */
const FREQ_LINES_RATIO = 0.7

export function buildTable(words: readonly OcrWord[]): OcrTable {
  const byLine = new Map<number, OcrCell[]>()
  for (const w of words) {
    const { text, changed } = fixNumericToken(w.text)
    if (!text || /^[;,.:\-–—_]+$/.test(text)) continue
    const cell = { text, confidence: w.confidence, doubtful: changed || w.confidence < LOW_CONFIDENCE }
    byLine.set(w.line, [...(byLine.get(w.line) ?? []), cell])
  }
  const lines = [...byLine.entries()].sort(([a], [b]) => a - b).map(([, cells]) => cells)
  const hasNumber = (l: OcrCell[]) => l.some((c) => isNumeric(c.text))
  const mostlyNumeric = lines.length > 0 && lines.filter(hasNumber).length / lines.length >= NUMERIC_LINES_RATIO
  const kept = mostlyNumeric ? lines.filter(hasNumber) : lines
  const ignoredLines = mostlyNumeric ? lines.filter((l) => !hasNumber(l)).map((l) => l.map((c) => c.text).join(' ')) : []

  const pairs = kept.filter((l) => l.length === 2 && isCount(l[1].text))
  const layout = kept.length > 1 && pairs.length / kept.length >= FREQ_LINES_RATIO ? 'frecuencias' : 'lista'
  const rows = layout === 'frecuencias' ? kept.map((l) => l.slice(0, 2)) : kept.flat().map((c) => [c])
  const all = kept.flat()
  const meanConfidence = all.length ? all.reduce((s, c) => s + c.confidence, 0) / all.length : 0
  return { rows, layout, ignoredLines, meanConfidence }
}
