import { useState } from 'react'
import { EditableGrid, type Column } from '../components/EditableGrid'
import { ImportPanel } from './datos/ImportPanel'
import { PhotoPanel } from './datos/PhotoPanel'
import { Alert, Button, Card, PageHeader, Segmented, StepLink, type Choice } from '../components/ui'
import type { DecimalSeparator } from '../lib/format'
import type { Dataset, InputMode } from '../lib/prepare'
import { emptyRows, newRow, useAnalysis } from '../state/analysis'
import { useSettings } from '../state/settings'

type Source = 'manual' | 'excel' | 'imagen'
const SOURCES: Choice<Source>[] = [
  { value: 'manual', label: 'Escribir' },
  { value: 'excel', label: 'Excel / CSV' },
  { value: 'imagen', label: 'Foto' },
]

const MODES: (Choice<InputMode> & { help: string })[] = [
  { value: 'tabla', label: 'Tabla', help: 'Un dato por fila. La columna "Peso" es opcional y sirve para la media ponderada.' },
  { value: 'lista', label: 'Lista', help: 'Escribe o pega los valores separados por espacios, saltos de línea o punto y coma.' },
  { value: 'frecuencias', label: 'Frecuencias', help: 'Cada valor o categoría con el número de veces que se repite.' },
  { value: 'agrupados', label: 'Intervalos', help: 'Datos agrupados: límite inferior, límite superior y frecuencia de cada clase.' },
]

const COLUMNS: Record<'table' | 'freq' | 'classes', Column[]> = {
  table: [{ key: 'value', label: 'Valor', placeholder: 'Ej. 4,5' }, { key: 'weight', label: 'Peso (opcional)', inputMode: 'decimal' }],
  freq: [{ key: 'value', label: 'Valor o categoría' }, { key: 'freq', label: 'Frecuencia', inputMode: 'numeric' }],
  classes: [{ key: 'lower', label: 'Desde' }, { key: 'upper', label: 'Hasta (sin incluir)' }, { key: 'freq', label: 'Frecuencia', inputMode: 'numeric' }],
}

const num = (n: number, d: DecimalSeparator) => String(n).replace('.', d)

/** Ejemplos para que el usuario pruebe sin escribir nada. */
function example(mode: InputMode, d: DecimalSeparator): Partial<Dataset> {
  switch (mode) {
    case 'tabla': return { table: [3.2, 4.5, 3.8, 2.9, 4.1, 3.5, 4.8, 3.9, 2.5, 4.2].map((v) => newRow({ value: num(v, d) })) }
    case 'lista': return { list: '2 4 4 4 5 5 7 9' }
    case 'frecuencias': return { freq: [['Bus', 12], ['Bicicleta', 5], ['Carro', 8], ['A pie', 3]].map(([value, f]) => newRow({ value: String(value), freq: String(f) })) }
    case 'agrupados': return { classes: [[10, 20, 3], [20, 30, 5], [30, 40, 8], [40, 50, 4]].map(([l, u, f]) => newRow({ lower: String(l), upper: String(u), freq: String(f) })) }
  }
}

export function Datos() {
  const { dataset, setDataset, result, reset } = useAnalysis()
  const { settings } = useSettings()
  const mode = MODES.find((m) => m.value === dataset.mode)!
  const count = result.data?.type === 'raw' ? result.data.values.length
    : result.data?.type === 'categorical' ? result.data.categories.length
    : result.data?.type === 'grouped' ? result.data.classes.reduce((s, c) => s + c.freq, 0) : 0
  const isEmpty = !result.data && result.errors[0]?.startsWith('Aún no hay datos')

  const [source, setSource] = useState<Source>('manual')
  const [imported, setImported] = useState<string | null>(null)

  const clear = () => {
    if (confirm('¿Borrar todos los datos de este modo? No se puede deshacer.'))
      setDataset({ list: '', table: emptyRows(), freq: emptyRows(), classes: emptyRows(), source: undefined })
  }

  const status = result.data
    ? `${count.toLocaleString('es-CO')} ${count === 1 ? 'dato listo' : 'datos listos'}.`
    : isEmpty ? 'Ingresa datos para continuar.' : 'Corrige los errores o cambia el tipo de variable en el siguiente paso.'

  return (
    <section aria-labelledby="screen-title" className="flex flex-col gap-5">
      <PageHeader title="Datos" description="Elige cómo quieres ingresar tus datos. Se guardan en este dispositivo." />

      <Segmented legend="Origen de los datos" name="source" options={SOURCES} value={source} onChange={(s) => { setSource(s); setImported(null) }} />

      {source === 'excel' && <ImportPanel onImported={(msg) => { setImported(msg); setSource('manual') }} />}
      {source === 'imagen' && <PhotoPanel onImported={(msg) => { setImported(msg); setSource('manual') }} />}
      {imported && <Alert tone="success" items={[`${imported} Puedes revisarlos y corregirlos abajo.`]} />}

      {source === 'manual' && <Card className="flex flex-col gap-4">
        <Segmented legend="Formato" name="mode" options={MODES} value={dataset.mode} onChange={(m) => setDataset({ mode: m })} />
        <p className="text-sm text-slate-600 dark:text-slate-300">{mode.help}</p>

        {dataset.mode === 'lista' && (
          <div>
            <label htmlFor="list" className="sr-only">Lista de valores</label>
            <textarea
              id="list"
              value={dataset.list}
              onChange={(e) => setDataset({ list: e.target.value })}
              rows={8}
              placeholder={settings.decimal === ',' ? 'Ej.: 3,5 4 2,8 5\no uno por línea' : 'Ej.: 3.5, 4, 2.8, 5\no uno por línea'}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-base tabular-nums focus:border-brand-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        )}
        {dataset.mode === 'tabla' && <EditableGrid caption="Datos" columns={COLUMNS.table} rows={dataset.table} onChange={(table) => setDataset({ table })} />}
        {dataset.mode === 'frecuencias' && <EditableGrid caption="Tabla de frecuencias" columns={COLUMNS.freq} rows={dataset.freq} onChange={(freq) => setDataset({ freq })} />}
        {dataset.mode === 'agrupados' && <EditableGrid caption="Intervalos de clase" columns={COLUMNS.classes} rows={dataset.classes} onChange={(classes) => setDataset({ classes })} />}

        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <Button variant="secondary" onClick={() => setDataset({ ...example(dataset.mode, settings.decimal), source: undefined })}>Cargar ejemplo</Button>
          <Button variant="danger" onClick={clear}>Borrar datos</Button>
          <Button variant="ghost" onClick={() => confirm('¿Empezar un análisis nuevo? Se borran los datos y las opciones elegidas.') && reset()}>Nuevo análisis</Button>
        </div>
      </Card>}

      {!isEmpty && <Alert tone="error" items={result.errors} />}
      <Alert tone="warning" items={result.warnings} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-slate-600 dark:text-slate-300">{status}</p>
        <StepLink href="#variable" disabled={isEmpty}>Continuar</StepLink>
      </div>
    </section>
  )
}
