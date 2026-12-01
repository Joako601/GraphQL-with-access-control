// Navegación por hash (#/admin/usuarios): una sola aplicación, sin servidor de rutas ni dependencia nueva.
// Recargar la página conserva la sección.

export type AdminModule = 'usuarios' | 'cuentas' | 'conceptos' | 'roles'
export type ChartsView = 'cuenta' | 'empresa'
export type Route =
  | { section: 'financiero' }
  | { section: 'graficas'; view: ChartsView }
  | { section: 'admin'; module: AdminModule }

export const ADMIN_MODULES: readonly AdminModule[] = ['usuarios', 'cuentas', 'conceptos', 'roles']
export const CHARTS_VIEWS: readonly ChartsView[] = ['cuenta', 'empresa']

export function parseRoute(hash: string): Route {
  const [section, module] = hash.replace(/^#\/?/, '').split('/')
  if (section === 'admin') {
    return { section: 'admin', module: ADMIN_MODULES.find((m) => m === module) ?? 'usuarios' }
  }
  if (section === 'graficas') {
    return { section: 'graficas', view: CHARTS_VIEWS.find((v) => v === module) ?? 'cuenta' }
  }
  return { section: 'financiero' }
}

export function routeHref(route: Route): string {
  if (route.section === 'admin') return `#/admin/${route.module}`
  if (route.section === 'graficas') return `#/graficas/${route.view}`
  return '#/financiero'
}
