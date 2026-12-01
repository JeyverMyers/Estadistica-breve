import { useMemo, useState } from 'react'
import { ChartCard } from '../components/charts/ChartCard'
import * as B from '../components/charts/builders'
import { Button, Card, PageHeader, StepLink } from '../components/ui'
import { MAX_SLICES } from '../lib/charts/palette'
import { boxStats, foldCategories } from '../lib/charts/series'
import { stemAndLeaf, stemLeafText } from '../lib/charts/stemLeaf'
import type { VariableKind } from '../lib/parse'
import { describe } from '../lib/stats/descriptive'
import { describeGrouped, groupData, sturges, type ClassInterval } from '../lib/stats/grouped'
import { frequencyTable, orderedCategories, paretoRows } from '../lib/stats/qualitative'
import { useAnalysis } from '../state/analysis'
import { NumberField, useFormatters } from './results/parts'

const MAX_DISCRETE_BARS = 20
const grid = 'grid gap-4 xl:grid-cols-2'

function modalClass(classes: ClassInterval[], fmt: (n: number) => string): string {
  const top = classes.reduce((a, b) => (b.freq > a.freq ? b : a))
  return `la clase con más datos es ${fmt(top.lower)} a ${fmt(top.upper)}, con ${fmt(top.freq)}`
}

function ClassCharts({ classes, approx }: { classes: ClassInterval[]; approx?: boolean }) {
  const { fmt } = useFormatters()
  const builds = useMemo(() => ({ h: B.histogram(classes), p: B.polygon(classes), o: B.ogive(classes) }), [classes])
  const n = classes.reduce((s, c) => s + c.freq, 0)
  const note = approx ? ' (datos agrupados)' : ''
  return (
    <>
      <ChartCard build={builds.h} defaults={{ title: `Histograma${note}`, x: 'Clases', y: 'Frecuencia' }} description={`Histograma con ${classes.length} clases; ${modalClass(classes, fmt)}.`} />
      <ChartCard build={builds.p} defaults={{ title: 'Polígono de frecuencias', x: 'Marca de clase', y: 'Frecuencia' }} description={`Línea que une las marcas de clase; ${modalClass(classes, fmt)}.`} />
      <ChartCard build={builds.o} defaults={{ title: 'Ojiva (frecuencia acumulada)', x: 'Límite superior de clase', y: 'Frecuencia acumulada' }} description={`Frecuencia acumulada que sube de 0 a ${fmt(n)}.`} />
    </>
  )
}

function StemLeafCard({ values }: { values: number[] }) {
  const { fmt } = useFormatters()
  const [copied, setCopied] = useState<string | null>(null)
  const text = useMemo(() => stemLeafText(stemAndLeaf(values), fmt), [values, fmt])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied('Copiado.')
    } catch {
      setCopied('No se pudo copiar; selecciona el texto y cópialo a mano.')
    }
  }
  return (
    <Card className="flex min-w-0 flex-col gap-3">
      <h2 className="font-bold">Diagrama de tallo y hojas</h2>
      <pre className="max-h-80 overflow-auto rounded-lg bg-slate-50 p-3 font-mono text-sm leading-relaxed dark:bg-slate-950" tabIndex={0} aria-label="Diagrama de tallo y hojas">{text}</pre>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={copy}>Copiar texto</Button>
        <span aria-live="polite" className="text-sm text-slate-600 dark:text-slate-300">{copied}</span>
      </div>
    </Card>
  )
}

function RawCharts({ values, kind }: { values: number[]; kind: VariableKind }) {
  const { fmt } = useFormatters()
  const [k, setK] = useState(() => sturges(values.length))
  const classes = useMemo(() => groupData(values, k), [values, k])
  const s = useMemo(() => describe(values, 'sample'), [values])
  const builds = useMemo(() => {
    const discrete = kind === 'discreta' ? frequencyTable(values) : null
    return {
      box: B.boxplot(boxStats(values, s)),
      dots: B.dotPlot(values),
      bars: discrete && discrete.rows.length <= MAX_DISCRETE_BARS
        ? { build: B.bars(discrete.rows.map((r) => fmt(r.value)), discrete.rows.map((r) => r.abs)), distinct: discrete.rows.length }
        : null,
    }
  }, [values, s, kind, fmt])

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-300">El histograma, el polígono y la ojiva usan {k} clases (Sturges sugiere {sturges(values.length)}).</p>
        <NumberField label="Número de clases:" value={k} onChange={setK} min={1} max={50} />
      </Card>
      <div className={grid}>
        <ClassCharts classes={classes} />
        <ChartCard build={builds.box} defaults={{ title: 'Diagrama de caja', x: 'Valor', y: '' }} description={`Caja de ${fmt(s.quartiles[0])} a ${fmt(s.quartiles[2])}, mediana ${fmt(s.median)}, ${s.outliers.values.length === 1 ? '1 valor atípico' : `${s.outliers.values.length} valores atípicos`}.`} />
        <ChartCard build={builds.dots} defaults={{ title: 'Diagrama de puntos', x: 'Valor', y: 'Repeticiones' }} description={`Cada punto es un dato; ${fmt(s.n)} datos entre ${fmt(s.min)} y ${fmt(s.max)}.`} />
        {builds.bars && <ChartCard build={builds.bars.build} defaults={{ title: 'Diagrama de barras', x: 'Valor', y: 'Frecuencia' }} description={`Frecuencia de cada valor; ${builds.bars.distinct} valores distintos.`} />}
        <StemLeafCard values={values} />
      </div>
    </div>
  )
}

function GroupedCharts({ classes }: { classes: ClassInterval[] }) {
  const { fmt } = useFormatters()
  const box = useMemo(() => {
    const s = describeGrouped(classes, 'sample')
    return { build: B.boxplot({ min: s.min, max: s.max, q1: s.quartiles[0], median: s.median, q3: s.quartiles[2], mean: s.mean, outliers: [] }), s }
  }, [classes])
  return (
    <div className={grid}>
      <ClassCharts classes={classes} approx />
      <ChartCard build={box.build} defaults={{ title: 'Diagrama de caja (aproximado)', x: 'Valor', y: '' }} description={`Cuartiles interpolados: Q1 ${fmt(box.s.quartiles[0])}, mediana ${fmt(box.s.median)}, Q3 ${fmt(box.s.quartiles[2])}.`} />
    </div>
  )
}

function CategoricalCharts({ categories, ordinal }: { categories: string[]; ordinal: boolean }) {
  const { order } = useAnalysis()
  const { fmt } = useFormatters()
  const t = useMemo(() => frequencyTable(categories, ordinal ? orderedCategories(categories, order) : undefined), [categories, ordinal, order])
  const builds = useMemo(() => {
    const slices = foldCategories(t.rows, MAX_SLICES)
    const p = paretoRows(t.rows)
    return {
      bars: B.bars(t.rows.map((r) => r.value), t.rows.map((r) => r.abs)),
      pie: B.pie(slices.map((r) => r.label), slices.map((r) => r.abs)),
      pareto: B.pareto(p.map((r) => r.value), p.map((r) => r.rel), p.map((r) => r.cumRel)),
    }
  }, [t])
  const top = t.modes.length ? `la más frecuente es ${t.modes.join(' y ')}` : 'todas tienen la misma frecuencia'
  return (
    <div className={grid}>
      <ChartCard build={builds.bars} defaults={{ title: 'Diagrama de barras', x: 'Categoría', y: 'Frecuencia' }} description={`${fmt(t.rows.length)} categorías; ${top}.`} />
      <ChartCard build={builds.pie} axes={false} defaults={{ title: 'Diagrama circular', x: '', y: '' }} description={`Porcentaje de cada categoría; ${top}.${t.rows.length > MAX_SLICES ? ' Las menos frecuentes se agrupan en "Otros".' : ''}`} />
      <ChartCard build={builds.pareto} defaults={{ title: 'Diagrama de Pareto', x: 'Categoría', y: 'Porcentaje' }} description={`Categorías de mayor a menor con su porcentaje acumulado; ${top}.`} />
    </div>
  )
}

export default function Graficos() {
  const { result, kind } = useAnalysis()
  const data = result.data

  return (
    <section aria-labelledby="screen-title" className="flex flex-col gap-5">
      <PageHeader title="Gráficos" description="Edita el título y los ejes de cada gráfico y descárgalo como imagen PNG." />
      {!data && (
        <Card className="flex flex-col items-start gap-3">
          <p>Todavía no hay datos válidos para graficar.</p>
          <StepLink href="#datos">Ir a los datos</StepLink>
        </Card>
      )}
      {data?.type === 'raw' && <RawCharts values={data.values} kind={kind} />}
      {data?.type === 'grouped' && <GroupedCharts classes={data.classes} />}
      {data?.type === 'categorical' && <CategoricalCharts categories={data.categories} ordinal={kind === 'ordinal'} />}
      {data && <div className="flex justify-end"><StepLink href="#exportar">Exportar</StepLink></div>}
    </section>
  )
}
