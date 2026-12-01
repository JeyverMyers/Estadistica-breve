import { useId, useMemo, useState, type DragEvent } from 'react'
import { Alert, Button, Card, Segmented } from '../../components/ui'
import { ACCEPT, columnNames, guessHeader, readWorkbook, suggestColumn, toDataset, type ExtraRole, type Sheet } from '../../lib/importer'
import { capitalize, detectDatasetKind, omittedText } from '../../lib/prepare'
import { useAnalysis } from '../../state/analysis'
import { useSettings } from '../../state/settings'
import { KIND_LABELS } from '../Variable'

const PREVIEW_ROWS = 8

type Status = { kind: 'idle' } | { kind: 'loading'; file: string } | { kind: 'error'; message: string } | { kind: 'ready'; file: string; sheets: Sheet[] }

const selectCls = 'h-11 w-full rounded-lg border border-slate-300 bg-white px-2 focus:border-brand-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950'

export function ImportPanel({ onImported }: { onImported: (message: string) => void }) {
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [dragging, setDragging] = useState(false)

  const open = async (file: File | undefined) => {
    if (!file) return
    setStatus({ kind: 'loading', file: file.name })
    try {
      const sheets = (await readWorkbook(file)).filter((s) => s.rows.length > 0)
      setStatus(sheets.length ? { kind: 'ready', file: file.name, sheets } : { kind: 'error', message: 'El archivo no tiene datos: todas las hojas están vacías.' })
    } catch (e) {
      setStatus({ kind: 'error', message: e instanceof Error ? e.message : 'No pudimos leer el archivo.' })
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    open(e.dataTransfer.files[0])
  }

  return (
    <div className="flex flex-col gap-4">
      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-amber-500 ${dragging ? 'border-brand-600 bg-brand-50 dark:bg-brand-800/20' : 'border-slate-300 bg-white hover:border-brand-600 dark:border-slate-700 dark:bg-slate-900'}`}
      >
        <input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => { open(e.target.files?.[0]); e.target.value = '' }} />
        <span className="font-semibold">Arrastra aquí tu archivo o toca para elegirlo</span>
        <span className="text-sm text-slate-600 dark:text-slate-300">Excel (.xlsx, .xls) o CSV. El archivo no sale de tu dispositivo.</span>
      </label>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        ¿No tienes un archivo? <a href={`${import.meta.env.BASE_URL}ejemplo-estadistica.xlsx`} download className="font-medium text-brand-700 underline underline-offset-4 dark:text-brand-100">Descarga el ejemplo</a>.
      </p>

      {status.kind === 'loading' && <p role="status" className="text-slate-700 dark:text-slate-200">Leyendo «{status.file}»…</p>}
      {status.kind === 'error' && <Alert tone="error" title="No se pudo importar" items={[status.message]} />}
      {status.kind === 'ready' && <ImportOptions key={status.file} file={status.file} sheets={status.sheets} onImported={onImported} />}
    </div>
  )
}

function ImportOptions({ file, sheets, onImported }: { file: string; sheets: Sheet[]; onImported: (message: string) => void }) {
  const { settings } = useSettings()
  const { dataset, newAnalysis } = useAnalysis()
  const [sheetIdx, setSheetIdx] = useState(0)
  const rows = sheets[sheetIdx].rows
  const [header, setHeader] = useState(() => guessHeader(rows, settings.decimal))
  const [valueCol, setValueCol] = useState(() => suggestColumn(rows, guessHeader(rows, settings.decimal), settings.decimal))
  const [extraCol, setExtraCol] = useState<number | null>(null)
  const [extraRole, setExtraRole] = useState<ExtraRole>('frecuencia')
  const ids = { sheet: useId(), value: useId(), extra: useId(), header: useId() }

  const names = columnNames(rows, header)
  const result = useMemo(() => toDataset(rows, { header, valueCol, extraCol, extraRole }, settings.decimal), [rows, header, valueCol, extraCol, extraRole, settings.decimal])
  const detected = detectDatasetKind({ ...dataset, ...result.patch }, settings.decimal)

  const changeSheet = (i: number) => {
    const h = guessHeader(sheets[i].rows, settings.decimal)
    setSheetIdx(i)
    setHeader(h)
    setValueCol(suggestColumn(sheets[i].rows, h, settings.decimal))
    setExtraCol(null)
  }

  const use = () => {
    newAnalysis({ ...result.patch, source: { file, sheet: sheets[sheetIdx].name, column: names[valueCol], omitted: result.omitted } })
    const omitted = result.omitted ? ` ${capitalize(omittedText(result.omitted, 'celda vacía', 'celdas vacías'))}.` : ''
    onImported(`Importamos ${result.count.toLocaleString('es-CO')} datos de «${file}» (hoja ${sheets[sheetIdx].name}, ${names[valueCol]}).${omitted}`)
  }

  const preview = rows.slice(0, PREVIEW_ROWS + (header ? 1 : 0))
  const width = names.length

  return (
    <Card className="flex flex-col gap-4">
      <h2 className="font-semibold">«{file}»</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {sheets.length > 1 && (
          <div className="flex flex-col gap-1 text-sm">
            <label htmlFor={ids.sheet} className="font-medium">Hoja</label>
            <select id={ids.sheet} value={sheetIdx} onChange={(e) => changeSheet(Number(e.target.value))} className={selectCls}>
              {sheets.map((s, i) => <option key={s.name} value={i}>{s.name} ({s.rows.length} filas)</option>)}
            </select>
          </div>
        )}
        <div className="flex flex-col gap-1 text-sm">
          <label htmlFor={ids.value} className="font-medium">Columna a analizar</label>
          <select id={ids.value} value={valueCol} onChange={(e) => setValueCol(Number(e.target.value))} className={selectCls}>
            {names.map((n, i) => <option key={n} value={i}>{n}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1 text-sm">
          <label htmlFor={ids.extra} className="font-medium">Columna de frecuencias o pesos (opcional)</label>
          <select id={ids.extra} value={extraCol ?? ''} onChange={(e) => setExtraCol(e.target.value === '' ? null : Number(e.target.value))} className={selectCls}>
            <option value="">Ninguna</option>
            {names.map((n, i) => i !== valueCol && <option key={n} value={i}>{n}</option>)}
          </select>
        </div>
        {extraCol !== null && (
          <Segmented legend="Esa columna contiene" name="extraRole" value={extraRole} onChange={setExtraRole}
            options={[{ value: 'frecuencia', label: 'Frecuencias' }, { value: 'peso', label: 'Pesos' }]} />
        )}
      </div>

      <label htmlFor={ids.header} className="flex min-h-11 items-center gap-3 text-sm">
        <input id={ids.header} type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} className="size-5 accent-brand-700" />
        La primera fila es encabezado (títulos de columna)
      </label>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-max text-sm">
          <caption className="sr-only">Vista previa de las primeras filas</caption>
          <tbody>
            {preview.map((r, i) => (
              <tr key={i} className={`border-t border-slate-100 first:border-t-0 dark:border-slate-800 ${header && i === 0 ? 'bg-slate-100 font-semibold dark:bg-slate-800' : ''}`}>
                {Array.from({ length: width }, (_, j) => (
                  <td key={j} className={`px-3 py-2 tabular-nums ${j === valueCol ? 'bg-brand-50 dark:bg-brand-800/20' : j === extraCol ? 'bg-amber-50 dark:bg-amber-950' : ''}`}>
                    {r[j] === null || r[j] === undefined ? <span className="text-slate-400">vacía</span> : String(r[j])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Vista previa de las primeras {PREVIEW_ROWS} filas de {(rows.length - (header ? 1 : 0)).toLocaleString('es-CO')}.
        {' '}Tipo detectado: <strong>{KIND_LABELS[detected]}</strong> (puedes cambiarlo en el paso Variable).
      </p>

      {result.omitted > 0 && <Alert tone="warning" items={[result.omitted === 1 ? 'Se omitirá 1 celda vacía de la columna elegida.' : `Se omitirán ${result.omitted} celdas vacías de la columna elegida.`]} />}
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={use} disabled={result.count === 0}>Usar {result.count.toLocaleString('es-CO')} datos</Button>
        {result.count === 0 && <span className="text-sm text-red-700 dark:text-red-300">La columna elegida está vacía.</span>}
      </div>
    </Card>
  )
}
