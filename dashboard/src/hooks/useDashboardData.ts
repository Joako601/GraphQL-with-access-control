import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { fetchCompanyName, fetchGeneralBalance, type GeneralBalance } from '@/lib/api'
import type { ApiError } from '@/lib/graphql'
import type { PeriodQuery } from '@/lib/period'
import { toApiError, useFreshQuery } from './useApiQuery'

export type BalanceState =
  | { status: 'loading' }
  | { status: 'success'; data: GeneralBalance }
  | { status: 'error'; error: ApiError }

/**
 * Company name (once) and `generalBalance` for the shared period. Every «Actualizar» creates a new PeriodQuery,
 * so the balance is read again even with the same dates. Any UNAUTHENTICATED error ends the session.
 */
export function useDashboardData(token: string, query: PeriodQuery, onUnauthenticated: () => void) {
  const [companyName, setCompanyName] = useState<string | null>(null)
  const fetcher = useCallback(() => fetchGeneralBalance(token, query.period), [token, query])
  const { state: balance, reload: retry } = useFreshQuery(fetcher, onUnauthenticated)

  useEffect(() => {
    fetchCompanyName(token)
      .then(setCompanyName)
      .catch((err: unknown) => {
        const error = toApiError(err)
        if (error.code === 'UNAUTHENTICATED') return onUnauthenticated()
        // Non-fatal: only the company name is missing; the balance request reports its own errors.
        toast.error('No se pudo cargar el nombre de la empresa.', { description: error.message })
      })
  }, [token, onUnauthenticated])

  return { companyName, balance: balance as BalanceState, retry }
}
