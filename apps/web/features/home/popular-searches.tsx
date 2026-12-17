import { useTranslations } from "next-intl"

import { Link } from "@/i18n/navigation"
import type { City, Species } from "@/lib/dictionary"
import { emptyFilters, filtersHref } from "@/lib/listing-filters"
import { cn } from "@/lib/utils"

/** Anasayfadan bağlantı verilen tür ve şehir sahiplendirme sayfaları (slug'lar, gösterim sırasıyla). */
const POPULAR_SPECIES = ["kopek", "kedi"]
const POPULAR_CITIES = ["istanbul", "izmir", "ankara"]

/**
 * Arama alanının altındaki "Popüler aramalar" bağlantıları (/kedi-sahiplendirme, /izmir-sahiplendirme…): ziyaretçiye
 * kısayol, arama motorlarına anasayfadan açıklayıcı metinli iç bağlantı. Mobilde türler gizlenir — hemen üstteki
 * çipler aynı sayfalara gider.
 */
export function PopularSearches({ cities, species }: { cities: City[]; species: Species[] }) {
  const t = useTranslations("HomePage")
  const links = [
    ...POPULAR_SPECIES.flatMap((slug) => species.filter((s) => s.slug === slug)).map((s) => ({
      name: s.name,
      href: filtersHref({ ...emptyFilters, species: s.slug }),
      desktopOnly: true,
    })),
    ...POPULAR_CITIES.flatMap((slug) => cities.filter((c) => c.slug === slug)).map((c) => ({
      name: c.name,
      href: filtersHref({ ...emptyFilters, city: c.slug }),
      desktopOnly: false,
    })),
  ]
  if (links.length === 0) return null

  return (
    <nav aria-labelledby="popular-searches" className="text-[15px] lg:flex lg:items-baseline lg:gap-4">
      <p id="popular-searches" className="shrink-0 font-extrabold text-heading">
        {t("popularSearches")}
      </p>
      <ul className="flex flex-wrap gap-x-5">
        {links.map((link) => (
          <li key={link.name} className={cn(link.desktopOnly && "max-lg:hidden")}>
            <Link
              href={link.href}
              className="inline-flex min-h-tap items-center text-body underline-offset-4 hover:text-primary hover:underline"
            >
              {t("popularSearch", { name: link.name })}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
