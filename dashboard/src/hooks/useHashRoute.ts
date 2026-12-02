import { useEffect, useState } from 'react'
import { parseRoute, routeHref } from '@/lib/route'

export function useHashRoute() {
  const [current, setCurrent] = useState(() => ({
    route: parseRoute(window.location.hash),
    sectionChange: 0,
  }))
  useEffect(() => {
    const onChange = () => {
      const route = parseRoute(window.location.hash)
      setCurrent((previous) => {
        if (routeHref(previous.route) === routeHref(route)) return previous
        // Subviews update the route without restarting the section transition.
        return { route, sectionChange: previous.sectionChange + Number(previous.route.section !== route.section) }
      })
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return current
}
