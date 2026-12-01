// Iconos de trazo (estilo Lucide) dibujados inline para no añadir una dependencia.
const PATHS = {
  datos: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18',
  variable: 'M4 7V4h16v3M9 20h6M12 4v16',
  resultados: 'M9 7h6M9 12h6M9 17h3M5 3h14v18H5z',
  graficos: 'M3 3v18h18M7 16v-4M12 16V8M17 16v-7',
  exportar: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  historial: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 3',
  ajustes: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M14 4v4M8 10v4M16 16v4',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, className = 'size-6' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
