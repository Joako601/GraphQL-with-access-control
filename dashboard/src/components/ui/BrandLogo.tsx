import { useSvgId } from '@/hooks/useSvgId'

export function BrandLogo({ className, markOnly = false, outline = false }: {
  className?: string; markOnly?: boolean; outline?: boolean
}) {
  const filterId = useSvgId('finmetrics-background')
  return (
    <svg role="img" aria-label="FinMetrics" className={className}
      viewBox={markOnly ? '230 273 256 222' : '230 273 930 222'}>
      <defs>
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  3.4 3.4 3.4 0 -1.65" result="logo" />
          {outline && <>
            <feMorphology in="logo" operator="erode" radius="3.5" result="inner" />
            <feComposite in="logo" in2="inner" operator="out" result="contour" />
            <feFlood floodColor="#ccecf4" />
            <feComposite in2="contour" operator="in" />
          </>}
        </filter>
      </defs>
      {/* Keep the supplied lettering and colors. The crop and background removal happen at render time. */}
      <image href={`${import.meta.env.BASE_URL}finmetrics-brand.png`} width="1376" height="768" filter={`url(#${filterId})`} />
    </svg>
  )
}
