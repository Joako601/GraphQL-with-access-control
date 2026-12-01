import { useCallback, useEffect, useState } from 'react'
import { AdminPage } from '@/components/admin/AdminPage'
import { ChartsPage } from '@/components/charts/ChartsPage'
import { DashboardPage } from '@/components/dashboard/DashboardPage'
import { MobileNav, Sidebar } from '@/components/dashboard/Sidebar'
import { LoginPage } from '@/components/login/LoginPage'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useHashRoute } from '@/hooks/useHashRoute'
import { useApiQuery } from '@/hooks/useApiQuery'
import { usePeriod } from '@/hooks/usePeriod'
import { fetchMe } from '@/lib/admin'
import type { Route } from '@/lib/route'
import { clearSession, readSession, saveSession, type Session } from '@/lib/session'

const EXPIRED_MESSAGE = 'Tu sesión expiró o el token no es válido. Inicia sesión de nuevo.'

/** Una sola aplicación: mismo login, mismo menú; cambia la sección (financiero o administración). */
function AppShell({ session, route, onLogout, onUnauthenticated }: {
  session: Session; route: Route; onLogout: () => void; onUnauthenticated: () => void
}) {
  const fetcher = useCallback(() => fetchMe(session.token), [session.token])
  const { state, reload } = useApiQuery(fetcher, onUnauthenticated)
  const permissions = state.status === 'success' ? state.data.permissions : []
  // Unidad III, Actividad 4: un solo período para el resumen y las gráficas; cambiar de sección lo conserva.
  const { query, apply } = usePeriod()
  useEffect(() => {
    window.addEventListener('hashchange', reload)
    return () => window.removeEventListener('hashchange', reload)
  }, [reload])

  return (
    <div className="flex min-h-svh bg-background">
      <Sidebar user={session.user} route={route} permissions={permissions} />
      <main className="mx-auto w-full max-w-7xl min-w-0 space-y-6 p-4 md:p-8">
        <MobileNav route={route} permissions={permissions} />
        {route.section === 'admin' && (
          <AdminPage session={session} module={route.module} state={state} reload={reload}
            onLogout={onLogout} onUnauthenticated={onUnauthenticated} />
        )}
        {route.section === 'graficas' && (
          <ChartsPage session={session} view={route.view} query={query} onApplyPeriod={apply}
            onLogout={onLogout} onUnauthenticated={onUnauthenticated} />
        )}
        {route.section === 'financiero' && (
          <DashboardPage session={session} query={query} onApplyPeriod={apply}
            onLogout={onLogout} onUnauthenticated={onUnauthenticated} />
        )}
      </main>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(readSession)
  const [notice, setNotice] = useState<string | null>(null)
  const route = useHashRoute()

  const handleLogin = useCallback((newSession: Session) => {
    saveSession(newSession)
    setNotice(null)
    setSession(newSession)
  }, [])

  // Cerrar sesión borra el token y vuelve al login, igual que en la actividad 1.
  const endSession = useCallback((message: string | null) => {
    clearSession()
    setNotice(message)
    setSession(null)
  }, [])

  const handleExpired = useCallback(() => endSession(EXPIRED_MESSAGE), [endSession])
  const handleLogout = useCallback(() => endSession(null), [endSession])

  return (
    <TooltipProvider>
      {session ? (
        <AppShell session={session} route={route} onLogout={handleLogout} onUnauthenticated={handleExpired} />
      ) : (
        <LoginPage notice={notice} onLogin={handleLogin} />
      )}
      <Toaster theme="dark" position="top-right" />
    </TooltipProvider>
  )
}
