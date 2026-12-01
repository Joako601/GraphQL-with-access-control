import { useCallback, useState } from 'react'
import { CalendarOff } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { KpiCards } from '@/components/dashboard/KpiCards'
import { PeriodControls } from '@/components/dashboard/PeriodControls'
import { periodLabel } from '@/components/dashboard/periodLabel'
import { RiskPanel } from '@/components/dashboard/RiskPanel'
import { AccessDenied, RequestError } from '@/components/dashboard/States'
import { useApiQuery, useFreshQuery, type QueryState } from '@/hooks/useApiQuery'
import { useDashboardData } from '@/hooks/useDashboardData'
import { fetchAccounts } from '@/lib/admin'
import { companyIdFromToken, type GeneralBalance } from '@/lib/api'
import { formatMoney, isNegative } from '@/lib/format'
import type { Period, PeriodQuery } from '@/lib/period'
import { routeHref, type ChartsView } from '@/lib/route'
import {
  daysWithMovements, fetchAccountSeries, fetchCompanySeries, sameAmount, sortAccounts, sumDecimals, type FinancialSeries,
} from '@/lib/series'
import type { Session } from '@/lib/session'
import { cn } from '@/lib/utils'
import { AccountComparisonChart } from './AccountComparisonChart'
import { ChartCard, ChartSkeleton, MatchCheck } from './ChartParts'
import { FinancialSeriesChart } from './FinancialSeriesChart'

interface ChartsPageProps {
  session: Session
  view: ChartsView
  query: PeriodQuery
  onApplyPeriod: (period: Period) => void
  onLogout: () => void
  onUnauthenticated: () => void
}

const VIEWS: { view: ChartsView; label: string }[] = [
  { view: 'cuenta', label: 'Por cuenta' },
  { view: 'empresa', label: 'Empresa' },
]

function ViewTabs({ current }: { current: ChartsView }) {
  return (
    <nav aria-label="Vistas de gráficas" className="flex gap-2">
      {VIEWS.map(({ view, label }) => (
        <a key={view} href={routeHref({ section: 'graficas', view })} aria-current={view === current ? 'page' : undefined}
          className={cn('rounded-full border px-4 py-1.5 text-sm transition-colors',
            view === current ? 'border-white/20 bg-white text-black' : 'border-white/10 text-muted-foreground hover:text-foreground')}>
          {label}
        </a>
      ))}
    </nav>
  )
}

/** Resumen numérico de la serie, con los mismos textos Decimal del API. */
function SeriesSummary({ series, inRed }: { series: FinancialSeries; inRed: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
      <span className="text-muted-foreground">Saldo inicial <b className="tabular-nums text-foreground">{formatMoney(series.openingBalance)} MXN</b></span>
      <span className="text-muted-foreground">Saldo final{' '}
        <b className={cn('tabular-nums', inRed ? 'text-red-400' : 'text-foreground')}>{formatMoney(series.closingBalance)} MXN</b>
      </span>
      {inRed
        ? <Badge variant="destructive" className="h-7 rounded-full px-3 text-sm">▼ Terminó en números rojos</Badge>
        : <Badge className="h-7 rounded-full bg-success/15 px-3 text-sm text-success">Sin números rojos al cierre</Badge>}
    </div>
  )
}

function EmptySeriesNote({ series }: { series: FinancialSeries }) {
  if (daysWithMovements(series.points) > 0) return null
  return (
    <Alert>
      <CalendarOff />
      <AlertTitle>Sin movimientos en el período</AlertTitle>
      <AlertDescription>
        Cada día aparece con ingresos y egresos en 0.00; el saldo se conserva en {formatMoney(series.closingBalance)} MXN.
      </AlertDescription>
    </Alert>
  )
}

function SeriesError({ state, onRetry }: { state: QueryState<unknown>; onRetry: () => void }) {
  if (state.status !== 'error') return null
  return state.error.code === 'FORBIDDEN' ? <AccessDenied /> : <RequestError error={state.error} onRetry={onRetry} />
}

// ---------------- Vista «Por cuenta» (3.1) ----------------

/** Serie de la cuenta elegida; se monta de nuevo (key) al cambiar de cuenta. */
function AccountSeriesBody({ token, accountId, query, onUnauthenticated }: {
  token: string; accountId: string; query: PeriodQuery; onUnauthenticated: () => void
}) {
  const fetcher = useCallback(() => fetchAccountSeries(token, accountId, query.period), [token, accountId, query])
  const { state, reload } = useFreshQuery(fetcher, onUnauthenticated)
  if (state.status === 'loading') return <ChartSkeleton />
  if (state.status === 'error') return <SeriesError state={state} onRetry={reload} />

  const { series, balance } = state.data
  const last = series.points.at(-1)?.balance ?? series.openingBalance
  return (
    <>
      <SeriesSummary series={series} inRed={balance.isInRed} />
      <EmptySeriesNote series={series} />
      <FinancialSeriesChart points={series.points} />
      <MatchCheck ok={sameAmount(last, balance.closingBalance)}>
        Último punto de la línea: <b className="tabular-nums text-foreground">{formatMoney(last)}</b> ·
        accountBalance.closingBalance: <b className="tabular-nums text-foreground">{formatMoney(balance.closingBalance)}</b>.
      </MatchCheck>
    </>
  )
}

function AccountView({ token, query, balance, onUnauthenticated }: {
  token: string; query: PeriodQuery; balance: GeneralBalance; onUnauthenticated: () => void
}) {
  // Opciones del selector: query `accounts` de la empresa del token (el cliente no elige otra empresa).
  const accountsFetcher = useCallback(() => fetchAccounts(token, companyIdFromToken(token)), [token])
  const { state: accounts, reload } = useApiQuery(accountsFetcher, onUnauthenticated)
  const options = accounts.status === 'success'
    ? [...accounts.data].sort((a, b) => Number(a.id) - Number(b.id))
    : []
  const [selected, setSelected] = useState<string | null>(null)
  const account = options.find((a) => a.id === selected) ?? options[0]
  const period = periodLabel(balance.fromDate, balance.toDate)

  const selector = (
    <div className="grid gap-2">
      <Label htmlFor="accountId" className="text-muted-foreground">Cuenta</Label>
      <select id="accountId" value={account?.id ?? ''} onChange={(e) => setSelected(e.target.value)}
        disabled={options.length === 0}
        className="h-10 min-w-52 rounded-full border border-input bg-transparent px-4 text-sm [color-scheme:dark]">
        {options.map((a) => (
          <option key={a.id} value={a.id}>{a.name}{a.isActive ? '' : ' (inactiva)'}</option>
        ))}
      </select>
    </div>
  )

  let body
  if (accounts.status === 'loading') body = <ChartSkeleton />
  else if (accounts.status === 'error') body = <SeriesError state={accounts} onRetry={reload} />
  else if (!account) body = <p className="text-muted-foreground">La empresa todavía no tiene cuentas.</p>
  else {
    body = <AccountSeriesBody key={account.id} token={token} accountId={account.id} query={query}
      onUnauthenticated={onUnauthenticated} />
  }

  const accountName = account?.name ?? 'la cuenta'
  const closingSum = sumDecimals(balance.accounts.map((a) => a.closingBalance))

  return (
    <div className="space-y-6">
      <ChartCard title={`¿Cómo se movió ${accountName} durante el período?`}
        description={<>Ingresos y egresos por día y saldo acumulado · MXN · {period}</>} actions={selector}>
        {body}
      </ChartCard>
      <ChartCard title="¿Qué cuentas concentran los saldos positivos o negativos?"
        description={<>Saldo inicial y saldo final por cuenta (generalBalance.accounts) · MXN · {period}</>}>
        {balance.accounts.length === 0
          ? <p className="text-muted-foreground">La empresa todavía no tiene cuentas.</p>
          : <AccountComparisonChart accounts={sortAccounts(balance.accounts)} />}
        <MatchCheck ok={sameAmount(closingSum, balance.closingBalance)}>
          Suma de saldos finales por cuenta: <b className="tabular-nums text-foreground">{formatMoney(closingSum)}</b> ·
          generalBalance.closingBalance: <b className="tabular-nums text-foreground">{formatMoney(balance.closingBalance)}</b>.
        </MatchCheck>
      </ChartCard>
    </div>
  )
}

// ---------------- Vista «Empresa» (3.2) ----------------

function CompanyView({ token, query, balance, onUnauthenticated }: {
  token: string; query: PeriodQuery; balance: GeneralBalance; onUnauthenticated: () => void
}) {
  const fetcher = useCallback(() => fetchCompanySeries(token, query.period), [token, query])
  const { state: series, reload } = useFreshQuery(fetcher, onUnauthenticated)
  const period = periodLabel(balance.fromDate, balance.toDate)

  let body
  if (series.status === 'loading') body = <ChartSkeleton />
  else if (series.status === 'error') body = <SeriesError state={series} onRetry={reload} />
  else {
    const s = series.data
    const last = s.points.at(-1)?.balance ?? s.openingBalance
    body = (
      <>
        <SeriesSummary series={s} inRed={isNegative(s.closingBalance)} />
        <EmptySeriesNote series={s} />
        <FinancialSeriesChart points={s.points} />
        <MatchCheck ok={sameAmount(s.openingBalance, balance.openingBalance) && sameAmount(last, balance.closingBalance)}>
          La línea parte de generalBalance.openingBalance (<b className="tabular-nums text-foreground">{formatMoney(balance.openingBalance)}</b>)
          y su último punto (<b className="tabular-nums text-foreground">{formatMoney(last)}</b>) es
          generalBalance.closingBalance (<b className="tabular-nums text-foreground">{formatMoney(balance.closingBalance)}</b>).
        </MatchCheck>
      </>
    )
  }

  return (
    <div className="space-y-6">
      <section aria-labelledby="kpi-title" className="space-y-3">
        <h2 id="kpi-title" className="text-sm text-muted-foreground">Indicadores generales · MXN · {period}</h2>
        <KpiCards data={balance} />
      </section>
      <RiskPanel data={balance} period={period} />
      <ChartCard title="¿Cómo se comportó la empresa en conjunto?"
        description={<>Ingresos y egresos diarios de todas las cuentas y saldo general acumulado · MXN · {period}</>}>
        {body}
      </ChartCard>
    </div>
  )
}

export function ChartsPage({ session, view, query, onApplyPeriod, onLogout, onUnauthenticated }: ChartsPageProps) {
  const { companyName, balance, retry } = useDashboardData(session.token, query, onUnauthenticated)
  const title = `Gráficas · ${VIEWS.find((v) => v.view === view)?.label}`

  let content
  if (balance.status === 'loading') content = <div className="space-y-6"><ChartSkeleton /><ChartSkeleton height={300} /></div>
  else if (balance.status === 'error') content = <SeriesError state={balance} onRetry={retry} />
  else if (view === 'cuenta') {
    content = <AccountView token={session.token} query={query} balance={balance.data} onUnauthenticated={onUnauthenticated} />
  } else {
    content = <CompanyView token={session.token} query={query} balance={balance.data} onUnauthenticated={onUnauthenticated} />
  }

  return (
    <>
      <DashboardHeader title={title} companyName={companyName} balance={balance} onLogout={onLogout} />
      <ViewTabs current={view} />
      <PeriodControls value={query.period} loading={balance.status === 'loading'} onSubmit={onApplyPeriod} />
      {content}
    </>
  )
}
