import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import type { Row } from '../lib/prepare'
import { newRow } from '../state/analysis'
import { Button } from './ui'

export interface Column {
  key: string
  label: string
  placeholder?: string
  /** Teclado del celular: 'text' permite signo negativo en iOS; 'numeric' solo enteros. */
  inputMode?: 'text' | 'decimal' | 'numeric'
}

interface Props { caption: string; columns: Column[]; rows: Row[]; onChange: (rows: Row[]) => void }

// shortcut: solo se dibujan las primeras filas; para miles de datos conviene el modo lista o importar Excel (Fase 5).
const MAX_RENDER = 1000

/** Tabla tipo hoja de cálculo: Enter baja de fila, pegar desde Excel reparte celdas. */
export function EditableGrid({ caption, columns, rows, onChange }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  const focusCell = (r: number, c: number) =>
    requestAnimationFrame(() => ref.current?.querySelector<HTMLInputElement>(`[data-cell="${r}-${c}"]`)?.focus())

  const setCell = (r: number, key: string, value: string) =>
    onChange(rows.map((row, i) => (i === r ? { ...row, [key]: value } : row)))

  const onPaste = (e: ClipboardEvent<HTMLInputElement>, r: number, c: number) => {
    const text = e.clipboardData.getData('text')
    if (!/[\t\n]/.test(text)) return
    e.preventDefault()
    const lines = text.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map((l) => l.split('\t'))
    const next = [...rows]
    lines.forEach((cells, i) => {
      const base = next[r + i] ?? newRow()
      const patch = Object.fromEntries(cells.slice(0, columns.length - c).map((v, j) => [columns[c + j].key, v.trim()]))
      next[r + i] = { ...base, ...patch }
    })
    onChange(next)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>, r: number, c: number) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    if (r === rows.length - 1) onChange([...rows, newRow()])
    focusCell(r + 1, c)
  }

  const remove = (r: number) => onChange(rows.length > 1 ? rows.filter((_, i) => i !== r) : [newRow()])
  const visible = rows.slice(0, MAX_RENDER)

  return (
    <div ref={ref} className="flex flex-col gap-3">
      <div className="max-h-[60vh] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-max border-collapse text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 z-[1] bg-slate-100 dark:bg-slate-800">
            <tr>
              <th scope="col" className="w-12 px-2 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">#</th>
              {columns.map((c) => <th key={c.key} scope="col" className="px-2 py-2 text-left font-semibold">{c.label}</th>)}
              <th scope="col" className="w-12"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-900">
            {visible.map((row, r) => (
              <tr key={row.id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="px-2 text-slate-500 tabular-nums dark:text-slate-400">{r + 1}</td>
                {columns.map((col, c) => (
                  <td key={col.key} className="p-1">
                    <input
                      data-cell={`${r}-${c}`}
                      value={row[col.key] ?? ''}
                      onChange={(e) => setCell(r, col.key, e.target.value)}
                      onPaste={(e) => onPaste(e, r, c)}
                      onKeyDown={(e) => onKeyDown(e, r, c)}
                      inputMode={col.inputMode ?? 'text'}
                      enterKeyHint="next"
                      placeholder={col.placeholder}
                      aria-label={`${col.label}, fila ${r + 1}`}
                      className="h-11 w-full min-w-24 rounded-lg border border-transparent bg-transparent px-2 tabular-nums placeholder:text-slate-400 hover:border-slate-200 focus:border-brand-600 focus:bg-white focus:outline-none dark:hover:border-slate-700 dark:focus:bg-slate-950"
                    />
                  </td>
                ))}
                <td className="p-1 text-center">
                  <button type="button" onClick={() => remove(r)} aria-label={`Eliminar fila ${r + 1}`} className="grid size-11 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950 dark:hover:text-red-300">
                    <span aria-hidden="true" className="text-xl leading-none">×</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > MAX_RENDER && (
        <p className="text-sm text-slate-600 dark:text-slate-300">Se muestran {MAX_RENDER} de {rows.length} filas; todas se usan en los cálculos.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => { onChange([...rows, newRow()]); focusCell(rows.length, 0) }}>+ Agregar fila</Button>
        <p className="self-center text-sm text-slate-500 dark:text-slate-400">Consejo: puedes pegar varias celdas copiadas de Excel.</p>
      </div>
    </div>
  )
}
