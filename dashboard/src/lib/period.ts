export interface Period {
  fromDate: string
  toDate: string
}

// Unidad III, Actividad 4: período principal del conjunto de visualización (pruebas/unidad3_actividad4_datos.py).
// Los datos de control (Banco / Caja / Ahorro del 26 al 30 de octubre) se consultan cambiando las fechas.
export const DEFAULT_PERIOD: Period = { fromDate: '2026-11-01', toDate: '2026-11-30' }

/**
 * Período aplicado con «Actualizar». Vive una sola vez en AppShell y alimenta indicadores, tablas y gráficas.
 * `version` cambia en cada clic aunque las fechas sean las mismas: así «Actualizar» vuelve a consultar el API
 * (por ejemplo, después de registrar un movimiento nuevo).
 */
export interface PeriodQuery {
  period: Period
  version: number
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

/** Returns a user-facing error message, or null when the period can be sent to the API. */
export function validatePeriod({ fromDate, toDate }: Period): string | null {
  if (!fromDate || !toDate) return 'Selecciona ambas fechas.'
  if (!isValidIsoDate(fromDate) || !isValidIsoDate(toDate)) return 'Alguna de las fechas no es válida.'
  // ISO dates compare correctly as strings.
  if (fromDate > toDate) return 'La fecha inicial no puede ser posterior a la fecha final.'
  return null
}
