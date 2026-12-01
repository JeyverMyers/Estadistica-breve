import { useId, useRef } from 'react'
import type { Procedure } from '../lib/procedure'

/** Botón "Ver procedimiento" que abre un diálogo nativo (atrapa el foco y se cierra con Esc). */
export function ProcedureButton({ procedure }: { procedure: Procedure }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="mt-1 inline-flex min-h-9 items-center self-start rounded-lg px-2 text-xs font-semibold text-brand-700 underline-offset-4 hover:bg-brand-50 hover:underline dark:text-brand-100 dark:hover:bg-brand-800/30"
      >
        Ver procedimiento
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 dark:bg-slate-900 dark:text-slate-100"
      >
        <div className="flex flex-col gap-4 p-5">
          <h2 id={titleId} className="text-lg font-bold">{procedure.title}</h2>
          <div>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Fórmula</p>
            <p className="mt-1 rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm break-words dark:bg-slate-800">{procedure.formula}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Paso a paso</p>
            <ol className="mt-1 list-decimal space-y-2 pl-5 text-sm leading-relaxed break-words">
              {procedure.steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <p className="rounded-lg border border-brand-600/40 bg-brand-50 px-3 py-2 font-semibold tabular-nums dark:bg-brand-800/20">Resultado: {procedure.result}</p>
          <form method="dialog" className="flex justify-end">
            <button autoFocus className="min-h-11 rounded-xl bg-brand-700 px-5 font-semibold text-white hover:bg-brand-800">Cerrar</button>
          </form>
        </div>
      </dialog>
    </>
  )
}
