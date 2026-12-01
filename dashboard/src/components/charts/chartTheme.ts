// Colores de las gráficas sobre el fondo oscuro del dashboard. Además del tono, cada serie se distingue por la
// forma: ingresos = barra sólida, egresos = barra rayada, saldo = línea gruesa con puntos.
export const CHART_COLORS = {
  income: '#34d399',
  expense: '#fb7185',
  balance: '#60a5fa',
  negative: '#f87171',
  opening: '#a1a1aa',
  grid: 'rgba(255,255,255,0.08)',
  axis: '#a1a1aa',
  text: '#e4e4e7',
} as const

export const AXIS_TICK = { fill: CHART_COLORS.axis, fontSize: 13 }
export const AXIS_LABEL = { fill: CHART_COLORS.text, fontSize: 13 }

const TICK_FORMAT = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 })

/** Marcas del eje Y: la biblioteca calcula valores redondos; aquí se agrupan miles ("12,000"). */
export function formatAxisTick(value: number): string {
  return TICK_FORMAT.format(value)
}
