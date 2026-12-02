import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { AccountBalance } from '@/lib/api'
import { cn } from '@/lib/utils'
import { balanceClass, profitClass } from './amountTone'
import { Money } from './Money'

const AMOUNT_COLUMNS = ['Saldo inicial', 'Ingresos', 'Egresos', 'Resultado neto', 'Saldo final']

function AccountRow({ account }: { account: AccountBalance }) {
  return (
    <TableRow className={cn(account.isInRed && 'bg-red-500/[0.06] hover:bg-red-500/10')}>
      <TableCell className="font-medium">{account.accountName}</TableCell>
      <TableCell>
        <Badge variant="outline" className={cn('rounded-sm', !account.isActive && 'text-muted-foreground')}>
          {account.isActive ? 'Activa' : 'Inactiva'}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <Money value={account.openingBalance} className={balanceClass(account.openingBalance)} />
      </TableCell>
      <TableCell className="text-right"><Money value={account.totalIncome} /></TableCell>
      <TableCell className="text-right"><Money value={account.totalExpense} /></TableCell>
      <TableCell className="text-right">
        <Money value={account.profit} className={profitClass(account.profit)} />
      </TableCell>
      <TableCell className="text-right">
        <span className="inline-flex items-center gap-2">
          {account.isInRed && <Badge variant="destructive" className="rounded-sm">En rojo</Badge>}
          <Money value={account.closingBalance} className={cn('font-semibold', balanceClass(account.closingBalance))} />
        </span>
      </TableCell>
    </TableRow>
  )
}

function AccountsGrid({ accounts }: { accounts: AccountBalance[] }) {
  return (
    <Table className="text-xs">
      <TableHeader>
        <TableRow>
          <TableHead>Cuenta</TableHead>
          <TableHead>Estado</TableHead>
          {AMOUNT_COLUMNS.map((title) => (
            <TableHead key={title} className="text-right">{title}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {accounts.map((account) => <AccountRow key={account.accountId} account={account} />)}
      </TableBody>
    </Table>
  )
}

// Narrow table containers show all amounts without horizontal scrolling.
function AccountsList({ accounts }: { accounts: AccountBalance[] }) {
  return (
    <ul className="divide-y divide-white/10 @2xl/table:hidden">
      {accounts.map((account) => (
        <li key={account.accountId} className="space-y-2 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{account.accountName}{!account.isActive && ' · Inactiva'}</span>
            <span className="inline-flex items-center gap-2">
              {account.isInRed && <Badge variant="destructive" className="rounded-sm">En rojo</Badge>}
              <Money value={account.closingBalance} className={cn('font-semibold', balanceClass(account.closingBalance))} />
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <dt>Saldo inicial</dt><dd className="text-right"><Money value={account.openingBalance} /></dd>
            <dt>Ingresos</dt><dd className="text-right"><Money value={account.totalIncome} /></dd>
            <dt>Egresos</dt><dd className="text-right"><Money value={account.totalExpense} /></dd>
            <dt>Resultado neto</dt><dd className="text-right"><Money value={account.profit} className={profitClass(account.profit)} /></dd>
          </dl>
        </li>
      ))}
    </ul>
  )
}

export function AccountsTable({ accounts }: { accounts: AccountBalance[] }) {
  return (
    <Card className="@container/table min-w-0 gap-3 bg-transparent py-4 ring-0">
      <CardHeader className="px-4">
        <CardTitle><h2>Detalle por cuenta</h2></CardTitle>
        <CardDescription>Importes en MXN</CardDescription>
      </CardHeader>
      <CardContent className="px-4">
        {accounts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 p-8 text-center text-muted-foreground">
            La empresa no tiene cuentas registradas, por eso no hay detalle que mostrar.
          </p>
        ) : (
          <>
            <div className="hidden @2xl/table:block"><AccountsGrid accounts={accounts} /></div>
            <AccountsList accounts={accounts} />
          </>
        )}
      </CardContent>
    </Card>
  )
}
