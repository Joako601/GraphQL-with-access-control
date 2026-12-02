import { useEffect, useRef } from 'react'
import { ChartBar, ChartLine, FolderTree, Landmark, LayoutDashboard, PanelLeftClose, PanelLeftOpen, ShieldCheck, Users, type LucideIcon } from 'lucide-react'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { routeHref, type Route } from '@/lib/route'
import type { SessionUser } from '@/lib/session'
import { cn } from '@/lib/utils'
import './sidebar.css'

interface NavItem { label: string; route: Route; icon: LucideIcon; permission?: string }

// Ambos formatos del menú usan las mismas rutas y permisos.
const NAV_GROUPS: readonly { title: string; items: NavItem[] }[] = [
  {
    title: 'Financiero',
    items: [{ label: 'Resumen', route: { section: 'financiero' }, icon: LayoutDashboard }],
  },
  {
    title: 'Gráficas',
    items: [
      { label: 'Por cuenta', route: { section: 'graficas', view: 'cuenta' }, icon: ChartBar },
      { label: 'Empresa', route: { section: 'graficas', view: 'empresa' }, icon: ChartLine },
    ],
  },
  {
    title: 'Administración',
    items: [
      { label: 'Usuarios', route: { section: 'admin', module: 'usuarios' }, icon: Users },
      { label: 'Cuentas', route: { section: 'admin', module: 'cuentas' }, icon: Landmark },
      { label: 'Conceptos', route: { section: 'admin', module: 'conceptos' }, icon: FolderTree },
      { label: 'Roles y permisos', route: { section: 'admin', module: 'roles' }, icon: ShieldCheck, permission: 'roles.read' },
    ],
  },
]

function isCurrent(item: Route, current: Route): boolean {
  return routeHref(item) === routeHref(current)
}

function NavLink({ item, current, compact = false, collapsed = false }: {
  item: NavItem; current: Route; compact?: boolean; collapsed?: boolean
}) {
  const active = isCurrent(item.route, current)
  const Icon = item.icon
  const link = (
    <a href={routeHref(item.route)} aria-current={active ? 'page' : undefined} aria-label={collapsed ? item.label : undefined}
      className={cn('flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm whitespace-nowrap outline-offset-2 motion-safe:transition-colors',
        compact && 'h-11 shrink-0 border border-white/10 px-2 sm:px-2.5',
        collapsed && 'mx-auto w-9 justify-center px-0',
        active ? 'bg-accent font-semibold text-accent-foreground' : 'text-muted-foreground hover:bg-white/[.06] hover:text-foreground')}>
      <Icon className={cn('size-4 shrink-0', compact && 'hidden sm:block')} aria-hidden="true" />
      {!collapsed && item.label}
    </a>
  )
  return collapsed ? (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10} className="motion-reduce:animate-none">{item.label}</TooltipContent>
    </Tooltip>
  ) : link
}

function visibleItems(items: NavItem[], permissions: string[]) {
  return items.filter(({ permission }) => !permission || permissions.includes(permission))
}

interface NavProps { route: Route; permissions: string[] }

export function Sidebar({ user, route, permissions, collapsed, onToggle }: NavProps & {
  user: SessionUser; collapsed: boolean; onToggle: () => void
}) {
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const label = collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'
  return (
    <aside className="finmetrics-sidebar sticky top-0 hidden h-svh shrink-0 flex-col overflow-hidden border-r border-white/10 bg-sidebar px-3 py-5 lg:flex">
      <div className={cn('flex items-center gap-2', collapsed && 'flex-col')}>
        <a href="#/financiero" aria-label="FinMetrics, resumen" className="rounded-sm outline-offset-2">
          <BrandLogo markOnly={collapsed} className={cn('h-auto', collapsed ? 'w-8' : 'w-36')} />
        </a>
        <button type="button" onClick={onToggle} aria-label={label} title={label} aria-expanded={!collapsed}
          aria-controls="desktop-sections"
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground outline-offset-2 hover:bg-white/[.07] hover:text-foreground motion-safe:transition-[color,background-color,transform] motion-safe:active:scale-95">
          <ToggleIcon className="size-4" aria-hidden="true" />
        </button>
      </div>
      {/* React Bits Warm Tooltip. Radix shares the delay across adjacent destinations. */}
      <TooltipProvider delayDuration={260} skipDelayDuration={360}>
        <nav id="desktop-sections" aria-label="Secciones" className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto p-1 [scrollbar-width:none]">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className={cn(collapsed && 'border-b border-white/[.07] pb-3 last:border-0')}>
              {!collapsed && <p className="mb-1 px-2.5 text-xs font-medium text-muted-foreground">{group.title}</p>}
              <div className="space-y-0.5">
                {visibleItems(group.items, permissions).map((item) =>
                  <NavLink key={item.label} item={item} current={route} collapsed={collapsed} />)}
              </div>
            </div>
          ))}
        </nav>
      </TooltipProvider>
      <div title={user.email} className={cn('flex min-w-0 items-center gap-2 border-t border-white/10 pt-3', collapsed && 'justify-center')}>
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-md bg-accent text-xs font-semibold text-accent-foreground">
          {user.name.trim().slice(0, 1).toUpperCase()}
        </span>
        {!collapsed && <div className="min-w-0">
          <p className="truncate text-xs font-semibold">{user.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
        </div>}
      </div>
    </aside>
  )
}

/** Debajo de lg la barra lateral se oculta: el mismo menú queda arriba, en una fila desplazable. */
export function MobileNav({ route, permissions }: NavProps) {
  const sections = useRef<HTMLElement>(null)
  const current = routeHref(route)
  const count = permissions.length

  useEffect(() => {
    const nav = sections.current
    const active = nav?.querySelector('[aria-current="page"]')
    if (!nav?.clientWidth || !active) return
    const bounds = nav.getBoundingClientRect()
    const item = active.getBoundingClientRect()
    if (item.left < bounds.left) nav.scrollLeft += item.left - bounds.left - 4
    else if (item.right > bounds.right) nav.scrollLeft += item.right - bounds.right + 4
  }, [current, count])

  return (
    <div className="flex min-w-0 items-center gap-3 lg:hidden">
      <BrandLogo markOnly className="h-auto w-8 shrink-0" />
      <nav ref={sections} aria-label="Secciones" className="flex min-w-0 gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
        {NAV_GROUPS.flatMap((group) => visibleItems(group.items, permissions)).map((item) => (
          <NavLink key={item.label} item={item} current={route} compact />
        ))}
      </nav>
    </div>
  )
}
