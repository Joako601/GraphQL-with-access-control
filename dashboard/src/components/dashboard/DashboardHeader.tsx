import { LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

interface DashboardHeaderProps {
  pageHeading: string
  companyName: string | null
  onLogout: () => void
}

export function WorkspaceHeader({ title, children, onLogout }: { title: string; children: ReactNode; onLogout: () => void }) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
      <div className="min-w-0 space-y-2">
        <h1 className="text-[1.65rem] leading-tight font-semibold tracking-tight md:text-3xl">{title}</h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          {children}
        </div>
      </div>
      <Button variant="outline" onClick={onLogout} aria-label="Cerrar sesión" title="Cerrar sesión"
        className="size-11 rounded-md px-0 sm:h-9 sm:w-auto sm:px-3">
        <LogOut aria-hidden="true" />
        <span className="hidden sm:inline">Cerrar sesión</span>
      </Button>
    </header>
  )
}

export function DashboardHeader({ pageHeading, companyName, onLogout }: DashboardHeaderProps) {
  return (
    <WorkspaceHeader title={pageHeading} onLogout={onLogout}>
      {companyName && <span>{companyName}</span>}
      <span className={companyName ? 'border-l border-border pl-3 text-xs font-medium' : 'text-xs font-medium'}>MXN</span>
    </WorkspaceHeader>
  )
}
