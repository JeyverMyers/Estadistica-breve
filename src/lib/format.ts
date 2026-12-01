export type DecimalSeparator = ',' | '.'

/** Formatea un número respetando el separador decimal elegido por el usuario. */
export function formatNumber(n: number, decimal: DecimalSeparator, maxDigits = 4): string {
  if (!Number.isFinite(n)) return '—'
  return new Intl.NumberFormat(decimal === ',' ? 'es-CO' : 'en-US', { maximumFractionDigits: maxDigits }).format(n)
}
