import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import { CalendarRange, ChevronDown } from 'lucide-react'
import { Popover } from 'radix-ui'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { StatusMark } from '@/components/ui/status-mark'
import type { BalanceState } from '@/hooks/useDashboardData'
import { validatePeriod, type Period } from '@/lib/period'
import { periodLabel } from './periodLabel'

const Calendar = lazy(() => import('@/components/ui/calendar'))

interface PeriodControlsProps {
  value: Period
  status: BalanceState['status']
  onSubmit: (period: Period) => void
}

function localDate(value: string) {
  if (!value) return undefined
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime()) ? undefined : date
}

function dateValue(date?: Date) {
  if (!date) return ''
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('-')
}

export function PeriodControls({ value, status, onSubmit }: PeriodControlsProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(value)
  const [month, setMonth] = useState(() => localDate(value.fromDate) ?? new Date())
  const [error, setError] = useState<string | null>(null)
  const [requested, setRequested] = useState(false)
  const loading = status === 'loading'
  const complete = requested && status === 'success'
  const from = localDate(draft.fromDate)
  const to = localDate(draft.toDate)

  useEffect(() => {
    if (!requested || loading) return
    const timer = window.setTimeout(() => setRequested(false), 850)
    return () => window.clearTimeout(timer)
  }, [requested, loading])

  function requestPeriod(period: Period) {
    setRequested(true)
    onSubmit(period)
  }

  function changeOpen(next: boolean) {
    if (next) {
      setDraft(value)
      setMonth(localDate(value.fromDate) ?? new Date())
      setError(null)
    }
    setOpen(next)
  }

  function applyPeriod(event: FormEvent) {
    event.preventDefault()
    const message = validatePeriod(draft)
    setError(message)
    if (message) return
    setOpen(false)
    requestPeriod(draft)
  }

  return (
    <div role="group" aria-label="Controles de período" className="flex flex-wrap items-center gap-2">
      <Popover.Root open={open} onOpenChange={changeOpen}>
        <Popover.Trigger asChild>
          <Button type="button" variant="outline" className="h-11 max-w-full gap-2 rounded-md px-2.5 sm:h-9 sm:px-3">
            <CalendarRange aria-hidden="true" />
            <span className="sr-only">Elegir período: </span>
            {periodLabel(value.fromDate, value.toDate)}
            <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
          </Button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content aria-label="Período de consulta" align="start" sideOffset={8} collisionPadding={8}
            className="finmetrics-calendar z-40 max-h-[var(--radix-popover-content-available-height)] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-xl">
            <form onSubmit={applyPeriod} className="space-y-3">
              <p className="text-sm font-semibold">Período de consulta</p>
              <Suspense fallback={<p className="grid h-64 place-items-center text-xs text-muted-foreground">Cargando calendario…</p>}>
                <Calendar mode="range" showOutsideDays resetOnSelect month={month} onMonthChange={setMonth}
                  selected={from ? { from, to: to && to >= from ? to : undefined } : undefined}
                  onSelect={(range) => {
                    setDraft({ fromDate: dateValue(range?.from), toDate: dateValue(range?.to) })
                    setError(null)
                  }} />
              </Suspense>
              <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
                {([{ id: 'fromDate', label: 'Desde' }, { id: 'toDate', label: 'Hasta' }] as const).map(({ id, label }) => (
                  <div key={id} className="grid min-w-0 gap-1">
                    <Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>
                    <Input id={id} type="date" value={draft[id]} aria-invalid={!!error}
                      onChange={(event) => {
                        const date = event.target.value
                        setDraft((previous) => ({ ...previous, [id]: date }))
                        const nextMonth = localDate(date)
                        if (nextMonth) setMonth(nextMonth)
                        setError(null)
                      }}
                      className="h-8 rounded-md px-2 text-xs [color-scheme:dark]" />
                  </div>
                ))}
              </div>
              {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
              <div className="flex justify-end gap-2">
                <Popover.Close asChild><Button type="button" variant="ghost">Cancelar</Button></Popover.Close>
                <Button type="submit" disabled={loading}>Aplicar período</Button>
              </div>
            </form>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <Button type="button" variant="outline" disabled={loading} aria-busy={loading} aria-label="Actualizar" title="Actualizar"
        onClick={() => requestPeriod(value)} className="h-11 min-w-11 rounded-md px-2.5 sm:h-9 sm:px-3">
        <StatusMark phase={loading ? 'pending' : complete ? 'complete' : 'idle'} />
        <span className="hidden min-[420px]:inline">Actualizar</span>
      </Button>
      <span role="status" className="sr-only">{complete ? 'Consulta actualizada' : ''}</span>
    </div>
  )
}
