import { Alert, Button, Card, PageHeader, StepLink } from '../components/ui'
import type { VariableKind } from '../lib/parse'
import { orderedCategories } from '../lib/stats/qualitative'
import { useAnalysis } from '../state/analysis'

export const KIND_LABELS: Record<VariableKind, string> = {
  discreta: 'Cuantitativa discreta',
  continua: 'Cuantitativa continua',
  nominal: 'Cualitativa nominal',
  ordinal: 'Cualitativa ordinal',
}

const GROUPS: { title: string; options: { value: VariableKind; label: string; help: string }[] }[] = [
  {
    title: 'Cuantitativa (números)',
    options: [
      { value: 'discreta', label: 'Discreta', help: 'Conteos con valores enteros: hijos, goles, productos vendidos.' },
      { value: 'continua', label: 'Continua', help: 'Medidas que admiten decimales: estatura, peso, tiempo, notas.' },
    ],
  },
  {
    title: 'Cualitativa (categorías)',
    options: [
      { value: 'nominal', label: 'Nominal', help: 'Categorías sin orden: color, ciudad, medio de transporte.' },
      { value: 'ordinal', label: 'Ordinal', help: 'Categorías con un orden natural: bajo / medio / alto, nivel educativo.' },
    ],
  },
]

export function Variable() {
  const { kind, detectedKind, kindOverride, setKind, dataset, result, order, setOrder } = useAnalysis()
  const grouped = dataset.mode === 'agrupados'
  const categories = result.data?.type === 'categorical' ? orderedCategories(result.data.categories, order) : []

  const move = (i: number, delta: number) => {
    const next = [...categories]
    ;[next[i], next[i + delta]] = [next[i + delta], next[i]]
    setOrder(next)
  }

  return (
    <section aria-labelledby="screen-title" className="flex flex-col gap-5">
      <PageHeader title="Variable" description="El tipo de variable define qué medidas y gráficos tienen sentido." />

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p>
          <span className="text-slate-600 dark:text-slate-300">Detectamos: </span>
          <strong>{KIND_LABELS[detectedKind]}</strong>
          {kindOverride && <span className="text-slate-600 dark:text-slate-300"> · elegiste <strong>{KIND_LABELS[kindOverride]}</strong></span>}
        </p>
        {kindOverride && <Button variant="ghost" onClick={() => setKind(null)}>Usar la detección automática</Button>}
      </Card>

      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="sr-only">Tipo de variable</legend>
        {GROUPS.map((g) => (
          <div key={g.title} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{g.title}</h2>
            {g.options.map((o) => {
              const disabled = grouped && (o.value === 'nominal' || o.value === 'ordinal')
              const checked = kind === o.value
              return (
                <label
                  key={o.value}
                  className={`flex gap-3 rounded-2xl border-2 p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-amber-500 ${
                    disabled ? 'cursor-not-allowed border-dashed border-slate-300 opacity-60 dark:border-slate-700'
                    : checked ? 'cursor-pointer border-brand-700 bg-brand-50 dark:bg-brand-800/30'
                    : 'cursor-pointer border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'}`}
                >
                  <input type="radio" name="kind" checked={checked} disabled={disabled} onChange={() => setKind(o.value)} className="mt-1 size-5 accent-brand-700" />
                  <span>
                    <span className="block font-semibold">{o.label}</span>
                    <span className="block text-sm text-slate-600 dark:text-slate-300">{disabled ? 'No aplica a datos en intervalos.' : o.help}</span>
                  </span>
                </label>
              )
            })}
          </div>
        ))}
      </fieldset>

      {kind === 'ordinal' && categories.length > 1 && (
        <Card>
          <h2 className="font-semibold">Orden de las categorías</h2>
          <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">Ordénalas de menor a mayor. Se usa en la tabla de frecuencias acumuladas y en los gráficos.</p>
          <ol className="flex flex-col gap-2">
            {categories.map((c, i) => (
              <li key={c} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1 dark:border-slate-800">
                <span className="w-6 text-sm text-slate-500 tabular-nums">{i + 1}.</span>
                <span className="flex-1 font-medium">{c}</span>
                <Button variant="ghost" aria-label={`Subir ${c}`} disabled={i === 0} onClick={() => move(i, -1)}>↑</Button>
                <Button variant="ghost" aria-label={`Bajar ${c}`} disabled={i === categories.length - 1} onClick={() => move(i, 1)}>↓</Button>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Alert tone="error" items={result.errors} />
      <Alert tone="warning" items={result.warnings} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <a href="#datos" className="font-medium text-brand-700 underline-offset-4 hover:underline dark:text-brand-100">← Volver a los datos</a>
        <StepLink href="#resultados" disabled={!result.data}>Ver resultados</StepLink>
      </div>
    </section>
  )
}
