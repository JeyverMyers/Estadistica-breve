import { useMemo, useState } from 'react'
import { describeGrouped, groupedQuantile, type ClassInterval } from '../../lib/stats/grouped'
import { interpretKurtosis, interpretSkewness } from '../../lib/stats/interpret'
import { quantitativeSummary } from '../../lib/summary'
import { groupedProcedures } from '../../lib/procedure'
import { useAnalysis } from '../../state/analysis'
import { FreqTable, NumberField, Section, Stat, SummaryBox, useFormatters, VarianceToggle } from './parts'
import { classRows } from './Quantitative'

export function GroupedResults({ classes }: { classes: ClassInterval[] }) {
  const { varianceKind } = useAnalysis()
  const { fmt, pct } = useFormatters()
  const s = useMemo(() => describeGrouped(classes, varianceKind), [classes, varianceKind])
  const [p, setP] = useState(90)
  const f = (n: number | null) => (n === null ? null : fmt(n))
  const sampleLabel = varianceKind === 'sample' ? 'muestral' : 'poblacional'
  const percentile = groupedQuantile(classes, p / 100)
  const pr = useMemo(() => groupedProcedures(classes, s, varianceKind, fmt, p, percentile), [classes, s, varianceKind, fmt, p, percentile])

  return (
    <div className="flex flex-col gap-8">
      <VarianceToggle />
      <SummaryBox lines={[...quantitativeSummary({ ...s, outlierCount: 0 }, fmt), 'Con datos agrupados los resultados son aproximados: se usan las marcas de clase e interpolación.']} />

      <Section title="Tendencia central">
        <Stat label="Media" value={fmt(s.mean)} note="Con marcas de clase." emphasis procedure={pr.mean} />
        <Stat label="Mediana" value={fmt(s.median)} note="Interpolada." emphasis procedure={pr.median} />
        <Stat label={s.modes.length > 1 ? 'Modas' : 'Moda'} value={s.modes.length ? s.modes.map(fmt).join(' ; ') : 'Sin moda'} note={s.modes.length ? 'Interpolada en la clase modal.' : 'Todas las clases tienen la misma frecuencia.'} procedure={pr.mode} />
      </Section>

      <Section title="Posición" aside={<NumberField label="Percentil:" value={p} onChange={setP} min={0} max={100} />}>
        <Stat label="Cuartil 1 (Q1)" value={fmt(s.quartiles[0])} procedure={pr.q1} />
        <Stat label="Cuartil 2 (Q2)" value={fmt(s.quartiles[1])} procedure={pr.median} />
        <Stat label="Cuartil 3 (Q3)" value={fmt(s.quartiles[2])} procedure={pr.q3} />
        <Stat label={`Percentil ${p} (P${p})`} value={fmt(percentile)} emphasis procedure={pr.percentile} />
        {s.deciles.map((d, i) => <Stat key={i} label={`Decil ${i + 1} (D${i + 1})`} value={fmt(d)} />)}
      </Section>

      <Section title="Dispersión">
        <Stat label="Rango" value={fmt(s.range)} note="Límite superior − límite inferior." />
        <Stat label={`Varianza ${sampleLabel}`} value={f(s.variance)} procedure={pr.variance} />
        <Stat label={`Desviación estándar ${sampleLabel}`} value={f(s.stdDev)} emphasis procedure={pr.stdDev} />
        <Stat label="Coeficiente de variación" value={s.coefficientOfVariation === null ? null : pct(s.coefficientOfVariation)} />
        <Stat label="Rango intercuartílico (RIC)" value={fmt(s.iqr)} />
        <Stat label="Desviación media" value={fmt(s.meanAbsoluteDeviation)} />
        <Stat label="Error estándar de la media" value={f(s.standardError)} />
      </Section>

      <Section title="Forma">
        <Stat label="Asimetría" value={f(s.skewness)} note={interpretSkewness(s.skewness)} />
        <Stat label="Curtosis (exceso)" value={f(s.kurtosis)} note={interpretKurtosis(s.kurtosis)} />
        <Stat label="Cantidad de datos (n)" value={fmt(s.n)} />
      </Section>

      <section className="flex flex-col gap-3" aria-label="Tabla de frecuencias">
        <h2 className="text-lg font-semibold">Tabla de frecuencias</h2>
        <FreqTable caption="Tabla de frecuencias por intervalos" firstHeader="Clase" rows={classRows(classes, fmt)} showMark />
      </section>
    </div>
  )
}
