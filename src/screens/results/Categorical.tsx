import { useMemo } from 'react'
import { frequencyTable, orderedCategories } from '../../lib/stats/qualitative'
import { categoricalSummary } from '../../lib/summary'
import { modeShareProcedure } from '../../lib/procedure'
import { useAnalysis } from '../../state/analysis'
import { FreqTable, Section, Stat, SummaryBox, useFormatters } from './parts'

export function CategoricalResults({ categories, ordinal }: { categories: string[]; ordinal: boolean }) {
  const { order } = useAnalysis()
  const { fmt, pct } = useFormatters()
  const t = useMemo(
    () => frequencyTable(categories, ordinal ? orderedCategories(categories, order) : undefined),
    [categories, ordinal, order],
  )
  const modeShare = t.modes.length ? t.rows.find((r) => r.value === t.modes[0])!.rel : 0

  return (
    <div className="flex flex-col gap-8">
      <SummaryBox lines={categoricalSummary(t.n, t.rows.length, t.modes, modeShare, fmt, pct)} />

      <Section title="Medidas">
        <Stat label="Cantidad de datos (n)" value={fmt(t.n)} />
        <Stat label="Categorías distintas" value={fmt(t.rows.length)} />
        <Stat label={t.modes.length > 1 ? 'Modas' : 'Moda'} value={t.modes.length ? t.modes.join(' ; ') : 'Sin moda'} note={t.modes.length ? `${pct(modeShare)} de los datos.` : 'Todas aparecen igual número de veces.'} emphasis
          procedure={t.modes.length ? modeShareProcedure(t.modes[0], modeShare * t.n, t.n, fmt) : undefined} />
      </Section>

      <section className="flex flex-col gap-3" aria-label="Tabla de frecuencias">
        <h2 className="text-lg font-semibold">Tabla de frecuencias</h2>
        {!ordinal && <p className="text-sm text-slate-600 dark:text-slate-300">Las categorías están en el orden en que aparecen. Las frecuencias acumuladas tienen más sentido en variables ordinales.</p>}
        <FreqTable caption="Tabla de frecuencias por categoría" firstHeader="Categoría" rows={t.rows.map((r) => ({ ...r, label: r.value }))} />
      </section>
    </div>
  )
}
