/**
 * Preprocesado de imagen para OCR: escala de grises y estiramiento de contraste
 * (los percentiles 2 % y 98 % pasan a negro y blanco). Trabaja sobre píxeles RGBA.
 */
const LOW_PCT = 0.02
const HIGH_PCT = 0.98

export function grayscaleContrast(rgba: Uint8ClampedArray): Uint8ClampedArray<ArrayBuffer> {
  const n = rgba.length / 4
  const gray = new Uint8ClampedArray(n)
  const hist = new Array<number>(256).fill(0)
  for (let i = 0; i < n; i++) {
    const g = Math.round(0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2])
    gray[i] = g
    hist[g]++
  }
  const percentile = (p: number) => {
    let acc = 0
    for (let v = 0; v < 256; v++) if ((acc += hist[v]) >= p * n) return v
    return 255
  }
  const lo = percentile(LOW_PCT)
  const hi = percentile(HIGH_PCT)
  const span = hi - lo || 1
  const out = new Uint8ClampedArray(rgba.length)
  for (let i = 0; i < n; i++) {
    const v = hi === lo ? gray[i] : ((gray[i] - lo) * 255) / span
    out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v
    out[i * 4 + 3] = 255
  }
  return out
}

const MIN_WIDTH = 1200
const MAX_SIDE = 2400
const MAX_UPSCALE = 3

/** Tamaño de trabajo: capturas pequeñas se amplían (el OCR lee mejor letras grandes); fotos enormes se reducen. */
export function targetSize(w: number, h: number): { width: number; height: number } {
  const scale = w < MIN_WIDTH ? Math.min(MIN_WIDTH / w, MAX_UPSCALE) : Math.min(1, MAX_SIDE / Math.max(w, h))
  return { width: Math.round(w * scale), height: Math.round(h * scale) }
}
