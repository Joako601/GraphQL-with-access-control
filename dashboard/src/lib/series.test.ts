import { describe, expect, it } from 'vitest'
import { parseRoute, routeHref } from './route'
import { daysWithMovements, sameAmount, sortAccounts, sumDecimals, toChartPoints, type FinancialPoint } from './series'

const point = (date: string, totalIncome: string, totalExpense: string, net: string, balance: string): FinancialPoint =>
  ({ date, totalIncome, totalExpense, net, balance })

// Serie global de los datos de control (26 al 30 de octubre), tal como la devuelve companyFinancialSeries.
const CONTROL = [
  point('2026-10-26', '3500.00', '0.00', '3500.00', '4500.00'),
  point('2026-10-27', '0.00', '1200.00', '-1200.00', '3300.00'),
  point('2026-10-28', '0.00', '1000.00', '-1000.00', '2300.00'),
  point('2026-10-29', '0.00', '700.00', '-700.00', '1600.00'),
  point('2026-10-30', '0.00', '0.00', '0.00', '1600.00'),
]

describe('sumDecimals / sameAmount', () => {
  it('G06: Banco + Caja + Ahorro = cierre general, exacto', () => {
    expect(sumDecimals(['1800.00', '-200.00', '0.00'])).toBe('1600.00')
  })

  it('does not suffer float errors', () => {
    expect(sumDecimals(['0.10', '0.20'])).toBe('0.30')
    expect(sumDecimals(['-0.10', '-0.20'])).toBe('-0.30')
    expect(sumDecimals([])).toBe('0.00')
  })

  it('compares amounts regardless of scale', () => {
    expect(sameAmount('1600', '1600.00')).toBe(true)
    expect(sameAmount('-200.00', '-200.0')).toBe(true)
    expect(sameAmount('1600.00', '1600.01')).toBe(false)
  })
})

describe('toChartPoints', () => {
  it('keeps the server strings for tooltips and numbers only to draw', () => {
    const [first, , , , last] = toChartPoints(CONTROL)
    expect(first).toMatchObject({ label: '26 oct', income: 3500, expense: 0, balance: 4500 })
    expect(last.raw.balance).toBe('1600.00')
    expect(last.balance).toBe(1600)
  })
})

describe('daysWithMovements', () => {
  it('counts days with income or expense', () => {
    expect(daysWithMovements(CONTROL)).toBe(4)
    expect(daysWithMovements([point('2026-10-30', '0.00', '0.00', '0.00', '0.00')])).toBe(0)
  })
})

describe('sortAccounts', () => {
  it('orders by numeric accountId', () => {
    const ids = sortAccounts([{ accountId: '10' }, { accountId: '2' }, { accountId: '1' }]).map((a) => a.accountId)
    expect(ids).toEqual(['1', '2', '10'])
  })
})

describe('charts route', () => {
  it('parses and builds the charts views', () => {
    expect(parseRoute('#/graficas/empresa')).toEqual({ section: 'graficas', view: 'empresa' })
    expect(parseRoute('#/graficas')).toEqual({ section: 'graficas', view: 'cuenta' })
    expect(routeHref({ section: 'graficas', view: 'cuenta' })).toBe('#/graficas/cuenta')
  })
})
