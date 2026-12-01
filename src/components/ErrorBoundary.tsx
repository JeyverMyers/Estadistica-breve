import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Alert, buttonClass } from './ui'

interface State { error: Error | null }

/**
 * Si una pantalla falla al dibujarse (un cálculo inesperado o un gráfico que no se descargó
 * por falta de conexión), muestra un mensaje en lugar de dejar la app en blanco.
 * React solo ofrece esto con componentes de clase.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error en pantalla:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    const offline = !navigator.onLine
    return (
      <section className="flex flex-col items-start gap-4" role="alert">
        <h1 className="text-2xl font-bold tracking-tight">Algo salió mal</h1>
        <Alert
          tone="error"
          title="No pudimos mostrar esta pantalla"
          items={[
            offline
              ? 'Parece que no tienes conexión y esta parte de la app aún no estaba guardada en el dispositivo. Conéctate e inténtalo de nuevo.'
              : 'Ocurrió un error inesperado. Tus datos siguen guardados en este dispositivo.',
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonClass('primary')} onClick={() => location.reload()}>Recargar</button>
          <a href="#datos" className={buttonClass('secondary')} onClick={() => this.setState({ error: null })}>Volver a los datos</a>
        </div>
      </section>
    )
  }
}
