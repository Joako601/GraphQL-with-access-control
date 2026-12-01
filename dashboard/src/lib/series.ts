import type { AccountBalance, Decimal } from './api'
import { formatDate } from './format'
import { gql } from './graphql'
import type { Period } from './period'

// Unidad III, Actividad 4: series diarias calculadas por el backend (services/series_service.py).
// El cliente no suma movimientos: recibe un punto por día y solo lo convierte a número para dibujarlo.

export interface FinancialPoint {
  date: string
  totalIncome: Decimal
  totalExpense: Decimal
  net: Decimal
  balance: Decimal
}

export interface FinancialSeries {
  currency: string
  fromDate: string
  toDate: string
  openingBalance: Decimal
  closingBalance: Decimal
  points: FinancialPoint[]
}

export interface AccountFinancialSeries extends FinancialSeries {
  accountId: string
  accountName: string
}

export interface CompanyFinancialSeries extends FinancialSeries {
  companyId: string
}

export interface AccountSeriesResult {
  series: AccountFinancialSeries
  /** Referencia de la misma petición: el último punto debe coincidir con su closingBalance. */
  balance: Pick<AccountBalance, 'openingBalance' | 'totalIncome' | 'totalExpense' | 'closingBalance' | 'isInRed'>
}

const SERIES_FIELDS = `currency fromDate toDate openingBalance closingBalance
    points { date totalIncome totalExpense net balance }`

const ACCOUNT_SERIES = `query SerieDeCuenta($accountId: ID!, $from: Date!, $to: Date!) {
  accountFinancialSeries(accountId: $accountId, fromDate: $from, toDate: $to) {
    accountId accountName ${SERIES_FIELDS}
  }
  accountBalance(accountId: $accountId, fromDate: $from, toDate: $to) {
    openingBalance totalIncome totalExpense closingBalance isInRed
  }
}`

const COMPANY_SERIES = `query SerieDeEmpresa($from: Date!, $to: Date!) {
  companyFinancialSeries(fromDate: $from, toDate: $to) { companyId ${SERIES_FIELDS} }
}`

export async function fetchAccountSeries(token: string, accountId: string, period: Period): Promise<AccountSeriesResult> {
  const variables = { accountId, from: period.fromDate, to: period.toDate }
  const data = await gql<{ accountFinancialSeries: AccountFinancialSeries; accountBalance: AccountSeriesResult['balance'] }>(
    ACCOUNT_SERIES, variables, token)
  return { series: data.accountFinancialSeries, balance: data.accountBalance }
}

export async function fetchCompanySeries(token: string, period: Period): Promise<CompanyFinancialSeries> {
  const variables = { from: period.fromDate, to: period.toDate }
  return (await gql<{ companyFinancialSeries: CompanyFinancialSeries }>(COMPANY_SERIES, variables, token))
    .companyFinancialSeries
}

/** Punto listo para la biblioteca: números para dibujar y los textos originales para tooltips y etiquetas. */
export interface ChartPoint {
  date: string
  label: string
  income: number
  expense: number
  balance: number
  raw: FinancialPoint
}

/** Solo para dibujar: la biblioteca necesita números. Los importes visibles se toman siempre de `raw`. */
export function toChartNumber(value: Decimal): number {
  return Number(value)
}

export function toChartPoints(points: FinancialPoint[]): ChartPoint[] {
  return points.map((p) => ({
    date: p.date,
    label: formatDate(p.date).replace(/ \d{4}$/, ''),
    income: toChartNumber(p.totalIncome),
    expense: toChartNumber(p.totalExpense),
    balance: toChartNumber(p.balance),
    raw: p,
  }))
}

/** Días con al menos un ingreso o egreso; 0 significa «sin movimientos en el período». */
export function daysWithMovements(points: FinancialPoint[]): number {
  return points.filter((p) => !isZeroDecimal(p.totalIncome) || !isZeroDecimal(p.totalExpense)).length
}

function isZeroDecimal(value: Decimal): boolean {
  return /^[+-]?0*(\.0*)?$/.test(value.trim())
}

// ---------- Comprobaciones con aritmética exacta (centavos en BigInt, nunca float) ----------

function toCents(value: Decimal): bigint {
  const match = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(value.trim())
  if (!match) throw new Error(`Importe inválido: ${value}`)
  const [, sign, int = '', frac = ''] = match
  const cents = BigInt(int || '0') * 100n + BigInt(frac.padEnd(2, '0').slice(0, 2) || '0')
  return sign === '-' ? -cents : cents
}

function fromCents(cents: bigint): Decimal {
  const negative = cents < 0n
  const abs = negative ? -cents : cents
  const frac = (abs % 100n).toString().padStart(2, '0')
  return `${negative ? '-' : ''}${abs / 100n}.${frac}`
}

/** Suma exacta de importes Decimal ("1800.00" + "-200.00" = "1600.00"). Solo se usa para comprobar. */
export function sumDecimals(values: Decimal[]): Decimal {
  return fromCents(values.reduce((acc, v) => acc + toCents(v), 0n))
}

/** "1600" y "1600.00" son el mismo importe. */
export function sameAmount(a: Decimal, b: Decimal): boolean {
  return toCents(a) === toCents(b)
}

/** Orden estable de las cuentas por accountId (el mismo de generalBalance.accounts). */
export function sortAccounts<T extends { accountId: string }>(accounts: T[]): T[] {
  return [...accounts].sort((a, b) => Number(a.accountId) - Number(b.accountId))
}
