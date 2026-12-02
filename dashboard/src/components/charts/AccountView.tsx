import { useCallback, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { periodLabel } from '@/components/dashboard/periodLabel'
import { useApiQuery, useFreshQuery } from '@/hooks/useApiQuery'
import { fetchAccounts } from '@/lib/admin'
import { companyIdFromToken, type GeneralBalance } from '@/lib/api'
import { formatMoney } from '@/lib/format'
import type { PeriodQuery } from '@/lib/period'
import {
  fetchAccountSeries, sameAmount, sortAccounts, sumDecimals, type FinancialSeries,
} from '@/lib/series'
import { cn } from '@/lib/utils'
import { AccountComparisonChart } from './AccountComparisonChart'
import { ChartCard, ChartSkeleton, EmptySeriesNote, MatchCheck, SeriesError } from './ChartParts'
import { FinancialSeriesChart } from './FinancialSeriesChart'

/** Resumen numérico de la serie, con los mismos textos Decimal del API. */
function SeriesSummary({ series, inRed }: { series: FinancialSeries; inRed: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
      <span className="text-muted-foreground">Saldo inicial <b className="tabular-nums text-foreground">{formatMoney(series.openingBalance)} MXN</b></span>
      <span className="text-muted-foreground">Saldo final{' '}
        <b className={cn('tabular-nums', inRed ? 'text-red-400' : 'text-foreground')}>{formatMoney(series.closingBalance)} MXN</b>
      </span>
      {inRed
        ? <Badge variant="destructive" className="rounded-sm">Terminó en números rojos</Badge>
        : <Badge className="rounded-sm bg-success/15 text-success">Sin números rojos al cierre</Badge>}
    </div>
  )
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

export function AccountView({ token, query, balance, onUnauthenticated }: {
  token: string; query: PeriodQuery; balance: GeneralBalance | null; onUnauthenticated: () => void
}) {
  // Opciones del selector: query `accounts` de la empresa del token (el cliente no elige otra empresa).
  const accountsFetcher = useCallback(() => fetchAccounts(token, companyIdFromToken(token)), [token])
  const { state: accounts, reload } = useApiQuery(accountsFetcher, onUnauthenticated)
  const options = accounts.status === 'success'
    ? [...accounts.data].sort((a, b) => Number(a.id) - Number(b.id))
    : []
  const [selected, setSelected] = useState<string | null>(null)
  const account = options.find((a) => a.id === selected) ?? options[0]
  if (!balance) return null

  const period = periodLabel(balance.fromDate, balance.toDate)

  const selector = (
    <div className="grid gap-2">
      <Label htmlFor="accountId" className="text-muted-foreground">Cuenta</Label>
      <select id="accountId" value={account?.id ?? ''} onChange={(e) => setSelected(e.target.value)}
        disabled={options.length === 0}
        className="h-9 min-w-52 rounded-md border border-input bg-card px-3 text-sm [color-scheme:dark]">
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
