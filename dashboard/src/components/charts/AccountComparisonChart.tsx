import { Bar, CartesianGrid, BarChart, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { AccountBalance } from '@/lib/api'
import { formatMoney, isNegative } from '@/lib/format'
import { sortAccounts, toChartNumber } from '@/lib/series'
import { AXIS_LABEL, AXIS_TICK, CHART_COLORS, formatAxisTick } from './chartTheme'
import { useSvgId } from '@/hooks/useSvgId'
import { ChartLegend, HatchPattern } from './ChartParts'

interface Row {
  name: string
  opening: number
  closing: number
  openingText: string
  closingText: string
  account: AccountBalance
}

function AccountTick({ x, y, payload, rows }: { x?: number; y?: number; payload?: { value: string }; rows: Row[] }) {
  const row = rows.find((r) => r.name === payload?.value)
  return (
    <g transform={`translate(${x ?? 0},${y ?? 0})`}>
      <text x={-8} y={row?.account.isInRed ? -4 : 4} textAnchor="end" fill={CHART_COLORS.text} fontSize={14}>
        {payload?.value}
      </text>
      {row?.account.isInRed && (
        <text x={-8} y={13} textAnchor="end" fill={CHART_COLORS.negative} fontSize={12} fontWeight={600}>
          ▼ En rojo
        </text>
      )}
    </g>
  )
}

function ComparisonTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: unknown }[] }) {
  const row = payload?.[0]?.payload as Row | undefined
  if (!active || !row) return null
  const { account } = row
  return (
    <div className="min-w-56 space-y-1.5 rounded-xl border border-white/10 bg-zinc-950/95 px-4 py-3 text-sm shadow-xl">
      <p className="font-medium">{account.accountName}</p>
      <p className="flex justify-between gap-6"><span className="text-muted-foreground">Saldo inicial</span>
        <span className="tabular-nums">{formatMoney(account.openingBalance)} MXN</span></p>
      <p className="flex justify-between gap-6"><span className="text-muted-foreground">Saldo final</span>
        <span className={`tabular-nums font-semibold ${account.isInRed ? 'text-red-400' : ''}`}>
          {formatMoney(account.closingBalance)} MXN</span></p>
      {account.isInRed && <p className="text-red-400">La cuenta terminó en números rojos.</p>}
    </div>
  )
}

/** Saldo inicial y saldo final por cuenta (barras horizontales). Un saldo negativo es rojo, rayado y rotulado. */
export function AccountComparisonChart({ accounts }: { accounts: AccountBalance[] }) {
  const hatchId = useSvgId('negative-hatch')
  const rows: Row[] = sortAccounts(accounts).map((account) => ({
    name: account.accountName,
    opening: toChartNumber(account.openingBalance),
    closing: toChartNumber(account.closingBalance),
    // Etiquetas con el texto Decimal del API (dos decimales exactos).
    openingText: formatMoney(account.openingBalance),
    closingText: formatMoney(account.closingBalance),
    account,
  }))
  const height = Math.max(220, rows.length * 92 + 70)

  return (
    <div className="space-y-3">
      <ChartLegend items={[
        { kind: 'bar', color: CHART_COLORS.opening, label: 'Saldo inicial (MXN)' },
        { kind: 'bar', color: CHART_COLORS.balance, label: 'Saldo final (MXN)' },
        { kind: 'hatch', color: CHART_COLORS.negative, label: 'Saldo final negativo (en rojo)' },
      ]} />
      <div style={{ height }} role="img" aria-label="Saldo inicial y saldo final de cada cuenta">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 96, bottom: 28, left: 8 }} barGap={4}>
            <HatchPattern id={hatchId} color={CHART_COLORS.negative} />
            <CartesianGrid stroke={CHART_COLORS.grid} horizontal={false} />
            <XAxis type="number" tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={formatAxisTick}
              label={{ value: 'Saldo (MXN)', position: 'insideBottom', offset: -18, ...AXIS_LABEL }} />
            <YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false}
              tick={(props: object) => <AccountTick {...props} rows={rows} />} />
            <ReferenceLine x={0} stroke={CHART_COLORS.axis} />
            <Tooltip content={ComparisonTooltip} cursor={{ fill: 'rgba(255,255,255,0.05)' }} isAnimationActive={false} />
            <Bar dataKey="opening" name="Saldo inicial" fill={CHART_COLORS.opening} maxBarSize={26} isAnimationActive={false}>
              <LabelList dataKey="openingText" position="right" fill={CHART_COLORS.axis} fontSize={12} />
            </Bar>
            <Bar dataKey="closing" name="Saldo final" maxBarSize={26} isAnimationActive={false}>
              {rows.map((row) => (
                <Cell key={row.account.accountId}
                  fill={isNegative(row.account.closingBalance) ? `url(#${hatchId})` : CHART_COLORS.balance}
                  stroke={isNegative(row.account.closingBalance) ? CHART_COLORS.negative : CHART_COLORS.balance} />
              ))}
              <LabelList dataKey="closingText" position="right" fill={CHART_COLORS.text} fontSize={13} fontWeight={600} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
