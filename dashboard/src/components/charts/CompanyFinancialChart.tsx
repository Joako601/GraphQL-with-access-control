import { CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useSvgId } from '@/hooks/useSvgId'
import { formatDate } from '@/lib/format'
import { toChartPoints, type FinancialPoint } from '@/lib/series'
import { ChartLegend } from './ChartParts'
import { CompanyBalanceChart, CompanyMovementChart } from './CompanyDetailCharts'
import { PointTooltip } from './PointTooltip'
import { COMPANY_COLORS, formatCompactTick } from './chartTheme'

export type CompanyChartMode = 'all' | 'flow' | 'balance'

const tick = { fill: COMPANY_COLORS.axis, fontSize: 11 }
const movements = [
  { kind: 'bar' as const, color: COMPANY_COLORS.income, label: 'Ingresos diarios (MXN)' },
  { kind: 'bar' as const, color: COMPANY_COLORS.expense, label: 'Egresos diarios (MXN)' },
]
const balance = [{ kind: 'line' as const, color: COMPANY_COLORS.balance, label: 'Saldo acumulado (MXN)' }]
const cursor = { stroke: COMPANY_COLORS.axis, strokeOpacity: 0.55 }

function axes(showDates: boolean) {
  return (
    <>
      <CartesianGrid stroke={COMPANY_COLORS.grid} vertical={false} />
      <XAxis dataKey="label" scale="band" tick={showDates ? tick : false} tickMargin={8} minTickGap={28}
        height={showDates ? 30 : 0} tickLine={false} axisLine={false} />
      <YAxis tick={tick} width={58} tickCount={4} tickMargin={8} tickLine={false} axisLine={false}
        tickFormatter={formatCompactTick} />
      <ReferenceLine y={0} stroke={COMPANY_COLORS.axis} strokeOpacity={0.42} />
    </>
  )
}

export function CompanyFinancialChart({ points, mode }: { points: FinancialPoint[]; mode: CompanyChartMode }) {
  const id = useSvgId('company-chart')
  const data = toChartPoints(points)
  const combined = mode === 'all'
  const showFlow = mode !== 'balance'
  const showBalance = mode !== 'flow'
  const syncId = combined ? id : undefined
  const label = combined ? 'Ingresos, egresos y saldo acumulado' : showFlow ? 'Ingresos y egresos' : 'Saldo acumulado'

  return (
    <div className="company-chart min-w-0 space-y-3" role="group"
      aria-label={`${label} por día del ${formatDate(points[0]?.date ?? '')} al ${formatDate(points.at(-1)?.date ?? '')}`}>
      {showBalance && (
        <div className="min-w-0 space-y-1">
          <ChartLegend items={balance} />
          <div className={combined ? 'h-48 sm:h-53' : 'h-[clamp(250px,38vh,440px)]'}>
            <ResponsiveContainer width="100%" height="100%">
              <CompanyBalanceChart data={data} syncId={syncId}>
                {axes(!combined)}
                <Tooltip content={<PointTooltip colors={COMPANY_COLORS} flow={combined} balance />}
                  cursor={cursor} offset={8} isAnimationActive={false} />
              </CompanyBalanceChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      {showFlow && (
        <div className={combined ? 'min-w-0 space-y-1 border-t border-border pt-3' : 'min-w-0 space-y-1'}>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <ChartLegend items={movements} />
            <p className="text-[11px] text-muted-foreground">Egresos debajo de cero</p>
          </div>
          <div className={combined ? 'h-36 sm:h-42' : 'h-[clamp(250px,38vh,440px)]'}>
            <ResponsiveContainer width="100%" height="100%">
              <CompanyMovementChart data={data} syncId={syncId}>
                {axes(true)}
                <Tooltip content={combined ? () => null : <PointTooltip colors={COMPANY_COLORS} flow balance={false} />}
                  cursor={{ fill: 'var(--muted)', fillOpacity: 0.45 }} offset={8} isAnimationActive={false} />
              </CompanyMovementChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  )
}
