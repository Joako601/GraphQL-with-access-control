import { useCallback } from 'react'
import { ChevronDown } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { RiskPanel } from '@/components/dashboard/RiskPanel'
import { KpiCards } from '@/components/dashboard/KpiCards'
import { useFreshQuery } from '@/hooks/useApiQuery'
import type { GeneralBalance } from '@/lib/api'
import { formatMoney } from '@/lib/format'
import type { PeriodQuery } from '@/lib/period'
import { fetchCompanySeries, sameAmount } from '@/lib/series'
import { ChartSkeleton, EmptySeriesNote, MatchCheck, SeriesError } from './ChartParts'
import { CompanyFinancialChart, type CompanyChartMode } from './CompanyFinancialChart'
import { CompanyBreakdown } from './CompanyBreakdown'
import './company-charts.css'

const MODES: { value: CompanyChartMode; label: string }[] = [
  { value: 'all', label: 'Todo' },
  { value: 'flow', label: 'Movimientos' },
  { value: 'balance', label: 'Saldo' },
]

export function CompanyView({ token, query, balance, mode, onModeChange, onUnauthenticated }: {
  token: string; query: PeriodQuery; balance: GeneralBalance
  mode: CompanyChartMode; onModeChange: (mode: CompanyChartMode) => void; onUnauthenticated: () => void
}) {
  const fetcher = useCallback(() => fetchCompanySeries(token, query.period), [token, query])
  const { state, reload } = useFreshQuery(fetcher, onUnauthenticated)
  const series = state.status === 'success' ? state.data : null
  const last = series?.points.at(-1)?.balance ?? series?.openingBalance
  const reconciled = series && last !== undefined
    ? sameAmount(series.openingBalance, balance.openingBalance) && sameAmount(last, balance.closingBalance)
    : null

  return (
    <div className="@container/company min-w-0 space-y-3 sm:space-y-4">
      <section aria-label="Indicadores generales"><KpiCards data={balance} /></section>
      <Card aria-labelledby="cash-flow-title"
        className="grid min-w-0 gap-0 rounded-lg border border-border p-0 ring-0 @5xl/company:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0 space-y-4 p-3 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 id="cash-flow-title" className="text-lg leading-tight font-semibold tracking-tight sm:text-xl">Flujo de caja</h2>
            <div role="group" aria-label="Series visibles" className="company-segments company-series-switch">
              <span aria-hidden="true" style={{ translate: `${MODES.findIndex(({ value }) => value === mode) * 100}%` }} />
              {MODES.map(({ value, label }) => (
                <button key={value} type="button" aria-pressed={mode === value} onClick={() => onModeChange(value)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {state.status === 'loading' && <ChartSkeleton />}
          <SeriesError state={state} onRetry={reload} />
          {series && (
            <>
              <EmptySeriesNote series={series} />
              <CompanyFinancialChart points={series.points} mode={mode} />
            </>
          )}
        </div>
        <div className="grid min-w-0 content-start divide-y divide-border border-t border-border @3xl/company:grid-cols-2 @3xl/company:divide-x @3xl/company:divide-y-0 @5xl/company:grid-cols-1 @5xl/company:divide-x-0 @5xl/company:divide-y @5xl/company:border-t-0 @5xl/company:border-l">
          <RiskPanel data={balance} />
          {reconciled !== null && last !== undefined && (
            <details className="group min-w-0 p-4" open={!reconciled}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                Conciliación del saldo
                <ChevronDown className="size-4 text-muted-foreground motion-safe:transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="mt-3">
                <MatchCheck ok={reconciled}>
                  Saldo inicial <b>{formatMoney(balance.openingBalance)}</b> MXN · Último punto <b>{formatMoney(last)}</b> MXN ·
                  Saldo final del resumen <b>{formatMoney(balance.closingBalance)}</b> MXN.
                </MatchCheck>
              </div>
            </details>
          )}
        </div>
      </Card>
      <CompanyBreakdown data={balance} />
    </div>
  )
}
