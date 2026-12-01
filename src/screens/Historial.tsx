import { useState } from 'react'
import { Button, Card, PageHeader, StepLink } from '../components/ui'
import { formatDate, loadHistory, removeEntry, renameEntry, saveHistory, type HistoryEntry } from '../lib/history'
import { useAnalysis } from '../state/analysis'
import { KIND_LABELS } from './Variable'

export function Historial() {
  const { id: currentId, restore } = useAnalysis()
  const [entries, setEntries] = useState<HistoryEntry[]>(loadHistory)
  const [editing, setEditing] = useState<{ id: string; title: string } | null>(null)

  const persist = (next: HistoryEntry[]) => setEntries(saveHistory(next))

  const open = (e: HistoryEntry) => {
    restore(e.state)
    location.hash = 'resultados'
  }

  if (entries.length === 0) {
    return (
      <section aria-labelledby="screen-title" className="flex flex-col gap-5">
        <PageHeader title="Historial" />
        <Card className="flex flex-col items-start gap-3">
          <p>Aún no hay análisis guardados. Cada análisis con datos válidos se guarda solo en este dispositivo.</p>
          <StepLink href="#datos">Empezar un análisis</StepLink>
        </Card>
      </section>
    )
  }

  return (
    <section aria-labelledby="screen-title" className="flex flex-col gap-5">
      <PageHeader title="Historial" description="Tus análisis se guardan automáticamente en este dispositivo (máximo 30).">
        <Button variant="danger" onClick={() => confirm('¿Borrar todo el historial? No se puede deshacer.') && persist([])}>Borrar todo</Button>
      </PageHeader>

      <ul className="flex flex-col gap-3">
        {entries.map((e) => (
          <li key={e.id}>
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                {editing?.id === e.id ? (
                  <form className="flex flex-wrap gap-2" onSubmit={(ev) => { ev.preventDefault(); persist(renameEntry(entries, e.id, editing.title)); setEditing(null) }}>
                    <label className="sr-only" htmlFor={`t-${e.id}`}>Nuevo nombre</label>
                    <input id={`t-${e.id}`} autoFocus value={editing.title} onChange={(ev) => setEditing({ id: e.id, title: ev.target.value })}
                      className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 focus:border-brand-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950" />
                    <Button type="submit">Guardar</Button>
                    <Button variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button>
                  </form>
                ) : (
                  <h2 className="font-semibold break-words">
                    {e.title}
                    {e.id === currentId && <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-800 dark:bg-brand-800/30 dark:text-brand-100">Abierto ahora</span>}
                  </h2>
                )}
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {KIND_LABELS[e.kind]} · {e.n.toLocaleString('es-CO')} datos · {formatDate(new Date(e.savedAt))}
                </p>
              </div>
              {editing?.id !== e.id && (
                <div className="flex flex-wrap gap-1">
                  <Button onClick={() => open(e)}>Abrir</Button>
                  <Button variant="ghost" onClick={() => setEditing({ id: e.id, title: e.title })}>Renombrar</Button>
                  <Button variant="danger" onClick={() => confirm(`¿Eliminar «${e.title}» del historial?`) && persist(removeEntry(entries, e.id))}>Eliminar</Button>
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
