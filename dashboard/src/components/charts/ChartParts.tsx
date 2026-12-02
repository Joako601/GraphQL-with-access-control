import type { ReactNode } from 'react'
import { useSvgId } from '@/hooks/useSvgId'
import { CalendarOff, CircleCheck, CircleX } from 'lucide-react'
import { AccessDenied, RequestError } from '@/components/dashboard/States'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { QueryState } from '@/hooks/useApiQuery'
import { formatMoney } from '@/lib/format'
import { daysWithMovements, type FinancialSeries } from '@/lib/series'
import { CHART_COLORS } from './chartTheme'

/** Tarjeta de una gráfica: el título es la pregunta que responde; la descripción, el período y la unidad. */
export function ChartCard({ title, description, actions, children }: {
  title: string; description: ReactNode; actions?: ReactNode; children: ReactNode
}) {
  return (
    <Card className="rounded-lg border border-white/10 bg-card py-4 ring-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3 px-5">
        <div className="space-y-1">
          <CardTitle className="text-lg md:text-xl">{title}</CardTitle>
          <CardDescription className="text-sm">{description}</CardDescription>
        </div>
        {actions}
      </CardHeader>
      <CardContent className="space-y-4 px-5">{children}</CardContent>
    </Card>
  )
}

export function ChartSkeleton({ height = 420 }: { height?: number }) {
  return <Skeleton aria-busy="true" aria-label="Cargando gráfica" className="w-full rounded-xl" style={{ height }} />
}

export function EmptySeriesNote({ series }: { series: FinancialSeries }) {
  if (daysWithMovements(series.points) > 0) return null
  return (
    <Alert>
      <CalendarOff />
      <AlertTitle>Sin movimientos en el período</AlertTitle>
      <AlertDescription>
        Cada día aparece con ingresos y egresos en 0.00; el saldo se conserva en {formatMoney(series.closingBalance)} MXN.
      </AlertDescription>
    </Alert>
  )
}

export function SeriesError({ state, onRetry }: { state: QueryState<unknown>; onRetry: () => void }) {
  if (state.status !== 'error') return null
  return state.error.code === 'FORBIDDEN' ? <AccessDenied /> : <RequestError error={state.error} onRetry={onRetry} />
}

export type LegendKind = 'bar' | 'hatch' | 'line'

function Swatch({ kind, color }: { kind: LegendKind; color: string }) {
  const hatchId = useSvgId('legend-hatch')
  if (kind === 'line') {
    return (
      <svg width="28" height="14" aria-hidden="true">
        <line x1="1" y1="7" x2="27" y2="7" stroke={color} strokeWidth="3" />
        <circle cx="14" cy="7" r="4" fill={color} stroke="#09090b" strokeWidth="1.5" />
      </svg>
    )
  }
  return (
    <svg width="16" height="16" aria-hidden="true">
      {kind === 'hatch' && <HatchPattern id={hatchId} color={color} />}
      <rect x="1" y="1" width="14" height="14" rx="2" fill={kind === 'hatch' ? `url(#${hatchId})` : color}
        stroke={color} strokeWidth="1.5" />
    </svg>
  )
}

/** Leyenda propia (HTML) para mostrar también la textura: sólida, rayada o línea. */
export function ChartLegend({ items }: { items: { kind: LegendKind; color: string; label: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label="Leyenda">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <Swatch kind={item.kind} color={item.color} />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

/** Rayado diagonal para los egresos (y saldos negativos): no depende solo del color. */
export function HatchPattern({ id, color }: { id: string; color: string }) {
  return (
    <defs>
      <pattern id={id} patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
        <rect width="6" height="6" fill={color} fillOpacity="0.3" />
        <line x1="0" y1="0" x2="0" y2="6" stroke={color} strokeWidth="3" />
      </pattern>
    </defs>
  )
}

/** Comprobación visible: dos importes del API que deben ser iguales. */
export function MatchCheck({ ok, children }: { ok: boolean; children: ReactNode }) {
  const Icon = ok ? CircleCheck : CircleX
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <Icon className="size-4 shrink-0" style={{ color: ok ? CHART_COLORS.income : CHART_COLORS.negative }} />
      <span>{children}</span>
      <span className={ok ? 'text-success' : 'text-red-400'}>{ok ? 'Coinciden.' : 'No coinciden.'}</span>
    </p>
  )
}
