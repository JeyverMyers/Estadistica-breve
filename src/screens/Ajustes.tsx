import { Card, PageHeader, Segmented } from '../components/ui'
import { formatNumber } from '../lib/format'
import { useSettings } from '../state/settings'

export function Ajustes() {
  const { settings, update } = useSettings()

  return (
    <section aria-labelledby="screen-title" className="flex flex-col gap-4">
      <PageHeader title="Ajustes" />
      <Card>
        <Segmented
          legend="Tema"
          name="theme"
          value={settings.theme}
          onChange={(theme) => update({ theme })}
          options={[{ value: 'system', label: 'Automático' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }]}
        />
      </Card>
      <Card>
        <Segmented
          legend="Separador decimal"
          name="decimal"
          value={settings.decimal}
          onChange={(decimal) => update({ decimal })}
          options={[{ value: ',', label: `Coma (${formatNumber(1234.5, ',')})` }, { value: '.', label: `Punto (${formatNumber(1234.5, '.')})` }]}
        />
      </Card>
    </section>
  )
}
