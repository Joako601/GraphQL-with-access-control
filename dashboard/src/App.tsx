import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { DashboardPage } from '@/components/dashboard/DashboardPage'
import { RouteLoader } from '@/components/dashboard/RouteLoader'
import { MobileNav, Sidebar } from '@/components/dashboard/Sidebar'
import { LoginPage } from '@/components/login/LoginPage'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useHashRoute } from '@/hooks/useHashRoute'
import { useApiQuery } from '@/hooks/useApiQuery'
import { usePeriod } from '@/hooks/usePeriod'
import { fetchMe } from '@/lib/admin'
import { clearSession, readSession, saveSession, type Session } from '@/lib/session'

const AdminPage = lazy(() => import('@/components/admin/AdminPage').then(({ AdminPage }) => ({ default: AdminPage })))
const ChartsPage = lazy(() => import('@/components/charts/ChartsPage').then(({ ChartsPage }) => ({ default: ChartsPage })))

const EXPIRED_MESSAGE = 'Tu sesión expiró o el token no es válido. Inicia sesión de nuevo.'
const SIDEBAR_KEY = 'finmetrics.sidebar-collapsed'

/** Una sola aplicación: mismo login, mismo menú; cambia la sección (financiero o administración). */
function AppShell({ session, onLogout, onUnauthenticated }: {
  session: Session; onLogout: () => void; onUnauthenticated: () => void
}) {
  const { route, sectionChange } = useHashRoute()
  const fetcher = useCallback(() => fetchMe(session.token), [session.token])
  const { state, reload } = useApiQuery(fetcher, onUnauthenticated)
  const permissions = state.status === 'success' ? state.data.permissions : []
  // Unidad III, Actividad 4: un solo período para el resumen y las gráficas; cambiar de sección lo conserva.
  const { query, apply } = usePeriod()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(SIDEBAR_KEY) === 'true')
  useEffect(() => {
    window.addEventListener('hashchange', reload)
    return () => window.removeEventListener('hashchange', reload)
  }, [reload])

  return (
    <div data-collapsed={collapsed} className="finmetrics-shell flex min-h-svh bg-background">
      <Sidebar user={session.user} route={route} permissions={permissions} collapsed={collapsed} onToggle={() => {
        localStorage.setItem(SIDEBAR_KEY, String(!collapsed))
        setCollapsed(!collapsed)
      }} />
      <main className="w-full min-w-0 space-y-4 p-4 md:p-6 xl:px-8">
        <MobileNav route={route} permissions={permissions} />
        <Suspense fallback={<p role="status" className="py-4 text-sm text-muted-foreground">Cargando sección…</p>}>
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
        </Suspense>
      </main>
      {sectionChange > 0 && <RouteLoader key={sectionChange} />}
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(readSession)
  const [notice, setNotice] = useState<string | null>(null)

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
        <AppShell session={session} onLogout={handleLogout} onUnauthenticated={handleExpired} />
      ) : (
        <LoginPage notice={notice} onLogin={handleLogin} />
      )}
      <Toaster theme="dark" position="top-right" />
    </TooltipProvider>
  )
}
