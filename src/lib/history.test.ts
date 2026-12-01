import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { analysisTitle, loadHistory, MAX_ENTRIES, removeEntry, renameEntry, saveHistory, upsertEntry, type HistoryEntry } from './history'
import type { Dataset } from './prepare'

const ds: Dataset = { mode: 'lista', list: '1 2', table: [], freq: [], classes: [] }
const entry = (id: string, title = `T${id}`, extra: Partial<HistoryEntry> = {}): HistoryEntry => ({
  id, title, customTitle: false, savedAt: '2026-11-11T12:00:00.000Z', kind: 'discreta', n: 2,
  state: { id, dataset: ds, kindOverride: null, order: [], varianceKind: 'sample' }, ...extra,
})

describe('operaciones del historial', () => {
  it('inserta al inicio y actualiza la misma entrada por id', () => {
    const list = upsertEntry(upsertEntry([], entry('a')), entry('b'))
    expect(list.map((e) => e.id)).toEqual(['b', 'a'])
    const updated = upsertEntry(list, entry('a', 'nuevo', { n: 5 }))
    expect(updated.map((e) => [e.id, e.n])).toEqual([['a', 5], ['b', 2]])
  })
  it('conserva el título que puso el usuario', () => {
    const renamed = renameEntry([entry('a')], 'a', '  Notas 10A ')
    expect(renamed[0]).toMatchObject({ title: 'Notas 10A', customTitle: true })
    expect(upsertEntry(renamed, entry('a', 'automático'))[0].title).toBe('Notas 10A')
    expect(renameEntry([entry('a')], 'a', '   ')[0].title).toBe('Ta')
  })
  it('limita la cantidad de entradas', () => {
    const many = Array.from({ length: MAX_ENTRIES + 5 }, (_, i) => entry(String(i))).reduce(upsertEntry, [] as HistoryEntry[])
    expect(many).toHaveLength(MAX_ENTRIES)
    expect(many[0].id).toBe(String(MAX_ENTRIES + 4))
  })
  it('elimina', () => {
    expect(removeEntry([entry('a'), entry('b')], 'a').map((e) => e.id)).toEqual(['b'])
  })
  it('título automático con el archivo importado', () => {
    expect(analysisTitle({ ...ds, source: { file: 'notas.xlsx', sheet: 'H', column: 'Nota (B)', omitted: 0 } }, new Date())).toBe('notas · Nota (B)')
    expect(analysisTitle(ds, new Date(2026, 10, 11, 9, 30))).toMatch(/^Análisis del 11 de nov/)
  })
})

describe('almacenamiento', () => {
  let store: Record<string, string>
  beforeEach(() => {
    store = {}
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store[k] ?? null,
      // Simula una cuota que solo admite 2 entradas.
      setItem: (k: string, v: string) => { if (JSON.parse(v).length > 2) throw new Error('QuotaExceededError'); store[k] = v },
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('si no cabe, descarta los más antiguos', () => {
    const saved = saveHistory([entry('a'), entry('b'), entry('c')])
    expect(saved.map((e) => e.id)).toEqual(['a', 'b'])
    expect(loadHistory().map((e) => e.id)).toEqual(['a', 'b'])
  })
  it('ignora datos corruptos', () => {
    store['eb-history'] = '{no es json'
    expect(loadHistory()).toEqual([])
    store['eb-history'] = JSON.stringify([{ id: 1 }, entry('ok')])
    expect(loadHistory().map((e) => e.id)).toEqual(['ok'])
  })
})
