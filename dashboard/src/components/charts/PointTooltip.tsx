import { formatDate, formatMoney, isNegative } from '@/lib/format'
import type { ChartPoint } from '@/lib/series'
import type { CHART_COLORS, COMPANY_COLORS } from './chartTheme'

type Palette = typeof CHART_COLORS | typeof COMPANY_COLORS
function Row({ label, value, color, strong = false }: { label: string; value: string; color?: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 sm:gap-4">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        {color && <span className="inline-block size-2.5 shrink-0 rounded-sm" style={{ background: color }} />}
        {label}
      </span>
      <span className={`text-right whitespace-nowrap tabular-nums ${strong ? 'font-semibold' : ''} ${isNegative(value) ? 'text-red-400' : ''}`}>
        {formatMoney(value)} MXN
      </span>
    </div>
  )
}

/** Tooltip con los textos Decimal del API (dos decimales exactos), no con los números de dibujo. */
export function PointTooltip({ active, payload, colors, flow, balance }: {
  active?: boolean; payload?: readonly { payload?: unknown }[]; colors: Palette; flow: boolean; balance: boolean
}) {
  const point = payload?.[0]?.payload as ChartPoint | undefined
  if (!active || !point) return null
  const { raw } = point
  return (
    <div className="space-y-1.5 rounded-lg border border-border bg-popover px-2.5 py-2 text-[11px] shadow-xl sm:min-w-56 sm:px-4 sm:py-3 sm:text-sm">
      <p className="font-medium">{formatDate(raw.date)}</p>
      {flow && <>
        <Row label="Ingresos" value={raw.totalIncome} color={colors.income} />
        <Row label="Egresos" value={raw.totalExpense} color={colors.expense} />
        <Row label="Neto del día" value={raw.net} />
      </>}
      {balance && <Row label="Saldo acumulado" value={raw.balance} color={colors.balance} strong />}
    </div>
  )
}
