import { useDashboardData, type BalanceState } from '@/hooks/useDashboardData'
import { isZero } from '@/lib/format'
import type { Period, PeriodQuery } from '@/lib/period'
import type { Session } from '@/lib/session'
import { AccountsTable } from './AccountsTable'
import { DashboardHeader } from './DashboardHeader'
import { KpiCards } from './KpiCards'
import { MovementBreakdown } from './MovementBreakdown'
import { PeriodControls } from './PeriodControls'
import { periodLabel } from './periodLabel'
import { RiskPanel } from './RiskPanel'
import { AccessDenied, DashboardSkeleton, NoMovementsNote, RequestError } from './States'
import './summary.css'

interface DashboardPageProps {
  session: Session
  query: PeriodQuery
  onApplyPeriod: (period: Period) => void
  onLogout: () => void
  onUnauthenticated: () => void
}

function BalanceContent({ state, onRetry }: { state: BalanceState; onRetry: () => void }) {
  if (state.status === 'loading') return <DashboardSkeleton />
  if (state.status === 'error' && state.error.code === 'FORBIDDEN') return <AccessDenied />
  if (state.status === 'error') return <RequestError error={state.error} onRetry={onRetry} />

  const { data } = state
  // Labels use the dates the server answered for, never the current input values.
  const period = periodLabel(data.fromDate, data.toDate)
  const noMovements = isZero(data.totalIncome) && isZero(data.totalExpense)

  return (
    <div className="@container/overview space-y-4">
      <section aria-label="Indicadores generales" className="space-y-3">
        {noMovements && <NoMovementsNote period={period} />}
        <KpiCards data={data} />
      </section>
      <div className="grid rounded-lg border border-border bg-card @6xl/overview:grid-cols-[minmax(0,1fr)_17rem]">
        <AccountsTable accounts={data.accounts} />
        <div className="grid content-start divide-y divide-border border-t border-border sm:grid-cols-2 sm:divide-x sm:divide-y-0 @6xl/overview:grid-cols-1 @6xl/overview:divide-x-0 @6xl/overview:divide-y @6xl/overview:border-t-0 @6xl/overview:border-l">
          <RiskPanel data={data} />
          <MovementBreakdown data={data} />
        </div>
      </div>
    </div>
  )
}

export function DashboardPage({ session, query, onApplyPeriod, onLogout, onUnauthenticated }: DashboardPageProps) {
  const { companyName, balance, retry } = useDashboardData(session.token, query, onUnauthenticated)

  return (
    <>
      <DashboardHeader pageHeading="Resumen financiero" companyName={companyName} onLogout={onLogout} />
      <PeriodControls value={query.period} status={balance.status} onSubmit={onApplyPeriod} />
      <BalanceContent state={balance} onRetry={retry} />
    </>
  )
}
