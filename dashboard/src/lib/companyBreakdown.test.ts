import { describe, expect, it } from 'vitest'
import type { AccountBalance } from './api'
import { balanceWaterfall, expenseSlices } from './companyBreakdown'

function account(id: number, expense: string): AccountBalance {
  return {
    accountId: String(id), accountName: `Cuenta ${id}`, totalExpense: expense,
    isActive: true, openingBalance: '0.00', totalIncome: '0.00', profit: '0.00', closingBalance: '0.00', isInRed: false,
  }
}

describe('desglose de empresa', () => {
  it('omite cuentas sin egresos y agrupa las más pequeñas sin perder centavos', () => {
    const slices = expenseSlices([
      account(1, '0.00'), account(2, '1.44'), account(3, '5.00'), account(4, '9.00'),
      account(5, '8.00'), account(6, '7.00'), account(7, '6.00'),
    ])
    expect(slices.map(({ label }) => label)).toEqual(['Cuenta 4', 'Cuenta 5', 'Cuenta 6', 'Cuenta 7', 'Otras cuentas'])
    expect(slices.at(-1)?.amount).toBe('6.44')
  })

  it('devuelve un desglose vacío cuando no hubo egresos', () => {
    expect(expenseSlices([account(1, '0.00')])).toEqual([])
  })

  it('representa saldos negativos y conserva los importes del API', () => {
    const steps = balanceWaterfall({
      openingBalance: '-10.02', totalIncome: '20.05', totalExpense: '15.06', closingBalance: '-5.03',
    })
    expect(steps.map(({ range }) => range)).toEqual([[-10.02, 0], [-10.02, 10.03], [-5.03, 10.03], [-5.03, 0]])
    expect(steps.map(({ amount }) => amount)).toEqual(['-10.02', '20.05', '15.06', '-5.03'])
  })
})
