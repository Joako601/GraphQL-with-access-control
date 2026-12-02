import type { ReactNode } from 'react'
import { ArrowDownLeft, ArrowUpRight, Info, Scale, Wallet, type LucideIcon } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { GeneralBalance } from '@/lib/api'
import { cn } from '@/lib/utils'
import { balanceClass, profitClass } from './amountTone'
import { Money } from './Money'

function Metric({ label, hint, children, icon: Icon, tone }: {
  label: string; hint: string; children: ReactNode; icon: LucideIcon; tone: string
}) {
  return (
    <div className="min-w-0 @2xl/metrics:border-s @2xl/metrics:border-border @2xl/metrics:ps-4 @2xl/metrics:first:border-0 @2xl/metrics:first:ps-0">
      <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <span className={cn('grid size-6 shrink-0 place-items-center rounded-md', tone)} aria-hidden="true">
          <Icon className="size-3.5" />
        </span>
        <span>{label}</span>
        <Tooltip>
          <TooltipTrigger aria-label={`Qué es ${label}`} className="shrink-0 rounded-sm text-muted-foreground hover:text-foreground">
            <Info className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent className="motion-reduce:animate-none">{hint}</TooltipContent>
        </Tooltip>
      </dt>
      <dd className="mt-1.5">{children}</dd>
    </div>
  )
}

const amount = 'block [overflow-wrap:anywhere] text-lg font-semibold tracking-tight @xl/metrics:text-xl @4xl/metrics:text-2xl'

export function KpiCards({ data }: { data: GeneralBalance }) {
  return (
    <div className="@container/metrics">
      <dl className="grid grid-cols-2 gap-x-3 gap-y-4 border-y border-border py-3 @2xl/metrics:grid-cols-[1.3fr_1fr_1fr_1fr] @2xl/metrics:items-start @2xl/metrics:py-4">
        <Metric label="Saldo final" icon={Wallet} tone="bg-primary/12 text-primary" hint="Saldo inicial más el resultado neto.">
          <Money value={data.closingBalance} className={cn(amount, balanceClass(data.closingBalance))} />
          <span className="mt-1 block text-xs text-muted-foreground">Saldo inicial <Money value={data.openingBalance} className="font-medium text-foreground" /></span>
        </Metric>
        <Metric label="Ingresos" hint="Entradas registradas en el período." icon={ArrowDownLeft} tone="bg-chart-income/12 text-chart-income">
          <Money value={data.totalIncome} className={amount} />
        </Metric>
        <Metric label="Egresos" hint="Salidas registradas en el período." icon={ArrowUpRight} tone="bg-chart-expense/12 text-chart-expense">
          <Money value={data.totalExpense} className={amount} />
        </Metric>
        <Metric label="Resultado neto" icon={Scale} tone="bg-muted text-muted-foreground" hint="Ingresos menos egresos.">
          <Money value={data.profit} className={cn(amount, profitClass(data.profit))} />
        </Metric>
      </dl>
    </div>
  )
}
