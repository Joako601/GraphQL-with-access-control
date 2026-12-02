import { ChevronDown } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { RiskPanel } from '@/components/dashboard/RiskPanel'
import { KpiCards } from '@/components/dashboard/KpiCards'
import type { QueryState } from '@/hooks/useApiQuery'
import type { GeneralBalance } from '@/lib/api'
import { Money } from '@/components/dashboard/Money'
import { sameAmount, type CompanyFinancialSeries } from '@/lib/series'
import { ChartSkeleton, EmptySeriesNote, MatchCheck, SeriesError } from './ChartParts'
import { CompanyFinancialChart, type CompanyChartMode } from './CompanyFinancialChart'
import { CompanyBreakdown } from './CompanyBreakdown'
import './company-charts.css'

const MODES: { value: CompanyChartMode; label: string }[] = [
  { value: 'all', label: 'Todo' },
  { value: 'flow', label: 'Movimientos' },
  { value: 'balance', label: 'Saldo' },
]

export function CompanyView({ balance, state, mode, onModeChange, onRetry }: {
  balance: GeneralBalance | null; state: QueryState<CompanyFinancialSeries>; onRetry: () => void
  mode: CompanyChartMode; onModeChange: (mode: CompanyChartMode) => void
}) {
  if (!balance) return null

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
          <SeriesError state={state} onRetry={onRetry} />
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
            <details className="company-reconciliation group min-w-0 px-4" open={!reconciled}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                Conciliación del saldo
                <ChevronDown className="size-4 text-muted-foreground motion-safe:transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="space-y-3 border-s-2 border-primary/55 ps-3 pb-1 mb-4">
                <dl className="space-y-2 text-xs">
                  {[
                    ['Saldo inicial', balance.openingBalance],
                    ['Último punto', last],
                    ['Saldo final del resumen', balance.closingBalance],
                  ].map(([label, amount]) => (
                    <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd><Money value={amount} className="font-medium" /></dd>
                    </div>
                  ))}
                </dl>
                <MatchCheck ok={reconciled}><span className="sr-only">Saldos de la serie y del resumen.</span></MatchCheck>
              </div>
            </details>
          )}
        </div>
      </Card>
      <CompanyBreakdown data={balance} />
    </div>
  )
}
