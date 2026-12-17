import { useTranslations } from "next-intl"

import { Link } from "@/i18n/navigation"
import type { City, Species } from "@/lib/dictionary"
import { emptyFilters, filtersHref } from "@/lib/listing-filters"
import { cn } from "@/lib/utils"

/** Anasayfadan bağlantı verilen tür ve şehir sahiplendirme sayfaları (slug'lar, gösterim sırasıyla). */
const POPULAR_SPECIES = ["kopek", "kedi"]
const POPULAR_CITIES = ["istanbul", "izmir", "ankara"]

/**
 * Arama alanının altındaki virgülle ayrılmış popüler arama bağlantıları (/kedi-sahiplendirme, /izmir-sahiplendirme…): ziyaretçiye
 * kısayol, arama motorlarına anasayfadan açıklayıcı metinli iç bağlantı. Mobilde türler gizlenir — hemen üstteki
 * çipler aynı sayfalara gider. Başlık görünmez, yalnız ekran okuyucuya söylenir (karar).
 */
export function PopularSearches({ cities, species }: { cities: City[]; species: Species[] }) {
  const t = useTranslations("HomePage")
  const links = [
    ...POPULAR_SPECIES.flatMap((slug) => species.filter((s) => s.slug === slug)).map((s) => ({
      label: t("popularSpecies", { name: s.name }),
      href: filtersHref({ ...emptyFilters, species: s.slug }),
      desktopOnly: true,
    })),
    ...POPULAR_CITIES.flatMap((slug) => cities.filter((c) => c.slug === slug)).map((c) => ({
      label: t("popularCity", { name: c.name }),
      href: filtersHref({ ...emptyFilters, city: c.slug }),
      desktopOnly: false,
    })),
  ]
  if (links.length === 0) return null

  return (
    <nav aria-label={t("popularSearches")} className="text-[15px] leading-7 text-body">
      <ul>
        {links.map((link, i) => (
          <li key={link.label} className={cn("inline", link.desktopOnly && "max-lg:hidden")}>
            <Link href={link.href} className="underline-offset-4 hover:text-primary hover:underline">
              {link.label}
            </Link>
            {i < links.length - 1 && ", "}
          </li>
        ))}
      </ul>
    </nav>
  )
}
