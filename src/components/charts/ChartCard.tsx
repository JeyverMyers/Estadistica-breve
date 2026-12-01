import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { chartTheme } from '../../lib/charts/palette'
import { useSettings } from '../../state/settings'
import { Button, Card } from '../ui'
import type { Build, Texts } from './builders'
import { Chart, downloadDataUrl, slug } from './render'

/** Tema oscuro activo (la clase `dark` en <html> la pone SettingsProvider). */
function useIsDark(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const obs = new MutationObserver(cb)
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
      return () => obs.disconnect()
    },
    () => document.documentElement.classList.contains('dark'),
  )
}

interface Props {
  build: Build
  defaults: Texts
  /** Descripción para lectores de pantalla: qué muestra el gráfico. */
  description: string
  axes?: boolean
}

export function ChartCard({ build, defaults, description, axes = true }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const chartRef = useRef<Chart | null>(null)
  const [texts, setTexts] = useState<Texts>(defaults)
  const [error, setError] = useState<string | null>(null)
  const dark = useIsDark()
  const { settings } = useSettings()
  const id = useId()

  useEffect(() => {
    if (!canvasRef.current) return
    try {
      chartRef.current = new Chart(canvasRef.current, build(chartTheme(dark, settings.decimal === ',' ? 'es-CO' : 'en-US'), texts))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo dibujar el gráfico.')
    }
    return () => { chartRef.current?.destroy(); chartRef.current = null }
  }, [build, dark, settings.decimal, texts])

  const download = () => {
    const chart = chartRef.current
    if (chart) downloadDataUrl(chart.toBase64Image('image/png', 1), `${slug(texts.title)}.png`)
  }

  const field = (key: keyof Texts, label: string) => (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-slate-600 dark:text-slate-300">{label}</span>
      <input value={texts[key]} onChange={(e) => setTexts({ ...texts, [key]: e.target.value })} className="h-11 rounded-lg border border-slate-300 bg-white px-2 focus:border-brand-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950" />
    </label>
  )

  return (
    <Card className="flex min-w-0 flex-col gap-3">
      <div className="relative h-72 md:h-80">
        <canvas ref={canvasRef} role="img" aria-label={`${texts.title}. ${description}`} aria-describedby={id}>{description}</canvas>
        {error && <p role="alert" className="absolute inset-0 grid place-items-center text-sm text-red-700 dark:text-red-300">{error}</p>}
      </div>
      <p id={id} className="sr-only">{description}</p>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <details className="min-w-0 flex-1">
          <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-lg px-2 text-sm font-medium text-brand-700 hover:bg-slate-100 dark:text-brand-100 dark:hover:bg-slate-800">Editar título y ejes</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {field('title', 'Título')}
            {axes && field('x', 'Eje horizontal')}
            {axes && field('y', 'Eje vertical')}
          </div>
        </details>
        <Button variant="secondary" onClick={download}>Descargar PNG</Button>
      </div>
    </Card>
  )
}
