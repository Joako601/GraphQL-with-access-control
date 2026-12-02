import { lazy, Suspense, useCallback, useState } from 'react'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { PeriodControls } from '@/components/dashboard/PeriodControls'
import { useFreshQuery } from '@/hooks/useApiQuery'
import { useDashboardData } from '@/hooks/useDashboardData'
import type { GeneralBalance } from '@/lib/api'
import type { Period, PeriodQuery } from '@/lib/period'
import type { ChartsView } from '@/lib/route'
import { fetchCompanySeries } from '@/lib/series'
import type { Session } from '@/lib/session'
import { ChartSkeleton, SeriesError } from './ChartParts'
import type { CompanyChartMode } from './CompanyFinancialChart'

const AccountView = lazy(() => import('./AccountView').then(({ AccountView }) => ({ default: AccountView })))
const CompanyView = lazy(() => import('./CompanyView').then(({ CompanyView }) => ({ default: CompanyView })))

interface ChartsPageProps {
  session: Session
  view: ChartsView
  query: PeriodQuery
  onApplyPeriod: (period: Period) => void
  onLogout: () => void
  onUnauthenticated: () => void
}

function ChartsPlaceholder() {
  return <div className="space-y-6"><ChartSkeleton /><ChartSkeleton height={300} /></div>
}

function CompanyContent({ token, query, balance, mode, onModeChange, onUnauthenticated }: {
  token: string; query: PeriodQuery; balance: GeneralBalance | null
  mode: CompanyChartMode; onModeChange: (mode: CompanyChartMode) => void; onUnauthenticated: () => void
}) {
  const fetchSeries = useCallback(() => fetchCompanySeries(token, query.period), [token, query])
  const { state, reload } = useFreshQuery(fetchSeries, onUnauthenticated)
  return (
    <Suspense fallback={balance && <ChartsPlaceholder />}>
      <CompanyView balance={balance} state={state} onRetry={reload} mode={mode} onModeChange={onModeChange} />
    </Suspense>
  )
}

export function ChartsPage({ session, view, query, onApplyPeriod, onLogout, onUnauthenticated }: ChartsPageProps) {
  const { companyName, balance, retry } = useDashboardData(session.token, query, onUnauthenticated)
  const [companyMode, setCompanyMode] = useState<CompanyChartMode>('all')
  const title = view === 'empresa' ? 'Gráficas de empresa' : 'Gráficas por cuenta'
  const data = balance.status === 'success' ? balance.data : null
  const props = { token: session.token, query, balance: data, onUnauthenticated }

  return (
    <>
      <DashboardHeader pageHeading={title} companyName={companyName} onLogout={onLogout} />
      <PeriodControls value={query.period} status={balance.status} onSubmit={onApplyPeriod} />
      {balance.status === 'loading' && <ChartsPlaceholder />}
      {balance.status === 'error' && <SeriesError state={balance} onRetry={retry} />}
      {balance.status !== 'error' && (view === 'cuenta' ? (
        <Suspense fallback={data && <ChartsPlaceholder />}><AccountView {...props} /></Suspense>
      ) : <CompanyContent {...props} mode={companyMode} onModeChange={setCompanyMode} />)}
    </>
  )
}
