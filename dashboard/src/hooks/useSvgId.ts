import { useId } from 'react'

/** useId() can contain characters (":", "«") that break `url(#id)` in SVG; keep only safe ones. */
export function useSvgId(prefix: string): string {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
}
