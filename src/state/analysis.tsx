import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useSettings } from './settings'
import { detectDatasetKind, prepare, type Dataset, type InputMode, type PrepareResult, type Prepared, type Row } from '../lib/prepare'
import type { VariableKind } from '../lib/parse'
import type { VarianceKind } from '../lib/stats/descriptive'
import { analysisTitle, loadHistory, saveHistory, upsertEntry, type StoredAnalysis } from '../lib/history'

const KEY = 'eb-analysis'
const MODES: InputMode[] = ['tabla', 'lista', 'frecuencias', 'agrupados']
const INITIAL_ROWS = 5
/** Espera tras el último cambio antes de guardar en el historial (no escribir en cada tecla). */
const HISTORY_DEBOUNCE_MS = 1500

let seq = 0
const uid = (prefix: string) => `${prefix}${Date.now().toString(36)}${seq++}`
export const newRow = (cells: Record<string, string> = {}): Row => ({ ...cells, id: uid('r') })
export const emptyRows = (n = INITIAL_ROWS): Row[] => Array.from({ length: n }, () => newRow())

const fresh = (mode: InputMode = 'tabla'): StoredAnalysis => ({
  id: uid('a'),
  dataset: { mode, list: '', table: emptyRows(), freq: emptyRows(), classes: emptyRows() },
  kindOverride: null,
  order: [],
  varianceKind: 'sample',
})

function load(): StoredAnalysis {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null') as StoredAnalysis | null
    // Datos guardados con otra forma (corruptos o de otra versión) dejarían la app en blanco: se empieza de cero.
    const valid = s && MODES.includes(s.dataset?.mode) && Array.isArray(s.order)
      && (['table', 'freq', 'classes'] as const).every((k) => Array.isArray(s.dataset[k])) && typeof s.dataset.list === 'string'
    return valid ? { ...fresh(), ...s } : fresh()
  } catch {
    return fresh()
  }
}

export const countOf = (d: Prepared) =>
  d.type === 'raw' ? d.values.length : d.type === 'grouped' ? d.classes.reduce((a, c) => a + c.freq, 0) : d.categories.length

interface AnalysisCtx extends StoredAnalysis {
  detectedKind: VariableKind
  kind: VariableKind
  result: PrepareResult
  setDataset: (patch: Partial<Dataset>) => void
  setKind: (k: VariableKind | null) => void
  setOrder: (order: string[]) => void
  setVarianceKind: (k: VarianceKind) => void
  reset: () => void
  /** Empieza un análisis nuevo (nueva entrada en el historial) con estos datos. */
  newAnalysis: (patch: Partial<Dataset>) => void
  /** Reabre un análisis guardado en el historial. */
  restore: (s: StoredAnalysis) => void
}

const Ctx = createContext<AnalysisCtx | null>(null)

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings()
  const [state, setState] = useState<StoredAnalysis>(load)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* sin almacenamiento: los datos viven solo en esta sesión */ }
  }, [state])

  const detectedKind = useMemo(() => detectDatasetKind(state.dataset, settings.decimal), [state.dataset, settings.decimal])
  const kind = state.kindOverride ?? detectedKind
  const result = useMemo(() => prepare(state.dataset, kind, settings.decimal), [state.dataset, kind, settings.decimal])

  // Guarda en el historial cada análisis con datos válidos; editar actualiza su misma entrada.
  useEffect(() => {
    if (!result.data) return
    const data = result.data
    const timer = setTimeout(() => {
      const now = new Date()
      const entry = { id: state.id, savedAt: now.toISOString(), title: analysisTitle(state.dataset, now), customTitle: false, kind, n: countOf(data), state }
      saveHistory(upsertEntry(loadHistory(), entry))
    }, HISTORY_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [state, kind, result.data])

  const value: AnalysisCtx = {
    ...state,
    detectedKind,
    kind,
    result,
    setDataset: (patch) => setState((s) => ({ ...s, dataset: { ...s.dataset, ...patch } })),
    setKind: (k) => setState((s) => ({ ...s, kindOverride: k })),
    setOrder: (order) => setState((s) => ({ ...s, order })),
    setVarianceKind: (varianceKind) => setState((s) => ({ ...s, varianceKind })),
    reset: () => setState((s) => fresh(s.dataset.mode)),
    newAnalysis: (patch) => setState((s) => {
      const f = fresh(patch.mode ?? s.dataset.mode)
      return { ...f, varianceKind: s.varianceKind, dataset: { ...f.dataset, ...patch } }
    }),
    restore: (s) => setState(s),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAnalysis() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAnalysis debe usarse dentro de AnalysisProvider')
  return ctx
}
