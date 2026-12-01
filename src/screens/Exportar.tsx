import { useId, useMemo, useState } from 'react'
import { downloadDataUrl, renderChartImage, slug } from '../components/charts/render'
import { Alert, Button, Card, PageHeader, StepLink } from '../components/ui'
import { downloadExcel } from '../lib/export/excel'
import { downloadPdf } from '../lib/export/pdf'
import { buildReport, type ReportChart } from '../lib/export/report'
import { analysisTitle, formatDate } from '../lib/history'
import { useAnalysis } from '../state/analysis'
import { useSettings } from '../state/settings'
import { useFormatters } from './results/parts'
import { KIND_LABELS } from './Variable'

type Busy = 'pdf' | 'excel' | null

export default function Exportar() {
  const { result, kind, varianceKind, order, dataset } = useAnalysis()
  const { decimal } = useSettings().settings
  const { fmt, pct } = useFormatters()
  const [title, setTitle] = useState(() => analysisTitle(dataset, new Date()))
  const [busy, setBusy] = useState<Busy>(null)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const titleId = useId()
  const locale = decimal === ',' ? 'es-CO' : 'en-US'
  const data = result.data

  const report = useMemo(
    () => (data ? buildReport({ title: title.trim() || 'Análisis estadístico', data, kind, kindLabel: KIND_LABELS[kind], varianceKind, order, fmt, pct }) : null),
    [data, title, kind, varianceKind, order, fmt, pct],
  )

  if (!report) {
    return (
      <section aria-labelledby="screen-title" className="flex flex-col gap-5">
        <PageHeader title="Exportar" />
        <Card className="flex flex-col items-start gap-3">
          <p>Todavía no hay datos válidos para exportar.</p>
          <StepLink href="#datos">Ir a los datos</StepLink>
        </Card>
      </section>
    )
  }

  const image = (c: ReportChart, type: 'image/png' | 'image/jpeg' = 'image/png') => renderChartImage(c.build, { title: c.title, x: c.x, y: c.y }, locale, type)

  const run = async (kindOf: Exclude<Busy, null>, task: () => Promise<void>, done: string) => {
    setBusy(kindOf)
    setMessage(null)
    try {
      await task()
      setMessage({ tone: 'success', text: done })
    } catch (e) {
      setMessage({ tone: 'error', text: `No se pudo generar el archivo. ${e instanceof Error ? e.message : ''}`.trim() })
    } finally {
      setBusy(null)
    }
  }

  const pdf = () => run('pdf', () => {
    const images = report.charts.map((c) => ({ title: c.title, dataUrl: image(c, 'image/jpeg') }))
    return downloadPdf(report, images, fmt, formatDate(new Date()), `${slug(report.title)}.pdf`)
  }, 'Listo: el PDF se descargó.')

  const excel = () => run('excel', () => downloadExcel(report, formatDate(new Date()), `${slug(report.title)}-resultados.xlsx`), 'Listo: el Excel se descargó.')

  return (
    <section aria-labelledby="screen-title" className="flex flex-col gap-5">
      <PageHeader title="Exportar" description={report.subtitle} />

      <Card className="flex flex-col gap-2">
        <label htmlFor={titleId} className="text-sm font-semibold">Título del reporte</label>
        <input id={titleId} value={title} onChange={(e) => setTitle(e.target.value)} className="h-11 rounded-lg border border-slate-300 bg-white px-3 focus:border-brand-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950" />
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Reporte en PDF</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">Resumen, todas las medidas, tabla de frecuencias, {report.charts.length} gráficos y los datos analizados.</p>
          <Button onClick={pdf} disabled={busy !== null} className="self-start">{busy === 'pdf' ? 'Generando PDF…' : 'Descargar PDF'}</Button>
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Resultados en Excel</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">Hojas «Resumen», «Frecuencias» y «Datos», con números que puedes seguir usando en fórmulas.</p>
          <Button onClick={excel} disabled={busy !== null} variant="secondary" className="self-start">{busy === 'excel' ? 'Generando Excel…' : 'Descargar Excel'}</Button>
        </Card>
      </div>

      {message && <Alert tone={message.tone} items={[message.text]} title={message.tone === 'error' ? 'Algo salió mal' : ''} />}

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Gráficos en PNG</h2>
        <ul className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
          {report.charts.map((c) => (
            <li key={c.title} className="flex items-center justify-between gap-3 py-2">
              <span>{c.title}</span>
              <Button variant="secondary" onClick={() => downloadDataUrl(image(c), `${slug(c.title)}.png`)}>PNG</Button>
            </li>
          ))}
        </ul>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          ¿Quieres otros gráficos o cambiar sus títulos? Hazlo en <a href="#graficos" className="font-medium text-brand-700 underline underline-offset-4 dark:text-brand-100">Gráficos</a> y descárgalos desde allí.
        </p>
      </Card>
    </section>
  )
}
