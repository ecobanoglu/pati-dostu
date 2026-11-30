import { Home, LayoutGrid, MessageCircle, Search } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"
import { Suspense } from "react"

import { PdMark } from "@/components/brand/logo"
import { ListingCard } from "@/components/listing/listing-card"
import { buttonVariants } from "@/components/ui/button"
import { getPathname, Link } from "@/i18n/navigation"
import { emptyFilters, toApiQuery } from "@/lib/listing-filters"
import { getListings } from "@/lib/listings"
import { cn } from "@/lib/utils"

/** "Yuva bekleyenler": en yeni 3 ilan (1 dakika önbellekli ilan listesiyle aynı kaynak). */
async function WaitingListings() {
  const [t, locale] = await Promise.all([getTranslations("StaticPages.notFound"), getLocale()])
  const page = await getListings(toApiQuery(emptyFilters, locale, 3))
  if (page.items.length === 0) return null
  return (
    <section aria-labelledby="waiting-title" className="grid gap-4">
      <h2 id="waiting-title" className="text-h4 font-extrabold text-heading lg:text-h3">
        {t("waiting")}
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {page.items.map((listing) => (
          <li key={listing.id}>
            <ListingCard listing={listing} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * 404 (tasarım 06-genel-sayfalar/01, 07): logo, "404", "Bu sayfa yuvasını bulamadı", ilan araması (JavaScript'siz
 * de çalışan GET formu → /ilanlar?ara=), Anasayfa / Tüm ilanlar / Topluluk kısayolları ve "Yuva bekleyenler".
 */
export async function NotFoundView() {
  const [t, locale] = await Promise.all([getTranslations("StaticPages.notFound"), getLocale()])
  const action = getPathname({ href: "/listings", locale })
  return (
    <div className="mx-auto grid max-w-site gap-12 px-4 pt-12 pb-16 lg:px-6 lg:pt-20">
      <section className="mx-auto grid max-w-xl justify-items-center gap-4 text-center">
        <PdMark className="size-24 lg:size-28" />
        <p className="text-[56px] leading-none font-extrabold text-primary lg:text-[72px]">{t("code")}</p>
        <h1 className="text-h3 font-extrabold text-heading lg:text-h2">{t("title")}</h1>
        <p className="leading-7 text-body">{t("text")}</p>
        <form role="search" action={action} method="get" className="flex w-full gap-2">
          <label className="relative flex-1">
            <span className="sr-only">{t("searchLabel")}</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-body"
            />
            <input
              type="search"
              name="ara"
              maxLength={100}
              placeholder={t("searchPlaceholder")}
              className="h-12 w-full rounded-lg border border-input bg-background pr-4 pl-10 text-base text-heading placeholder:text-body/70 focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring"
            />
          </label>
          <button type="submit" className={buttonVariants()}>
            {t("search")}
          </button>
        </form>
        <nav aria-label={t("shortcuts")}>
          <ul className="flex flex-wrap justify-center gap-2">
            {(
              [
                { href: "/", label: t("home"), icon: Home },
                { href: "/listings", label: t("listings"), icon: LayoutGrid },
                { href: "/community", label: t("community"), icon: MessageCircle },
              ] as const
            ).map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "min-h-tap gap-2")}>
                  <Icon aria-hidden="true" className="size-4" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>
      <Suspense fallback={null}>
        <WaitingListings />
      </Suspense>
    </div>
  )
}
