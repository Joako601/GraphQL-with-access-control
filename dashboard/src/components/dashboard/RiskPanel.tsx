import { ArrowDownRight, ShieldAlert, ShieldCheck } from 'lucide-react'
import type { GeneralBalance } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Money } from './Money'

export function RiskPanel({ data }: { data: GeneralBalance }) {
  const redAccounts = data.accounts.filter((account) => account.isInRed)
  const Icon = data.isInRed || data.accountsInRed > 0 ? ShieldAlert : ShieldCheck
  return (
    <section className="min-w-0 space-y-3 p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className={cn('size-4', data.isInRed || data.accountsInRed > 0 ? 'text-[#ffa3af]' : 'text-[#83e9a0]')} aria-hidden="true" />
        Riesgo al cierre
      </h2>
      <p className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#b8b7c7]">
        Saldo general
        <span className={cn('rounded-md px-2 py-1 text-xs font-medium',
          data.isInRed ? 'bg-[#ff8ca1]/10 text-[#ff9caa]' : 'bg-[#5de6bc]/10 text-[#83e9c7]')}>
          {data.isInRed ? 'En rojo' : 'Sin saldo negativo'}
        </span>
      </p>
      <div className="border-t border-white/[.09] pt-3">
        <p className="flex justify-between gap-2 text-sm text-[#b8b7c7]">
          Cuentas en rojo <strong className="tabular-nums text-foreground">{data.accountsInRed}</strong>
        </p>
        {redAccounts.length > 0 && (
          <ul className="mt-2 divide-y divide-white/[.07]">
            {redAccounts.map((account) => (
              <li key={account.accountId} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2 text-xs">
                <span className="flex min-w-0 items-center gap-2">
                  <ArrowDownRight className="size-5 shrink-0 rounded bg-destructive/10 p-0.5 text-destructive" aria-hidden="true" />
                  <span className="[overflow-wrap:anywhere]">{account.accountName}</span>
                </span>
                <Money value={account.closingBalance} className="font-medium text-[#ff9caa]" />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
