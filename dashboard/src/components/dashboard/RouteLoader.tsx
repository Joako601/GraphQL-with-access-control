import { BrandLogo } from '@/components/ui/BrandLogo'
import './route-loader.css'

export function RouteLoader() {
  return (
    <div aria-hidden="true" className="finmetrics-route-loader">
      <div className="finmetrics-route-loader-logo">
        <BrandLogo outline className="finmetrics-route-loader-outline" />
        <BrandLogo className="finmetrics-route-loader-fill" />
      </div>
    </div>
  )
}
