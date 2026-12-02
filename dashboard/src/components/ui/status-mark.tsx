import { Check, CircleDashed, RefreshCw } from 'lucide-react'

// React Bits Status Mark, adapted to actual query states without a looping spinner.
export function StatusMark({ phase }: { phase: 'idle' | 'pending' | 'complete' }) {
  if (phase === 'pending') return <CircleDashed aria-hidden="true" />
  if (phase === 'complete') return <Check className="finmetrics-reveal text-success" aria-hidden="true" />
  return <RefreshCw aria-hidden="true" />
}
