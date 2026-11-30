import { SiteFooter } from "@/components/layout/site-footer"
import { SiteHeader } from "@/components/layout/site-header"
import { NotFoundView } from "@/features/static-pages/not-found-view"

/**
 * Site düzeni dışındaki gruplarda (ilan / konu detayı, editör, admin, giriş) 404: site menüsü ve footer'la birlikte
 * aynı 404 sayfası.
 */
export default function LocaleNotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <NotFoundView />
      </main>
      <SiteFooter />
    </div>
  )
}
