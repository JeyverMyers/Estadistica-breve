import { Alert, Card, PageHeader, StepLink } from '../components/ui'
import { isQuantitative } from '../lib/parse'
import { useAnalysis } from '../state/analysis'
import { CategoricalResults } from './results/Categorical'
import { GroupedResults } from './results/Grouped'
import { QuantitativeResults } from './results/Quantitative'
import { KIND_LABELS } from './Variable'

export function Resultados() {
  const { result, kind } = useAnalysis()
  const data = result.data

  if (!data) {
    return (
      <section aria-labelledby="screen-title" className="flex flex-col gap-5">
        <PageHeader title="Resultados" />
        <Card className="flex flex-col items-start gap-3">
          <p className="text-slate-700 dark:text-slate-200">Todavía no hay datos válidos para calcular.</p>
          <Alert tone="error" items={result.errors.filter((e) => !e.startsWith('Aún no hay datos'))} />
          <StepLink href="#datos">Ir a los datos</StepLink>
        </Card>
      </section>
    )
  }

  return (
    <section aria-labelledby="screen-title" className="flex flex-col gap-5">
      <PageHeader title="Resultados" description={`Variable ${KIND_LABELS[kind].toLowerCase()}.`}>
        <a href="#variable" className="text-sm font-medium text-brand-700 underline-offset-4 hover:underline dark:text-brand-100">Cambiar tipo de variable</a>
      </PageHeader>
      <Alert tone="warning" items={result.warnings} />

      {data.type === 'raw' && isQuantitative(kind) && <QuantitativeResults values={data.values} weights={data.weights} kind={kind} />}
      {data.type === 'grouped' && <GroupedResults classes={data.classes} />}
      {data.type === 'categorical' && <CategoricalResults categories={data.categories} ordinal={kind === 'ordinal'} />}

      <div className="flex justify-end">
        <StepLink href="#graficos">Ver gráficos</StepLink>
      </div>
    </section>
  )
}
