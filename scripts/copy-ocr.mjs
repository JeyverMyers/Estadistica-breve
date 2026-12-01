// Copia el worker, el motor (wasm) y el idioma español de Tesseract a public/ocr para servirlos
// desde el propio dominio (más rápido y sin depender de un CDN externo). Se ejecuta antes de dev y build.
import { copyFileSync, mkdirSync } from 'node:fs'

const files = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js'],
  // Solo motores LSTM (oem 1); el navegador descarga uno según soporte SIMD.
  ...['', '-simd', '-relaxedsimd'].map((v) => [`node_modules/tesseract.js-core/tesseract-core${v}-lstm.wasm.js`, `public/ocr/core/tesseract-core${v}-lstm.wasm.js`]),
  ['node_modules/@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz', 'public/ocr/lang/spa.traineddata.gz'],
]

for (const dir of ['public/ocr/core', 'public/ocr/lang']) mkdirSync(dir, { recursive: true })
for (const [from, to] of files) copyFileSync(from, to)
console.log(`OCR: ${files.length} archivos copiados a public/ocr`)
