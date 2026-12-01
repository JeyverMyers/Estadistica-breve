import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export interface NavItem { id: string; label: string; icon: IconName }

interface Props {
  steps: NavItem[]
  current: string
  onNavigate: (id: string) => void
  children: ReactNode
}

const linkBase = 'flex items-center gap-3 rounded-xl font-medium transition-colors'
const activeCls = 'bg-brand-50 text-brand-800 dark:bg-brand-800/30 dark:text-brand-100'
const idleCls = 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'

export function Layout({ steps, current, onNavigate, children }: Props) {
  const stepIndex = steps.findIndex((s) => s.id === current)

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-slate-900">
        Saltar al contenido
      </a>

      {/* Lateral en PC */}
      <aside className="sticky top-0 hidden h-dvh border-r border-slate-200 bg-white p-5 md:flex md:flex-col md:gap-6 dark:border-slate-800 dark:bg-slate-900">
        <Brand />
        <nav aria-label="Pasos del análisis">
          <ol className="flex flex-col gap-1">
            {steps.map((s, i) => {
              const active = s.id === current
              const badge = active ? 'bg-brand-700 text-white' : i < stepIndex ? 'bg-brand-100 text-brand-800' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => onNavigate(s.id)} aria-current={active ? 'step' : undefined} className={`${linkBase} w-full px-3 py-2.5 text-left ${active ? activeCls : idleCls}`}>
                    <span className={`grid size-7 place-items-center rounded-full text-sm ${badge}`}>{i + 1}</span>
                    {s.label}
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>
        <div className="mt-auto flex flex-col gap-1">
          {(['historial', 'ajustes'] as const).map((id) => (
            <button key={id} type="button" onClick={() => onNavigate(id)} aria-current={current === id ? 'page' : undefined} className={`${linkBase} px-3 py-2.5 ${current === id ? activeCls : idleCls}`}>
              <Icon name={id} className="size-5" />
              {id === 'historial' ? 'Historial' : 'Ajustes'}
            </button>
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Encabezado en celular */}
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/90">
          <Brand />
          <div className="flex gap-1">
            {(['historial', 'ajustes'] as const).map((id) => (
              <button key={id} type="button" onClick={() => onNavigate(id)} aria-label={id === 'historial' ? 'Historial' : 'Ajustes'} aria-current={current === id ? 'page' : undefined} className={`grid size-11 place-items-center rounded-xl ${current === id ? activeCls : idleCls}`}>
                <Icon name={id} />
              </button>
            ))}
          </div>
        </header>

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 focus:outline-none md:px-8 md:pb-10">
          {children}
        </main>

        {/* Navegación inferior en celular */}
        <nav aria-label="Pasos del análisis" className="pb-safe fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white md:hidden dark:border-slate-800 dark:bg-slate-900">
          <ol className="grid grid-cols-5">
            {steps.map((s) => {
              const active = s.id === current
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => onNavigate(s.id)} aria-current={active ? 'step' : undefined} className={`flex min-h-16 w-full flex-col items-center justify-center gap-1 text-xs font-medium ${active ? 'text-brand-700 dark:text-brand-100' : 'text-slate-600 dark:text-slate-400'}`}>
                    <Icon name={s.icon} />
                    {s.label}
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>
      </div>
    </div>
  )
}

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="size-8" />
      <span className="text-lg font-bold tracking-tight">Estadística Breve</span>
    </div>
  )
}
