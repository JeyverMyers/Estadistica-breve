import type { ButtonHTMLAttributes, ReactNode } from 'react'

/** Componentes de interfaz compartidos por todas las pantallas. */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 disabled:bg-slate-300 disabled:text-slate-600 dark:disabled:bg-slate-700 dark:disabled:text-slate-400',
  secondary: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
  ghost: 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
  danger: 'text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950',
}
export const buttonClass = (variant: Variant = 'primary') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition-colors disabled:cursor-not-allowed ${VARIANTS[variant]}`

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={`${buttonClass(variant)} ${className}`} {...props} />
}

/** Enlace con aspecto de botón para avanzar de paso. */
export function StepLink({ href, children, disabled }: { href: string; children: ReactNode; disabled?: boolean }) {
  if (disabled) return <span aria-disabled="true" className={`${buttonClass('primary')} cursor-not-allowed bg-slate-300 text-slate-600 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-400`}>{children}</span>
  return <a href={href} className={buttonClass('primary')}>{children} <span aria-hidden="true">→</span></a>
}

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 id="screen-title" className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-slate-600 dark:text-slate-300">{description}</p>}
      </div>
      {children}
    </header>
  )
}

export interface Choice<T extends string> { value: T; label: string; disabled?: boolean; hint?: string }

/** Grupo de opciones exclusivas (radio) con aspecto de botones grandes. */
export function Segmented<T extends string>({ legend, name, options, value, onChange, hideLegend }: {
  legend: string; name: string; options: Choice<T>[]; value: T; onChange: (v: T) => void; hideLegend?: boolean
}) {
  return (
    <fieldset>
      <legend className={hideLegend ? 'sr-only' : 'mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200'}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const checked = o.value === value
          return (
            <label
              key={o.value}
              title={o.hint}
              className={`flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-amber-500 ${
                o.disabled ? 'cursor-not-allowed border-dashed border-slate-300 text-slate-500 dark:border-slate-700 dark:text-slate-400'
                : checked ? 'cursor-pointer border-brand-700 bg-brand-50 text-brand-800 dark:bg-brand-800/30 dark:text-brand-100'
                : 'cursor-pointer border-slate-300 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'}`}
            >
              <input type="radio" name={name} checked={checked} disabled={o.disabled} onChange={() => onChange(o.value)} className="sr-only" />
              {o.label}
              {o.hint && o.disabled && <span className="text-xs">({o.hint})</span>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

const TONES = {
  error: { box: 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100', title: 'Revisa estos datos' },
  warning: { box: 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100', title: 'Ten en cuenta' },
  success: { box: 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100', title: '' },
}

export function Alert({ tone, items, title }: { tone: keyof typeof TONES; items: string[]; title?: string }) {
  if (items.length === 0) return null
  const t = TONES[tone]
  const heading = title ?? t.title
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${t.box}`}>
      {heading && <p className="font-semibold">{heading}</p>}
      {items.length === 1 && !heading ? <p>{items[0]}</p> : (
        <ul className="mt-1 list-disc space-y-1 pl-5">{items.map((m) => <li key={m}>{m}</li>)}</ul>
      )}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 ${className}`}>{children}</div>
}
