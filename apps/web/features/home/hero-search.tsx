"use client"

import { Cake, ChevronDown, MapPin, PawPrint, Search, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useId } from "react"

import { Button } from "@/components/ui/button"
import { getPathname, useRouter } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import type { City, Species } from "@/lib/dictionary"
import { filtersHref, parseFilters, toUrlValue } from "@/lib/listing-filters"

/** Anasayfa arama formundaki yaş seçenekleri (API değerleri; formda URL karşılıkları gönderilir). */
const AGES = ["puppy", "young", "adult", "senior"] as const

/**
 * Arama çubuğunun tek bölümü: solda ikon, üstte küçük etiket, altında çerçevesiz açılır liste. Liste bölümün tamamını
 * kaplar, yani etikete ya da ikona tıklamak da listeyi açar. Üzerine gelince açık mor olur; tarayıcı açılan
 * listeyi de kutunun rengiyle çizdiği için seçeneklerin zemini ayrıca beyaz verilir. Dar masaüstünde ikon gizlenir.
 */
function Segment({
  label,
  name,
  Icon,
  emptyLabel,
  options,
}: {
  label: string
  name: string
  Icon: LucideIcon
  emptyLabel: string
  options: { value: string; label: string }[]
}) {
  const id = useId()
  return (
    <div className="group relative min-w-0 flex-1">
      <Icon
        aria-hidden="true"
        className="pointer-events-none absolute z-10 top-1/2 left-3 size-5.5 -translate-y-1/2 text-primary max-xl:hidden"
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute z-10 top-2 left-2 text-[13px] font-extrabold text-heading xl:left-11"
      >
        {label}
      </label>
      <select
        id={id}
        name={name}
        defaultValue=""
        className="h-15 w-full cursor-pointer appearance-none truncate rounded-lg bg-background transition-colors hover:bg-smoke pt-6 pr-5.5 pb-1.5 pl-2 text-[15px] text-body focus-visible:outline-2 focus-visible:outline-ring xl:pl-11"
      >
        <option value="" className="bg-background">
          {emptyLabel}
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-background">
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute z-10 right-1 bottom-2.5 size-4 text-body group-hover:text-primary"
      />
    </div>
  )
}

/** Bölümler arasındaki ince dikey çizgi. */
function Divider() {
  return <span aria-hidden="true" className="h-10 w-px shrink-0 bg-border" />
}

/**
 * Masaüstü hero arama çubuğu: Şehir | Tür | Yaş + Ara → ilan listesi (tek satır, çerçevesiz alanlar — karar).
 * Tür/şehir adres yoluna yazılır (/izmir-kedi-sahiplendirme), yaş sorguya (?yas=yavru).
 * JavaScript yüklenmeden de çalışır: form GET ile /ilanlar?sehir=&tur=&yas= gönderir (proxy aynı adrese yönlendirir).
 * Seçenek değerleri bu yüzden adresteki Türkçe karşılıklardır.
 */
export function HeroSearch({ cities, species, locale }: { cities: City[]; species: Species[]; locale: Locale }) {
  const t = useTranslations("HomePage")
  const tl = useTranslations("Listing")
  const router = useRouter()

  /** Seçimleri ilan listesinin adres yapısına çevirip oraya gider. */
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const search = Object.fromEntries([...data.entries()].filter(([, v]) => v !== "").map(([k, v]) => [k, String(v)]))
    router.push(filtersHref(parseFilters(null, search)))
  }

  return (
    <form
      role="search"
      aria-label={t("searchTitle")}
      action={getPathname({ href: "/listings", locale })}
      method="get"
      onSubmit={submit}
      className="flex items-center gap-1.5 rounded-card bg-background p-3 shadow-xl shadow-primary/10"
    >
      <Segment
        label={t("city")}
        name="sehir"
        Icon={MapPin}
        emptyLabel={t("allCities")}
        options={cities.map((c) => ({ value: c.slug, label: c.name }))}
      />
      <Divider />
      <Segment
        label={t("species")}
        name="tur"
        Icon={PawPrint}
        emptyLabel={t("allSpecies")}
        options={species.map((s) => ({ value: s.slug, label: s.name }))}
      />
      <Divider />
      <Segment
        label={t("age")}
        name="yas"
        Icon={Cake}
        emptyLabel={t("allAges")}
        options={AGES.map((a) => ({ value: toUrlValue("ageGroup", a), label: tl(`ageGroup.${a}`) }))}
      />
      <Button type="submit" size="lg" className="ml-1.5">
        <Search aria-hidden="true" className="max-xl:hidden" />
        {t("search")}
      </Button>
    </form>
  )
}
