import type { GeneralBalance } from '@/lib/api'
import { Money } from './Money'

const flows = [
  { label: 'Ingresos', key: 'totalIncome', fill: 'bg-chart-income' },
  { label: 'Egresos', key: 'totalExpense', fill: 'bg-chart-expense' },
] as const

// Shadcn Space Pro Widget 11: adapt the progress tracks to a shared monetary scale.
export function MovementBreakdown({ data }: { data: GeneralBalance }) {
  const max = Math.max(Number(data.totalIncome), Number(data.totalExpense), 1)

  return (
    <section aria-labelledby="movement-breakdown" className="min-w-0 p-4">
      <h2 id="movement-breakdown" className="text-sm font-semibold">Entradas y salidas</h2>
      <dl className="mt-4 space-y-3">
        {flows.map(({ label, key, fill }) => (
          <div key={key}>
            <div className="flex flex-wrap justify-between gap-x-2 text-xs">
              <dt className="text-muted-foreground">{label}</dt>
              <dd><Money value={data[key]} className="font-semibold" /></dd>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-sm bg-white/[.08]">
              <div className={`summary-bar h-full origin-left rounded-sm ${fill}`} style={{ width: `${Number(data[key]) / max * 100}%` }} />
            </div>
          </div>
        ))}
      </dl>
    </section>
  )
}
