import { lazy, Suspense, useEffect, useState } from 'react'
import { Layout, type NavItem } from './components/Layout'
import { Ajustes } from './screens/Ajustes'
import { Datos } from './screens/Datos'
import { Variable } from './screens/Variable'
import { Resultados } from './screens/Resultados'
import { Historial } from './screens/Historial'
import { ErrorBoundary } from './components/ErrorBoundary'

// Chart.js, jsPDF y SheetJS pesan: se descargan solo al abrir Gráficos o Exportar.
const Graficos = lazy(() => import('./screens/Graficos'))
const Exportar = lazy(() => import('./screens/Exportar'))
const loading = <p role="status" className="text-slate-600 dark:text-slate-300">Cargando…</p>

const STEPS: NavItem[] = [
  { id: 'datos', label: 'Datos', icon: 'datos' },
  { id: 'variable', label: 'Variable', icon: 'variable' },
  { id: 'resultados', label: 'Resultados', icon: 'resultados' },
  { id: 'graficos', label: 'Gráficos', icon: 'graficos' },
  { id: 'exportar', label: 'Exportar', icon: 'exportar' },
]
const ROUTES = [...STEPS.map((s) => s.id), 'historial', 'ajustes']

// La ruta vive en el hash para que el botón "atrás" del celular funcione sin router.
const readHash = () => {
  const h = location.hash.slice(1)
  return ROUTES.includes(h) ? h : 'datos'
}

export function App() {
  const [route, setRoute] = useState(readHash)

  useEffect(() => {
    const onHash = () => setRoute(readHash())
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.getElementById('main')?.focus({ preventScroll: true })
    scrollTo(0, 0)
  }, [route])

  return (
    <Layout steps={STEPS} current={route} onNavigate={(id) => (location.hash = id)}>
      {/* key: al cambiar de pantalla se descarta un error anterior. */}
      <ErrorBoundary key={route}>
        {route === 'datos' && <Datos />}
        {route === 'variable' && <Variable />}
        {route === 'resultados' && <Resultados />}
        {route === 'graficos' && <Suspense fallback={loading}><Graficos /></Suspense>}
        {route === 'exportar' && <Suspense fallback={loading}><Exportar /></Suspense>}
        {route === 'historial' && <Historial />}
        {route === 'ajustes' && <Ajustes />}
      </ErrorBoundary>
    </Layout>
  )
}
