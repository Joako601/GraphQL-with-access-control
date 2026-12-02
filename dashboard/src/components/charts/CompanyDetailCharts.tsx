import type { ReactNode } from 'react'
import { Area, AreaChart, Bar, BarChart } from 'recharts'
import { useSvgId } from '@/hooks/useSvgId'
import type { ChartPoint } from '@/lib/series'
import { COMPANY_COLORS } from './chartTheme'

interface DetailChartProps {
  data: ChartPoint[]
  children: ReactNode
  syncId?: string
}

const MARGIN = { top: 5, right: 12, bottom: 3, left: 0 }

export function CompanyBalanceChart({ data, children, syncId }: DetailChartProps) {
  const fillId = useSvgId('fill-settlements')

  return (
    <AreaChart data={data} margin={MARGIN} syncId={syncId} accessibilityLayer>
      {children}
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor={COMPANY_COLORS.balance} stopOpacity={0.17} />
          <stop offset="100%" stopColor={COMPANY_COLORS.balance} stopOpacity={0} />
        </linearGradient>
      </defs>
      <Area dataKey="balance" name="Saldo acumulado" type="linear" baseValue={0}
        stroke={COMPANY_COLORS.balance} strokeWidth={2} fill={`url(#${fillId})`} dot={false}
        activeDot={{ r: 4, strokeWidth: 2, stroke: COMPANY_COLORS.balance, fill: 'var(--card)' }}
        isAnimationActive={false} />
    </AreaChart>
  )
}

// Both series share zero so their daily magnitudes can be compared on one scale.
export function CompanyMovementChart({ data, children, syncId }: DetailChartProps) {
  return (
    <BarChart data={data} margin={MARGIN} syncId={syncId} stackOffset="sign" accessibilityLayer>
      {children}
      <Bar stackId="movements" dataKey="income" name="Ingresos" fill={COMPANY_COLORS.income} radius={[2, 2, 0, 0]}
        maxBarSize={18} isAnimationActive={false} />
      <Bar stackId="movements" dataKey={(point: ChartPoint) => -point.expense} name="Egresos" fill={COMPANY_COLORS.expense}
        radius={[0, 0, 2, 2]} maxBarSize={18} isAnimationActive={false} />
    </BarChart>
  )
}
