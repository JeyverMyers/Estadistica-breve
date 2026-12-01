import { useId, useMemo, type ReactNode } from 'react'
import { Card, Segmented } from '../../components/ui'
import { ProcedureButton } from '../../components/ProcedureDialog'
import type { Procedure } from '../../lib/procedure'
import { formatNumber } from '../../lib/format'
import { useAnalysis } from '../../state/analysis'
import { useSettings } from '../../state/settings'

/** Formateadores según el separador decimal elegido. */
export function useFormatters() {
  const { decimal } = useSettings().settings
  return useMemo(() => ({
    fmt: (n: number) => formatNumber(n, decimal),
    pct: (ratio: number) => `${formatNumber(ratio * 100, decimal, 2)} %`,
  }), [decimal])
}

/** Tarjeta de una medida. `value` null muestra un guion y `note` explica por qué. */
export function Stat({ label, value, note, emphasis, procedure }: { label: string; value: string | null; note?: string; emphasis?: boolean; procedure?: Procedure }) {
  return (
    <div className={`flex flex-col gap-1 rounded-xl border p-3 ${emphasis ? 'border-brand-600/40 bg-brand-50 dark:border-brand-600/50 dark:bg-brand-800/20' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'}`}>
      <dt className="text-sm text-slate-600 dark:text-slate-300">{label}</dt>
      <dd className="text-xl font-bold tabular-nums break-words">{value ?? '—'}</dd>
      {note && <dd className="text-xs text-slate-500 dark:text-slate-400">{note}</dd>}
      {procedure && value !== null && <dd className="flex"><ProcedureButton procedure={procedure} /></dd>}
    </div>
  )
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id={id} className="text-lg font-semibold">{title}</h2>
        {aside}
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{children}</dl>
    </section>
  )
}

export function SummaryBox({ lines }: { lines: string[] }) {
  return (
    <Card className="border-brand-600/30 bg-brand-50/60 dark:bg-brand-800/10">
      <h2 className="mb-2 font-semibold">En resumen</h2>
      <ul className="flex flex-col gap-1.5 text-slate-800 dark:text-slate-100">
        {lines.map((l) => <li key={l} className="flex gap-2"><span aria-hidden="true" className="text-brand-700 dark:text-brand-100">•</span>{l}</li>)}
      </ul>
    </Card>
  )
}

export function VarianceToggle() {
  const { varianceKind, setVarianceKind } = useAnalysis()
  return (
    <Card className="flex flex-col gap-2">
      <Segmented
        legend="¿Tus datos son una muestra o toda la población?"
        name="variance"
        value={varianceKind}
        onChange={setVarianceKind}
        options={[{ value: 'sample', label: 'Muestra (n − 1)' }, { value: 'population', label: 'Población (n)' }]}
      />
      <p className="text-sm text-slate-600 dark:text-slate-300">
        {varianceKind === 'sample'
          ? 'Muestra: tus datos son solo una parte de un grupo más grande (por ejemplo, 30 estudiantes de un colegio). Es lo más común.'
          : 'Población: tienes los datos de todo el grupo que te interesa (por ejemplo, todos los estudiantes del curso).'}
      </p>
    </Card>
  )
}

export function NumberField({ label, value, onChange, min, max }: { label: string; value: number; onChange: (n: number) => void; min: number; max: number }) {
  const id = useId()
  return (
    <div className="flex items-center gap-2 text-sm">
      <label htmlFor={id} className="text-slate-600 dark:text-slate-300">{label}</label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const n = Math.round(Number(e.target.value))
          if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)))
        }}
        className="h-11 w-20 rounded-lg border border-slate-300 bg-white px-2 tabular-nums focus:border-brand-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
      />
    </div>
  )
}

export interface FreqRowView { label: string; mark?: string; abs: number; rel: number; cumAbs: number; cumRel: number }

export function FreqTable({ caption, firstHeader, rows, showMark }: { caption: string; firstHeader: string; rows: FreqRowView[]; showMark?: boolean }) {
  const { fmt, pct } = useFormatters()
  const th = 'px-3 py-2 text-right font-semibold first:text-left'
  const td = 'px-3 py-2 text-right tabular-nums first:text-left'
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
      <table className="w-full min-w-max text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-slate-100 dark:bg-slate-800">
          <tr>
            <th scope="col" className={th}>{firstHeader}</th>
            {showMark && <th scope="col" className={th}>Marca de clase</th>}
            <th scope="col" className={th}><abbr title="Frecuencia absoluta">f</abbr></th>
            <th scope="col" className={th}><abbr title="Frecuencia relativa">fr</abbr></th>
            <th scope="col" className={th}>%</th>
            <th scope="col" className={th}><abbr title="Frecuencia absoluta acumulada">F</abbr></th>
            <th scope="col" className={th}>% acumulado</th>
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-slate-900">
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-slate-100 dark:border-slate-800">
              <th scope="row" className={`${td} font-medium`}>{r.label}</th>
              {showMark && <td className={td}>{r.mark}</td>}
              <td className={td}>{fmt(r.abs)}</td>
              <td className={td}>{fmt(r.rel)}</td>
              <td className={td}>{pct(r.rel)}</td>
              <td className={td}>{fmt(r.cumAbs)}</td>
              <td className={td}>{pct(r.cumRel)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
