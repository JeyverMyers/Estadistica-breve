/**
 * Colores de los gráficos. Paleta categórica validada (skill dataviz) contra las superficies
 * de la app: blanco en modo claro y slate-900 en oscuro. Se asigna en orden fijo, nunca cíclico.
 * En claro, aqua/amarillo/magenta quedan bajo 3:1 de contraste: por eso la torta lleva
 * etiquetas directas y leyenda, y la tabla de frecuencias está en Resultados.
 */
export interface ChartTheme {
  dark: boolean
  surface: string
  text: string
  muted: string
  grid: string
  series: string[]
  locale: string
}

const LIGHT = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948']
const DARK = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#008300', '#9085e9', '#e66767']

/** Máximo de porciones en la torta; el resto se agrupa en "Otros". */
export const MAX_SLICES = LIGHT.length

export function chartTheme(dark: boolean, locale: string): ChartTheme {
  return dark
    ? { dark, surface: '#0f172a', text: '#f1f5f9', muted: '#cbd5e1', grid: '#334155', series: DARK, locale }
    : { dark, surface: '#ffffff', text: '#0f172a', muted: '#475569', grid: '#e2e8f0', series: LIGHT, locale }
}

/** Texto negro o blanco, el que más contraste tenga sobre `hex`. */
export function inkOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return (lum + 0.05) / 0.05 > 1.05 / (lum + 0.05) ? '#0b0b0b' : '#ffffff'
}
