import type { AccountBalance, GeneralBalance } from './api'
import { sumDecimals, toChartNumber } from './series'

export function expenseSlices(accounts: readonly AccountBalance[]) {
  const ranked = accounts
    .map((account) => ({
      id: account.accountId,
      label: account.accountName,
      amount: account.totalExpense,
      value: toChartNumber(account.totalExpense),
    }))
    .filter(({ value }) => value > 0)
    .sort((a, b) => b.value - a.value)

  if (ranked.length <= 5) return ranked
  const remainder = sumDecimals(ranked.slice(4).map(({ amount }) => amount))
  return [...ranked.slice(0, 4), {
    id: 'other', label: 'Otras cuentas', amount: remainder, value: toChartNumber(remainder),
  }]
}

export function balanceWaterfall({ openingBalance, totalIncome, totalExpense, closingBalance }: Pick<
  GeneralBalance, 'openingBalance' | 'totalIncome' | 'totalExpense' | 'closingBalance'
>) {
  const opening = toChartNumber(openingBalance)
  const beforeExpenses = toChartNumber(sumDecimals([openingBalance, totalIncome]))
  const closing = toChartNumber(closingBalance)
  const steps = [
    { label: 'Saldo inicial', amount: openingBalance, before: 0, after: opening, kind: 'total' },
    { label: 'Ingresos', amount: totalIncome, before: opening, after: beforeExpenses, kind: 'income' },
    { label: 'Egresos', amount: totalExpense, before: beforeExpenses, after: closing, kind: 'expense' },
    { label: 'Saldo final', amount: closingBalance, before: 0, after: closing, kind: 'total' },
  ] as const

  return steps.map(({ before, ...step }) => {
    const range: [number, number] = [Math.min(before, step.after), Math.max(before, step.after)]
    return { ...step, range }
  })
}
