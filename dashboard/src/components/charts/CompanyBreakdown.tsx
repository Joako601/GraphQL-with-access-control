import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Money } from '@/components/dashboard/Money'
import type { GeneralBalance } from '@/lib/api'
import { balanceWaterfall, expenseSlices } from '@/lib/companyBreakdown'
import { sumDecimals, toChartNumber } from '@/lib/series'
import { COMPANY_COLORS, formatCompactTick } from './chartTheme'

const SLICE_COLORS = [COMPANY_COLORS.expense, '#dcb384', '#bdacec', '#8fc6dc', '#94a9b7'] as const
const STEP_COLORS = { total: COMPANY_COLORS.balance, income: COMPANY_COLORS.income, expense: COMPANY_COLORS.expense }
const PERCENT = new Intl.NumberFormat('es-MX', { style: 'percent', maximumFractionDigits: 1 })
const tick = { fill: COMPANY_COLORS.axis, fontSize: 11 }

function ExpenseDonut({ accounts }: Pick<GeneralBalance, 'accounts'>) {
  const slices = expenseSlices(accounts)
  const total = sumDecimals(slices.map(({ amount }) => amount))
  const totalValue = toChartNumber(total)
  let start = 0
  const segments = []
  for (const [index, { id, value }] of slices.entries()) {
    const length = value / totalValue * 100
    const gap = slices.length > 1 ? Math.min(length / 5, 0.55) : 0
    const offset = -start - gap / 2
    start += length
    segments.push({ id, length: length - gap, offset, color: SLICE_COLORS[index] })
  }

  return (
    <section aria-labelledby="expense-mix-title" className="min-w-0 px-3 py-4 sm:px-5">
      <h2 id="expense-mix-title" className="text-lg font-semibold tracking-tight sm:text-xl">Egresos por cuenta</h2>
      <p className="mt-1 text-xs text-muted-foreground">Participación en los egresos del período</p>
      {slices.length === 0 ? (
        <p className="mt-5 text-sm text-muted-foreground">No hubo egresos en este período.</p>
      ) : (
        <div className="mt-4 grid min-w-0 items-center gap-3 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
          <div className="relative mx-auto h-38 w-38" aria-hidden="true">
            <svg viewBox="0 0 152 152" className="size-full">
              <g transform="rotate(-90 76 76)" fill="none">
                {segments.map(({ id, color, length, offset }) => (
                  <circle key={id} className="expense-donut-segment" cx="76" cy="76" r="65.5"
                    pathLength="100" stroke={color} strokeWidth="15" strokeDasharray={`${length} ${100 - length}`}
                    strokeDashoffset={offset} />
                ))}
              </g>
            </svg>
            <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
              <span className="text-xs text-muted-foreground">Total</span>
              <Money value={total} className="text-xs font-semibold" />
            </div>
          </div>
          <dl className="min-w-0 divide-y divide-border">
            {slices.map(({ id, label, value, amount }, index) => (
              <div key={id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2">
                <dt className="flex min-w-0 items-baseline gap-2 text-xs">
                  <span style={{ backgroundColor: SLICE_COLORS[index] }} className="size-2 shrink-0 rounded-sm" aria-hidden="true" />
                  <span className="[overflow-wrap:anywhere]">{label}</span>
                </dt>
                <dd className="flex shrink-0 items-baseline gap-2 text-xs">
                  <Money value={amount} className="font-semibold" />
                  <span className="min-w-12 text-right text-muted-foreground tabular-nums">{PERCENT.format(value / totalValue)}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  )
}

function WaterfallTooltip({ active, payload }: {
  active?: boolean
  payload?: readonly { payload?: ReturnType<typeof balanceWaterfall>[number] }[]
}) {
  const step = payload?.[0]?.payload
  if (!active || !step) return null
  return (
    <div className="space-y-1 rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-lg">
      <p className="text-muted-foreground">{step.label}</p>
      <Money value={step.amount} className="font-semibold" />
    </div>
  )
}

// Each range spans the balance before and after the corresponding step.
function BalanceBridge({ data }: { data: GeneralBalance }) {
  const steps = balanceWaterfall(data)
  return (
    <section aria-labelledby="balance-bridge-title" className="min-w-0 px-3 py-4 sm:px-5">
      <h2 id="balance-bridge-title" className="text-lg font-semibold tracking-tight sm:text-xl">Del saldo inicial al final</h2>
      <p className="mt-1 text-xs text-muted-foreground">Cómo los ingresos y egresos cambiaron el saldo</p>
      <div className="mt-4 h-48 min-w-0" role="group" aria-label="Cascada del saldo en pesos mexicanos">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={steps} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke={COMPANY_COLORS.grid} />
            <YAxis tick={tick} tickCount={4} width={43} tickLine={false} axisLine={false} tickFormatter={formatCompactTick} />
            <XAxis dataKey="label" tick={tick} tickMargin={8} interval={0} tickLine={false} axisLine={false}
              tickFormatter={(label: string) => label === 'Saldo inicial' ? 'Inicial' : label === 'Saldo final' ? 'Final' : label} />
            <ReferenceLine y={0} stroke={COMPANY_COLORS.axis} strokeOpacity={0.55} />
            {steps.slice(0, -1).map((step, index) => (
              <ReferenceLine key={step.label} stroke={COMPANY_COLORS.axis} strokeOpacity={0.65} strokeDasharray="3 3"
                segment={[{ x: step.label, y: step.after }, { x: steps[index + 1].label, y: step.after }]} />
            ))}
            <Tooltip content={<WaterfallTooltip />} cursor={{ fill: 'var(--muted)', fillOpacity: 0.25 }} isAnimationActive={false} />
            <Bar dataKey="range" maxBarSize={38} radius={2} isAnimationActive={false}>
              {steps.map((step) => <Cell key={step.label} fill={STEP_COLORS[step.kind]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <dl className="sr-only">
        {steps.map((step) => <div key={step.label}><dt>{step.label}</dt><dd><Money value={step.amount} /></dd></div>)}
      </dl>
    </section>
  )
}

export function CompanyBreakdown({ data }: { data: GeneralBalance }) {
  return (
    <div className="company-breakdown grid min-w-0 divide-y divide-border border-b border-border @4xl/company:grid-cols-2 @4xl/company:divide-x @4xl/company:divide-y-0">
      <ExpenseDonut accounts={data.accounts} />
      <BalanceBridge data={data} />
    </div>
  )
}
