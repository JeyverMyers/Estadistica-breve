import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { SettingsProvider } from './state/settings'
import { AnalysisProvider } from './state/analysis'
import { App } from './App'
import './index.css'

registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <AnalysisProvider>
        <App />
      </AnalysisProvider>
    </SettingsProvider>
  </StrictMode>,
)
