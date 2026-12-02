import { Bar, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useSvgId } from '@/hooks/useSvgId'
import { formatDate, isNegative } from '@/lib/format'
import { toChartPoints, type ChartPoint, type FinancialPoint } from '@/lib/series'
import { ChartLegend, HatchPattern } from './ChartParts'
import { PointTooltip } from './PointTooltip'
import { AXIS_LABEL, AXIS_TICK, CHART_COLORS, formatAxisTick } from './chartTheme'

const legend = [
  { kind: 'bar' as const, color: CHART_COLORS.income, label: 'Ingresos diarios (MXN)' },
  { kind: 'hatch' as const, color: CHART_COLORS.expense, label: 'Egresos diarios (MXN)' },
  { kind: 'line' as const, color: CHART_COLORS.balance, label: 'Saldo acumulado (MXN)' },
]

function BalanceDot({ cx, cy, payload, index }: { cx?: number; cy?: number; payload?: ChartPoint; index?: number }) {
  if (cx == null || cy == null || !payload) return null
  const negative = isNegative(payload.raw.balance)
  return (
    <circle key={index} cx={cx} cy={cy} r={negative ? 5 : 4} fill={negative ? CHART_COLORS.negative : CHART_COLORS.balance}
      stroke="#09090b" strokeWidth={1.5} />
  )
}

export function FinancialSeriesChart({ points, height = 420 }: { points: FinancialPoint[]; height?: number }) {
  const hatchId = useSvgId('expense-hatch')
  const data = toChartPoints(points)
  const minBalance = Math.min(0, ...data.map((point) => point.balance))

  return (
    <div className="min-w-0 space-y-3">
      <ChartLegend items={legend} />
      <div style={{ height }} role="img"
        aria-label={`Ingresos, egresos y saldo acumulado por día del ${formatDate(points[0]?.date ?? '')} al ${formatDate(points.at(-1)?.date ?? '')}`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 28, left: 16 }} barGap={2}>
            <HatchPattern id={hatchId} color={CHART_COLORS.expense} />
            <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
            {minBalance < 0 && <ReferenceArea y1={minBalance} y2={0} fill={CHART_COLORS.negative} fillOpacity={0.08} ifOverflow="extendDomain" />}
            <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: CHART_COLORS.grid }} minTickGap={14}
              label={{ value: 'Día del período', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
            <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={84} tickFormatter={formatAxisTick}
              label={{ value: 'Importe (MXN)', angle: -90, position: 'insideLeft', offset: -4,
                style: { textAnchor: 'middle' }, ...AXIS_LABEL }} />
            <ReferenceLine y={0} stroke={CHART_COLORS.axis} strokeOpacity={0.6} />
            <Tooltip content={<PointTooltip colors={CHART_COLORS} flow balance />}
              cursor={{ fill: 'rgba(255,255,255,0.05)' }} isAnimationActive={false} />
            <Bar dataKey="income" name="Ingresos" fill={CHART_COLORS.income} maxBarSize={22} isAnimationActive={false} />
            <Bar dataKey="expense" name="Egresos" fill={`url(#${hatchId})`} stroke={CHART_COLORS.expense} strokeWidth={1}
              maxBarSize={22} isAnimationActive={false} />
            <Line type="linear" dataKey="balance" name="Saldo acumulado" stroke={CHART_COLORS.balance}
              strokeWidth={3} dot={<BalanceDot />} activeDot={{ r: 6 }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
