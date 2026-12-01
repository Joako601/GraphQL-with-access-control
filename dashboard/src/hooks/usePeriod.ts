import { useCallback, useState } from 'react'
import { DEFAULT_PERIOD, type Period, type PeriodQuery } from '@/lib/period'

/** Un solo período para toda la aplicación (indicadores, tablas y gráficas). Se crea una vez, en AppShell. */
export function usePeriod() {
  const [query, setQuery] = useState<PeriodQuery>({ period: DEFAULT_PERIOD, version: 0 })
  const apply = useCallback((period: Period) => setQuery((q) => ({ period, version: q.version + 1 })), [])
  return { query, apply }
}
