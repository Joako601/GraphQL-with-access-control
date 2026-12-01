import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatDate, formatMoney, isNegative } from '@/lib/format'
import { toChartPoints, type ChartPoint, type FinancialPoint } from '@/lib/series'
import { AXIS_LABEL, AXIS_TICK, CHART_COLORS, formatAxisTick } from './chartTheme'
import { useSvgId } from '@/hooks/useSvgId'
import { ChartLegend, HatchPattern } from './ChartParts'

const SERIES_LEGEND = [
  { kind: 'bar' as const, color: CHART_COLORS.income, label: 'Ingresos diarios (MXN)' },
  { kind: 'hatch' as const, color: CHART_COLORS.expense, label: 'Egresos diarios (MXN)' },
  { kind: 'line' as const, color: CHART_COLORS.balance, label: 'Saldo acumulado (MXN)' },
]

function Row({ label, value, color, strong = false }: { label: string; value: string; color?: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-6">
      <span className="flex items-center gap-2 text-muted-foreground">
        {color && <span className="inline-block size-2.5 rounded-sm" style={{ background: color }} />}
        {label}
      </span>
      <span className={`tabular-nums ${strong ? 'font-semibold' : ''} ${isNegative(value) ? 'text-red-400' : ''}`}>
        {formatMoney(value)} MXN
      </span>
    </div>
  )
}

/** Tooltip con los textos Decimal del API (dos decimales exactos), no con los números de dibujo. */
function PointTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: unknown }[] }) {
  const point = payload?.[0]?.payload as ChartPoint | undefined
  if (!active || !point) return null
  const { raw } = point
  return (
    <div className="min-w-60 space-y-1.5 rounded-xl border border-white/10 bg-zinc-950/95 px-4 py-3 text-sm shadow-xl">
      <p className="font-medium">{formatDate(raw.date)}</p>
      <Row label="Ingresos" value={raw.totalIncome} color={CHART_COLORS.income} />
      <Row label="Egresos" value={raw.totalExpense} color={CHART_COLORS.expense} />
      <Row label="Neto del día" value={raw.net} />
      <Row label="Saldo acumulado" value={raw.balance} color={CHART_COLORS.balance} strong />
    </div>
  )
}

interface DotProps { cx?: number; cy?: number; payload?: ChartPoint; index?: number }

/** Punto del saldo: azul si es positivo o cero; rojo y más grande si el saldo de ese día es negativo. */
function BalanceDot({ cx, cy, payload, index }: DotProps) {
  if (cx == null || cy == null || !payload) return null
  const negative = isNegative(payload.raw.balance)
  return (
    <circle key={index} cx={cx} cy={cy} r={negative ? 5 : 4} fill={negative ? CHART_COLORS.negative : CHART_COLORS.balance}
      stroke="#09090b" strokeWidth={1.5} />
  )
}

interface FinancialSeriesChartProps {
  points: FinancialPoint[]
  height?: number
}

/**
 * Gráfica combinada: barras de ingresos y egresos por día y la línea del saldo acumulado.
 * Los puntos ya vienen calculados por el backend (accountFinancialSeries / companyFinancialSeries).
 */
export function FinancialSeriesChart({ points, height = 420 }: FinancialSeriesChartProps) {
  const hatchId = useSvgId('expense-hatch')
  const data = toChartPoints(points)
  const minBalance = Math.min(0, ...data.map((p) => p.balance))

  return (
    <div className="space-y-3">
      <ChartLegend items={SERIES_LEGEND} />
      <div style={{ height }} role="img"
        aria-label={`Ingresos, egresos y saldo acumulado por día del ${formatDate(points[0]?.date ?? '')} al ${formatDate(points.at(-1)?.date ?? '')}`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 28, left: 16 }} barGap={2}>
            <HatchPattern id={hatchId} color={CHART_COLORS.expense} />
            <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
            {minBalance < 0 && (
              <ReferenceArea y1={minBalance} y2={0} fill={CHART_COLORS.negative} fillOpacity={0.08} ifOverflow="extendDomain" />
            )}
            <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: CHART_COLORS.grid }}
              minTickGap={14} label={{ value: 'Día del período', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
            <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={84} tickFormatter={formatAxisTick}
              label={{ value: 'Importe (MXN)', angle: -90, position: 'insideLeft', offset: -4, style: { textAnchor: 'middle' }, ...AXIS_LABEL }} />
            <ReferenceLine y={0} stroke={CHART_COLORS.axis} strokeOpacity={0.6} />
            <Tooltip content={PointTooltip} cursor={{ fill: 'rgba(255,255,255,0.05)' }} isAnimationActive={false} />
            <Bar dataKey="income" name="Ingresos" fill={CHART_COLORS.income} maxBarSize={22} isAnimationActive={false} />
            <Bar dataKey="expense" name="Egresos" fill={`url(#${hatchId})`} stroke={CHART_COLORS.expense} strokeWidth={1}
              maxBarSize={22} isAnimationActive={false} />
            <Line dataKey="balance" name="Saldo acumulado" type="linear" stroke={CHART_COLORS.balance} strokeWidth={3}
              dot={BalanceDot} activeDot={{ r: 7 }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
