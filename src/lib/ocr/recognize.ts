/**
 * OCR en el navegador con Tesseract.js (carga diferida). La imagen nunca sale del dispositivo;
 * la primera vez se descargan del propio sitio el motor y el idioma español (luego quedan en caché).
 */
import type { OcrWord } from './extract'
import { grayscaleContrast, targetSize } from './preprocess'

export type Progress = (ratio: number, stage: string) => void

const STAGES: Record<string, string> = {
  'loading tesseract core': 'Cargando el lector de texto…',
  'initializing tesseract': 'Preparando el lector…',
  'initialized tesseract': 'Preparando el lector…',
  'loading language traineddata': 'Descargando el idioma español (solo la primera vez)…',
  'loaded language traineddata': 'Idioma listo…',
  'initializing api': 'Preparando el lector…',
  'initialized api': 'Preparando el lector…',
  'recognizing text': 'Leyendo la imagen…',
}

/** Carga la imagen respetando la rotación EXIF, la escala y aplica gris + contraste. */
export async function preprocessImage(file: Blob): Promise<HTMLCanvasElement> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('No pudimos abrir la imagen. Usa una foto o captura en formato JPG, PNG o WebP.')
  }
  const { width, height } = targetSize(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Tu navegador no permite procesar imágenes.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const img = ctx.getImageData(0, 0, width, height)
  ctx.putImageData(new ImageData(grayscaleContrast(img.data), width, height), 0, 0)
  return canvas
}

export async function recognize(canvas: HTMLCanvasElement, numbersOnly: boolean, onProgress: Progress): Promise<OcrWord[]> {
  const { createWorker } = await import('tesseract.js')
  const base = import.meta.env.BASE_URL
  // Archivos servidos desde /ocr (los copia scripts/copy-ocr.mjs); oem 1 = solo LSTM.
  const worker = await createWorker('spa', 1, {
    workerPath: `${base}ocr/worker.min.js`,
    corePath: `${base}ocr/core`,
    langPath: `${base}ocr/lang`,
    logger: (m: { status: string; progress: number }) => onProgress(m.progress, STAGES[m.status] ?? 'Procesando…'),
  })
  try {
    if (numbersOnly) await worker.setParameters({ tessedit_char_whitelist: '0123456789,.-; ' })
    const { data } = await worker.recognize(canvas, {}, { blocks: true })
    const lines = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines))
    return lines.flatMap((line, i) => line.words.map((w) => ({ text: w.text, confidence: w.confidence, line: i })))
  } finally {
    await worker.terminate()
  }
}
