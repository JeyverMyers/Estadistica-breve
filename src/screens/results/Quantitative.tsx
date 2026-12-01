import { useMemo, useState } from 'react'
import { describe, quantile, weightedMean } from '../../lib/stats/descriptive'
import { groupData, sturges, type ClassInterval } from '../../lib/stats/grouped'
import { interpretKurtosis, interpretSkewness } from '../../lib/stats/interpret'
import { frequencyTable } from '../../lib/stats/qualitative'
import { quantitativeSummary } from '../../lib/summary'
import { quantileProcedure, rawProcedures } from '../../lib/procedure'
import type { VariableKind } from '../../lib/parse'
import { useAnalysis } from '../../state/analysis'
import { FreqTable, NumberField, Section, Stat, SummaryBox, useFormatters, VarianceToggle, type FreqRowView } from './parts'

/** Con más valores distintos que esto, una variable discreta se resume en intervalos. */
const MAX_DISCRETE_ROWS = 20
const MAX_OUTLIERS_SHOWN = 20

export function classRows(classes: ClassInterval[], fmt: (n: number) => string): FreqRowView[] {
  const n = classes.reduce((s, c) => s + c.freq, 0)
  let cum = 0
  return classes.map((c, i) => {
    cum += c.freq
    const close = i === classes.length - 1 ? ']' : ')'
    return { label: `[${fmt(c.lower)} ; ${fmt(c.upper)}${close}`, mark: fmt((c.lower + c.upper) / 2), abs: c.freq, rel: c.freq / n, cumAbs: cum, cumRel: cum / n }
  })
}

function safeWeightedMean(values: number[], weights: number[]): { value: number | null; note?: string } {
  try {
    return { value: weightedMean(values, weights) }
  } catch (e) {
    return { value: null, note: e instanceof Error ? e.message : undefined }
  }
}

export function QuantitativeResults({ values, weights, kind }: { values: number[]; weights: number[] | null; kind: VariableKind }) {
  const { varianceKind } = useAnalysis()
  const { fmt, pct } = useFormatters()
  const s = useMemo(() => describe(values, varianceKind), [values, varianceKind])
  const [p, setP] = useState(90)
  const [k, setK] = useState(() => sturges(values.length))
  const weighted = weights ? safeWeightedMean(values, weights) : null
  const f = (n: number | null) => (n === null ? null : fmt(n))
  const discreteTable = kind === 'discreta' && new Set(values).size <= MAX_DISCRETE_ROWS
  const sampleLabel = varianceKind === 'sample' ? 'muestral' : 'poblacional'
  const needsTwo = varianceKind === 'sample' && s.n < 2 ? 'Se necesitan al menos 2 datos.' : undefined
  const freqRows: FreqRowView[] = discreteTable
    ? frequencyTable(values).rows.map((r) => ({ ...r, label: fmt(r.value) }))
    : classRows(groupData(values, k), fmt)
  const summary = quantitativeSummary({ ...s, outlierCount: s.outliers.values.length }, fmt)
  const outlierText = s.outliers.values.length
    ? s.outliers.values.slice(0, MAX_OUTLIERS_SHOWN).map(fmt).join(' ; ') + (s.outliers.values.length > MAX_OUTLIERS_SHOWN ? ' …' : '')
    : 'Ninguno'
  const pr = useMemo(
    () => rawProcedures(values, s, varianceKind, fmt, { p, weights, weightedMean: weighted?.value ?? null }),
    [values, s, varianceKind, fmt, p, weights, weighted?.value],
  )

  return (
    <div className="flex flex-col gap-8">
      <VarianceToggle />
      <SummaryBox lines={summary} />

      <Section title="Tendencia central">
        <Stat label="Media" value={fmt(s.mean)} emphasis procedure={pr.mean} />
        <Stat label="Mediana" value={fmt(s.median)} emphasis procedure={pr.median} />
        <Stat label={s.modes.length > 1 ? 'Modas' : 'Moda'} value={s.modes.length ? s.modes.map(fmt).join(' ; ') : 'Sin moda'} note={s.modes.length ? undefined : 'Todos los valores se repiten igual.'} procedure={pr.mode} />
        {weighted && <Stat label="Media ponderada" value={f(weighted.value)} note={weighted.note} procedure={pr.weightedMean} />}
        <Stat label="Media geométrica" value={f(s.geometricMean)} note={s.geometricMean === null ? 'Solo existe si todos los datos son positivos.' : undefined} procedure={pr.geometricMean} />
        <Stat label="Media armónica" value={f(s.harmonicMean)} note={s.harmonicMean === null ? 'Solo existe si todos los datos son positivos.' : undefined} procedure={pr.harmonicMean} />
      </Section>

      <Section title="Posición" aside={<NumberField label="Percentil:" value={p} onChange={setP} min={0} max={100} />}>
        <Stat label="Cuartil 1 (Q1)" value={fmt(s.quartiles[0])} note="25 % de los datos está por debajo." procedure={pr.q1} />
        <Stat label="Cuartil 2 (Q2)" value={fmt(s.quartiles[1])} note="Es la mediana." procedure={pr.q2} />
        <Stat label="Cuartil 3 (Q3)" value={fmt(s.quartiles[2])} note="75 % de los datos está por debajo." procedure={pr.q3} />
        <Stat label={`Percentil ${p} (P${p})`} value={fmt(quantile(values, p / 100))} note={`${p} % de los datos está por debajo.`} emphasis procedure={pr.percentile} />
        {s.deciles.map((d, i) => <Stat key={i} label={`Decil ${i + 1} (D${i + 1})`} value={fmt(d)} procedure={quantileProcedure(values, (i + 1) / 10, `Decil ${i + 1}`, `D${i + 1}`, fmt)} />)}
      </Section>

      <Section title="Dispersión">
        <Stat label="Rango" value={fmt(s.range)} note="Máximo − mínimo." procedure={pr.range} />
        <Stat label={`Varianza ${sampleLabel}`} value={f(s.variance)} note={needsTwo} procedure={pr.variance} />
        <Stat label={`Desviación estándar ${sampleLabel}`} value={f(s.stdDev)} note={needsTwo} emphasis procedure={pr.stdDev} />
        <Stat label="Coeficiente de variación" value={s.coefficientOfVariation === null ? null : pct(s.coefficientOfVariation)} note={s.coefficientOfVariation === null ? needsTwo ?? 'No aplica: la media es 0.' : undefined} procedure={pr.cv} />
        <Stat label="Rango intercuartílico (RIC)" value={fmt(s.iqr)} note="Q3 − Q1: el 50 % central." procedure={pr.iqr} />
        <Stat label="Desviación media" value={fmt(s.meanAbsoluteDeviation)} note="Promedio de distancias a la media." procedure={pr.mad} />
        <Stat label="Error estándar de la media" value={f(s.standardError)} note={s.standardError === null ? 'Se necesitan al menos 2 datos.' : undefined} procedure={pr.se} />
      </Section>

      <Section title="Forma">
        <Stat label="Asimetría" value={f(s.skewness)} note={interpretSkewness(s.skewness)} procedure={pr.skewness} />
        <Stat label="Curtosis (exceso)" value={f(s.kurtosis)} note={interpretKurtosis(s.kurtosis)} procedure={pr.kurtosis} />
      </Section>

      <Section title="Datos generales">
        <Stat label="Cantidad de datos (n)" value={fmt(s.n)} />
        <Stat label="Mínimo" value={fmt(s.min)} />
        <Stat label="Máximo" value={fmt(s.max)} />
        <Stat label="Suma" value={fmt(s.sum)} />
      </Section>

      <Section title="Valores atípicos (regla 1,5 × RIC)">
        <Stat label="Límite inferior" value={fmt(s.outliers.lowerFence)} />
        <Stat label="Límite superior" value={fmt(s.outliers.upperFence)} />
        <Stat label={`Atípicos (${s.outliers.values.length})`} value={outlierText} procedure={pr.outliers} />
      </Section>

      <section className="flex flex-col gap-3" aria-label="Tabla de frecuencias">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Tabla de frecuencias</h2>
            {!discreteTable && <p className="text-sm text-slate-600 dark:text-slate-300">Agrupada en {k} clases. La regla de Sturges sugiere {sturges(values.length)}.</p>}
          </div>
          {!discreteTable && <NumberField label="Número de clases:" value={k} onChange={setK} min={1} max={50} />}
        </div>
        <FreqTable caption="Tabla de frecuencias" firstHeader={discreteTable ? 'Valor' : 'Clase'} rows={freqRows} showMark={!discreteTable} />
      </section>
    </div>
  )
}
