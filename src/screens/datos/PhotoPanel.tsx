import { useId, useState } from 'react'
import { Alert, Button, Card, Segmented } from '../../components/ui'
import { buildTable, UNREADABLE_CONFIDENCE, type OcrCell } from '../../lib/ocr/extract'
import { preprocessImage, recognize } from '../../lib/ocr/recognize'
import { newRow, useAnalysis } from '../../state/analysis'

const TIPS = [
  'Usa buena luz, sin sombras ni reflejos.',
  'Toma la foto de frente, con la hoja derecha (no inclinada).',
  'Recorta la imagen para que solo se vea la tabla o la lista de números.',
  'Funciona mejor con texto impreso o escritura clara y grande.',
]

type Layout = 'lista' | 'frecuencias'
interface ReviewRow { id: string; cells: OcrCell[] }
interface ReviewData { rows: ReviewRow[]; layout: Layout; ignored: string[]; preview: string }

type Status =
  | { kind: 'idle' }
  | { kind: 'working'; stage: string; ratio: number }
  | { kind: 'error'; message: string; preview?: string }
  | ({ kind: 'review' } & ReviewData)

let seq = 0
const rowOf = (cells: OcrCell[]): ReviewRow => ({ id: `o${seq++}`, cells })
const blank = (): OcrCell => ({ text: '', confidence: 100, doubtful: false })

/** Cambia entre una columna (lista) y dos (valor + frecuencia) sin perder valores. */
function relayout(rows: ReviewRow[], to: Layout): ReviewRow[] {
  const cells = rows.flatMap((r) => r.cells)
  if (to === 'lista') return cells.map((c) => rowOf([c]))
  return Array.from({ length: Math.ceil(cells.length / 2) }, (_, i) => rowOf([cells[2 * i], cells[2 * i + 1] ?? blank()]))
}

export function PhotoPanel({ onImported }: { onImported: (message: string) => void }) {
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [numbersOnly, setNumbersOnly] = useState(true)
  const numbersId = useId()

  const open = async (file: File | undefined) => {
    if (!file) return
    setStatus({ kind: 'working', stage: 'Preparando la imagen…', ratio: 0 })
    let preview: string | undefined
    try {
      const canvas = await preprocessImage(file)
      preview = canvas.toDataURL('image/jpeg', 0.7)
      const words = await recognize(canvas, numbersOnly, (ratio, stage) => setStatus({ kind: 'working', stage, ratio }))
      const table = buildTable(words)
      if (table.rows.length === 0 || table.meanConfidence < UNREADABLE_CONFIDENCE) {
        setStatus({ kind: 'error', preview, message: table.rows.length === 0 ? 'No encontramos texto en la imagen.' : 'La imagen se ve poco legible: los datos detectados no son confiables.' })
        return
      }
      setStatus({ kind: 'review', rows: table.rows.map(rowOf), layout: table.layout, ignored: table.ignoredLines, preview })
    } catch (e) {
      const offline = navigator.onLine ? '' : ' Sin conexión: la primera vez se necesita internet para descargar el lector de texto.'
      setStatus({ kind: 'error', preview, message: (e instanceof Error ? e.message : 'No se pudo leer la imagen.') + offline })
    }
  }

  const picker = (label: string, capture: boolean) => (
    <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 font-semibold hover:bg-slate-50 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-amber-500 dark:border-slate-600 dark:bg-slate-900 dark:hover:bg-slate-800">
      <input type="file" accept="image/*" capture={capture ? 'environment' : undefined} className="sr-only" disabled={status.kind === 'working'}
        onChange={(e) => { open(e.target.files?.[0]); e.target.value = '' }} />
      {label}
    </label>
  )

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {picker('Tomar foto', true)}
          {picker('Elegir imagen', false)}
        </div>
        <label htmlFor={numbersId} className="flex min-h-11 items-center gap-3 text-sm">
          <input id={numbersId} type="checkbox" checked={numbersOnly} onChange={(e) => setNumbersOnly(e.target.checked)} className="size-5 accent-brand-700" />
          Solo números (más preciso). Desmárcalo si la imagen tiene categorías o palabras.
        </label>
        <details>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-brand-700 dark:text-brand-100">Consejos para una buena foto</summary>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">{TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
        </details>
        <p className="text-sm text-slate-600 dark:text-slate-300">La imagen se procesa en tu dispositivo; no se envía a ningún servidor.</p>
      </Card>

      {status.kind === 'working' && (
        <div role="status" className="flex flex-col gap-2">
          <p>{status.stage}</p>
          <progress max={1} value={status.ratio} className="h-2 w-full accent-brand-700" aria-label={status.stage} />
        </div>
      )}
      {status.kind === 'error' && (
        <>
          <Alert tone="error" title="No pudimos leer la imagen" items={[status.message, ...TIPS]} />
          {status.preview && <Preview src={status.preview} />}
        </>
      )}
      {status.kind === 'review' && <Review key={status.preview} initial={status} onImported={onImported} />}
    </div>
  )
}

function Preview({ src }: { src: string }) {
  return (
    <details>
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-brand-700 dark:text-brand-100">Ver la imagen procesada</summary>
      <img src={src} alt="Imagen procesada en escala de grises" className="mt-2 max-h-80 rounded-lg border border-slate-200 dark:border-slate-800" />
    </details>
  )
}

function Review({ initial, onImported }: { initial: ReviewData; onImported: (message: string) => void }) {
  const { newAnalysis } = useAnalysis()
  const [rows, setRows] = useState(initial.rows)
  const [layout, setLayout] = useState<Layout>(initial.layout)
  const doubtful = rows.flatMap((r) => r.cells).filter((c) => c.doubtful).length
  const headers = layout === 'lista' ? ['Valor'] : ['Valor o categoría', 'Frecuencia']

  // Al editar una celda, el usuario la confirma: deja de marcarse como dudosa.
  const edit = (r: number, c: number, text: string) =>
    setRows(rows.map((row, i) => (i === r ? { ...row, cells: row.cells.map((cell, j) => (j === c ? { text, confidence: 100, doubtful: false } : cell)) } : row)))

  const use = () => {
    const filled = rows.filter((r) => r.cells.some((c) => c.text.trim()))
    const text = (r: ReviewRow, i: number) => (r.cells[i]?.text ?? '').trim()
    newAnalysis(layout === 'lista'
      ? { mode: 'tabla', table: filled.map((r) => newRow({ value: text(r, 0), weight: '' })) }
      : { mode: 'frecuencias', freq: filled.map((r) => newRow({ value: text(r, 0), freq: text(r, 1) })) })
    const pending = doubtful ? ` Quedaron ${doubtful} valores sin revisar.` : ''
    onImported(`Cargamos ${filled.length} ${filled.length === 1 ? 'dato' : 'datos'} desde la imagen.${pending}`)
  }

  return (
    <Card className="flex flex-col gap-4">
      <h2 className="font-semibold">Revisa los datos detectados</h2>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Corrige lo que esté mal antes de calcular. Las celdas en <mark className="rounded bg-amber-100 px-1 text-amber-900 dark:bg-amber-900 dark:text-amber-100">ámbar con ⚠</mark> tienen baja confianza o fueron corregidas automáticamente.
      </p>
      {doubtful > 0 && <Alert tone="warning" items={[doubtful === 1 ? 'Hay 1 valor para revisar.' : `Hay ${doubtful} valores para revisar.`]} />}
      {initial.ignored.length > 0 && <p className="text-sm text-slate-600 dark:text-slate-300">Se ignoraron líneas sin números (parecen títulos): «{initial.ignored.join('», «')}».</p>}

      <Segmented legend="Formato" name="ocrLayout" value={layout} onChange={(l) => { setRows(relayout(rows, l)); setLayout(l) }}
        options={[{ value: 'lista', label: 'Una columna de valores' }, { value: 'frecuencias', label: 'Valor + frecuencia' }]} />

      <div className="max-h-[60vh] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-max text-sm">
          <caption className="sr-only">Datos detectados en la imagen</caption>
          <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800">
            <tr>
              <th scope="col" className="w-12 px-2 py-2 text-left">#</th>
              {headers.map((h) => <th key={h} scope="col" className="px-2 py-2 text-left">{h}</th>)}
              <th scope="col" className="w-12"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-900">
            {rows.map((row, r) => (
              <tr key={row.id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="px-2 text-slate-500 tabular-nums">{r + 1}</td>
                {headers.map((h, c) => {
                  const cell = row.cells[c] ?? blank()
                  return (
                    <td key={h} className="p-1">
                      <div className="relative">
                        <input
                          value={cell.text}
                          onChange={(e) => edit(r, c, e.target.value)}
                          aria-label={`${h}, fila ${r + 1}${cell.doubtful ? ', revisar: lectura dudosa' : ''}`}
                          className={`h-11 w-full min-w-28 rounded-lg border px-2 pr-7 tabular-nums focus:border-brand-600 focus:outline-none ${cell.doubtful ? 'border-amber-400 bg-amber-50 dark:border-amber-600 dark:bg-amber-950' : 'border-transparent bg-transparent'}`}
                        />
                        {cell.doubtful && <span aria-hidden="true" title={`Confianza ${Math.round(cell.confidence)} %`} className="absolute right-2 top-1/2 -translate-y-1/2 text-amber-700 dark:text-amber-300">⚠</span>}
                      </div>
                    </td>
                  )
                })}
                <td className="p-1 text-center">
                  <button type="button" onClick={() => setRows(rows.filter((_, i) => i !== r))} aria-label={`Eliminar fila ${r + 1}`} className="grid size-11 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950">×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setRows([...rows, rowOf(layout === 'lista' ? [blank()] : [blank(), blank()])])}>+ Agregar fila</Button>
        <Button onClick={use} disabled={rows.length === 0}>Usar estos datos</Button>
      </div>
      <Preview src={initial.preview} />
    </Card>
  )
}
