/**
 * Historial local de análisis (localStorage). Cada análisis tiene un id: al editarlo se actualiza
 * su misma entrada; un análisis nuevo (importar, foto, "Nuevo análisis") crea otra.
 */
import type { VariableKind } from './parse'
import type { Dataset } from './prepare'
import type { VarianceKind } from './stats/descriptive'

export interface StoredAnalysis {
  id: string
  dataset: Dataset
  kindOverride: VariableKind | null
  order: string[]
  varianceKind: VarianceKind
}

export interface HistoryEntry {
  id: string
  /** Fecha ISO 8601 de la última vez que se guardó. */
  savedAt: string
  title: string
  /** true si el usuario lo renombró: no se vuelve a poner el título automático. */
  customTitle: boolean
  kind: VariableKind
  n: number
  state: StoredAnalysis
}

export const HISTORY_KEY = 'eb-history'
export const MAX_ENTRIES = 30

export function analysisTitle(ds: Dataset, date: Date): string {
  if (ds.source) return `${ds.source.file.replace(/\.[^.]+$/, '')} · ${ds.source.column}`
  return `Análisis del ${formatDate(date)}`
}

/** "11 de nov de 2026, 9:30 a. m." */
export const formatDate = (date: Date) =>
  new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date)

/** Inserta o actualiza (mismo id) al inicio de la lista, conservando un título puesto por el usuario. */
export function upsertEntry(list: readonly HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  const prev = list.find((e) => e.id === entry.id)
  const merged = prev?.customTitle ? { ...entry, title: prev.title, customTitle: true } : entry
  return [merged, ...list.filter((e) => e.id !== entry.id)].slice(0, MAX_ENTRIES)
}

export const removeEntry = (list: readonly HistoryEntry[], id: string) => list.filter((e) => e.id !== id)

export const renameEntry = (list: readonly HistoryEntry[], id: string, title: string) =>
  list.map((e) => (e.id === id ? { ...e, title: title.trim() || e.title, customTitle: true } : e))

export function loadHistory(): HistoryEntry[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.filter((e) => e && typeof e.id === 'string' && e.state?.dataset) : []
  } catch {
    return []
  }
}

/**
 * Guarda la lista. Si no cabe en el almacenamiento del navegador, descarta los análisis más
 * antiguos hasta que quepa. Devuelve lo que quedó guardado.
 */
export function saveHistory(list: readonly HistoryEntry[]): HistoryEntry[] {
  for (let keep = list.length; keep >= 0; keep--) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, keep)))
      return list.slice(0, keep)
    } catch {
      // Cuota llena: se intenta de nuevo sin el más antiguo.
    }
  }
  return []
}
