/**
 * Las fuentes estándar de jsPDF solo tienen los caracteres de Windows-1252 (tildes, ñ, «», … sí;
 * símbolos matemáticos no). Se reemplazan por texto equivalente y lo demás por "?".
 */
const REPLACEMENTS: [RegExp, string][] = [
  [/x̄/g, 'media'], [/−/g, '-'], [/≤/g, '<='], [/≥/g, '>='], [/√/g, 'raíz '], [/Σ/g, 'Suma '],
  [/σ/g, 'sigma'], [/ⁿ/g, 'n'], [/₁/g, '1'], [/₂/g, '2'], [/ₙ/g, 'n'], [/⁴/g, '^4'],
]
// Caracteres de Windows-1252 por encima de U+00FF que sí están en la fuente.
const CP1252_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ'

export function pdfText(s: string): string {
  const replaced = REPLACEMENTS.reduce((acc, [re, to]) => acc.replace(re, to), s)
  return [...replaced].map((ch) => (ch.charCodeAt(0) <= 0xff || CP1252_EXTRA.includes(ch) ? ch : '?')).join('')
}
