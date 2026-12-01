import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { DecimalSeparator } from '../lib/format'

export type Theme = 'system' | 'light' | 'dark'
export interface Settings { theme: Theme; decimal: DecimalSeparator }

const KEY = 'eb-settings'
const DEFAULTS: Settings = { theme: 'system', decimal: ',' }

function load(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return DEFAULTS
  }
}

const Ctx = createContext<{ settings: Settings; update: (p: Partial<Settings>) => void } | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)) } catch { /* modo privado: solo se pierde la preferencia */ }
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const apply = () =>
      document.documentElement.classList.toggle('dark', settings.theme === 'dark' || (settings.theme === 'system' && mq.matches))
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [settings])

  return <Ctx.Provider value={{ settings, update: (p) => setSettings((s) => ({ ...s, ...p })) }}>{children}</Ctx.Provider>
}

export function useSettings() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSettings debe usarse dentro de SettingsProvider')
  return ctx
}
