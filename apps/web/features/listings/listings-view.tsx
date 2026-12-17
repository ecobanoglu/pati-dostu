import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"
import { Fragment } from "react"

import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { getBreeds, getCities, getDistricts, getSpecies } from "@/lib/dictionary"
import {
  emptyFilters,
  filtersHref,
  isAdoptionPage,
  LIST_FILTERS,
  type ListingFilters,
  parseAdoptionSlug,
  parseFilters,
  shortBreedName,
  toApiQuery,
} from "@/lib/listing-filters"
import { getListings } from "@/lib/listings"
import { localizedUrl, pageAlternates } from "@/lib/seo"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbLd } from "@/lib/structured-data"

import { FilterPanel } from "./filter-panel"
import { type FilterChip, ListingResults } from "./listing-results"

/** Sayfa başına ilan (3 ve 2 sütuna tam bölünür). */
const PAGE_SIZE = 18

/** Sahiplendirme sayfasında yol parçaları ("izmir-kedi" ve isteğe bağlı ırk "tekir"); /ilanlar'da yok. */
type PathParams = { slug?: string; breed?: string }
type SearchParams = Record<string, string | string[] | undefined>

/** Çok seçimli filtrelerin Listing çeviri grupları (etiket adları için). */
const LABEL_GROUP: Record<(typeof LIST_FILTERS)[number], string> = {
  type: "type",
  ageGroup: "ageGroup",
  gender: "gender",
  size: "size",
  source: "source",
  features: "feature",
}

/**
 * Filtreleri ve sözlük adlarını çözer. Yol parçası bilinen bir tür / şehir / ırk değilse 404 (sahte kategori
 * sayfası olmasın); sorgudaki geçersiz değerler yok sayılır.
 */
async function resolve({ slug, breed }: PathParams, search: SearchParams) {
  const locale = (await getLocale()) as Locale
  const [species, cities] = await Promise.all([getSpecies(locale), getCities()])
  const path = slug === undefined ? null : parseAdoptionSlug(slug, species, cities)
  if (slug !== undefined && !path) notFound()

  const filters = parseFilters(
    path && { species: path.species?.slug ?? null, city: path.city?.slug ?? null, breed: breed ?? null },
    search
  )
  const speciesItem = species.find((s) => s.slug === filters.species) ?? null
  const cityItem = cities.find((c) => c.slug === filters.city) ?? null
  if (!speciesItem) filters.species = null
  if (!cityItem) filters.city = null

  const [districts, breeds] = await Promise.all([
    cityItem ? getDistricts(cityItem.id) : Promise.resolve([]),
    speciesItem ? getBreeds(speciesItem.id, locale) : Promise.resolve([]),
  ])
  if (filters.district && !districts.some((d) => d.slug === filters.district)) filters.district = null
  const breedItem = breeds.find((b) => b.slug === filters.breed) ?? null
  if (breed !== undefined && !breedItem) notFound()
  if (!breedItem) filters.breed = null

  return { locale, filters, species, cities, districts, breeds, speciesItem, cityItem, breedItem }
}

type Translator = Awaited<ReturnType<typeof getTranslations<"ListingsPage">>>

type Place = {
  species: { name: string } | null
  city: { name: string } | null
  breed: { name: string; slug: string } | null
}

/** "Melez / Bilinmiyor" ırkının slug'ı (her türde aynı). */
const MIXED_BREED = "melez"

/**
 * Başlıkta geçen hayvan: ırk ("Tekir", "Van Kedisi"; parantez ve "/" sonrası atılır), yoksa tür. Irk adları çoğunlukla
 * türü de söylediği için tür yalnız melezde eklenir ("Melez kedi"). Şehir adından sonra tür küçük harfle yazılır.
 */
function animalName({ species, city, breed }: Place, locale: Locale): string {
  const kind = species?.name ?? ""
  const lower = kind.toLocaleLowerCase(locale)
  if (!breed) return city ? lower : kind
  const name = shortBreedName(breed.name)
  return breed.slug === MIXED_BREED ? `${name} ${lower}` : name
}

/** Sahiplendirme sayfasının başlığı: "İzmir kedi sahiplendirme ilanları", "Tekir sahiplendirme ilanları"… */
function adoptionTitle(t: Translator, locale: Locale, place: Place) {
  const { species, city } = place
  if (species && city) return t("titleAdoptionBoth", { city: city.name, species: animalName(place, locale) })
  return city
    ? t("titleAdoptionCity", { city: city.name })
    : t("titleAdoptionSpecies", { species: animalName(place, locale) })
}

/** Sekme başlığı, açıklama ve canonical (süzgeç / sayfa sorguları olmadan). Bilinmeyen yol parçasında canonical yok. */
export async function listingsMetadata({ slug, breed }: PathParams): Promise<Metadata> {
  const locale = (await getLocale()) as Locale
  const t = await getTranslations("ListingsPage")
  const [species, cities] = await Promise.all([getSpecies(locale), getCities()])
  const path = slug === undefined ? null : parseAdoptionSlug(slug, species, cities)
  const breeds = breed !== undefined && path?.species ? await getBreeds(path.species.id, locale) : []
  const breedItem = breeds.find((b) => b.slug === breed) ?? null
  if (!path || (breed !== undefined && !breedItem)) {
    return {
      title: t("titleAll"),
      description: t("metaDescription"),
      ...(slug === undefined ? { alternates: await pageAlternates("/listings") } : {}),
    }
  }
  const title = adoptionTitle(t, locale, { ...path, breed: breedItem })
  const canonical = filtersHref({
    ...emptyFilters,
    species: path.species?.slug ?? null,
    city: path.city?.slug ?? null,
    breed: breedItem?.slug ?? null,
  })
  return {
    title,
    description: t("metaDescriptionAdoption", { title }),
    alternates: await pageAlternates(canonical),
  }
}

/**
 * İlan listeleme sayfası (tasarım: 02-ilan-listeleme, 17-mobil-ilan-listeleme, 18-mobil-filtre-paneli).
 * İlk sayfa sunucuda üretilir; filtre/sıralama/sayfa değişimi adresi değiştirir ve sayfa yeniden üretilir.
 * Adres parametrelerini okuduğu için sayfada <Suspense> içinde render edilir.
 */
export async function ListingsView({
  params,
  searchParams,
}: {
  params: Promise<PathParams>
  searchParams: Promise<SearchParams>
}) {
  const [path, search] = await Promise.all([params, searchParams])
  const { locale, filters, species, cities, districts, speciesItem, cityItem, breedItem } = await resolve(path, search)
  const [t, tl, page] = await Promise.all([
    getTranslations("ListingsPage"),
    getTranslations("Listing"),
    getListings(toApiQuery(filters, locale, PAGE_SIZE)),
  ])

  // Etkin filtre etiketleri: her biri kaldırılınca gidilecek filtrelerle.
  const chips: FilterChip[] = []
  const without = (changes: Partial<ListingFilters>): ListingFilters => ({ ...filters, ...changes, page: 1 })
  if (speciesItem)
    chips.push({ key: "species", label: speciesItem.name, without: without({ species: null, breed: null }) })
  if (breedItem) chips.push({ key: "breed", label: breedItem.name, without: without({ breed: null }) })
  if (cityItem) chips.push({ key: "city", label: cityItem.name, without: without({ city: null, district: null }) })
  if (filters.district) {
    chips.push({
      key: "district",
      label: districts.find((d) => d.slug === filters.district)?.name ?? filters.district,
      without: without({ district: null }),
    })
  }
  for (const key of LIST_FILTERS) {
    for (const value of filters[key] as string[]) {
      chips.push({
        key: `${key}:${value}`,
        label: tl(`${LABEL_GROUP[key]}.${value}` as never),
        without: without({ [key]: (filters[key] as string[]).filter((v) => v !== value) } as Partial<ListingFilters>),
      })
    }
  }
  if (filters.q) chips.push({ key: "q", label: t("searchChip", { q: filters.q }), without: without({ q: null }) })

  const adoption = isAdoptionPage(filters)
  const place: Place = { species: speciesItem, city: cityItem, breed: breedItem }
  const title = adoption
    ? adoptionTitle(t, locale, place)
    : speciesItem || cityItem
      ? // Kayıp / bulunan seçili: "İzmir kedi ilanları".
        t("titleSpecies", {
          species: [cityItem?.name, animalName(place, locale)].filter(Boolean).join(" "),
        })
      : t("titleAll")
  const named = (items: Array<{ id: string; name: string; slug: string }>) =>
    items.map(({ id, name, slug }) => ({ id, name, slug }))

  // Yol izi adresle aynı sırada: Anasayfa › Kedi sahiplendirme › İzmir › Tekir (tür / şehir yoksa Anasayfa › İlanlar).
  // Kayıp / bulunan listesinde ilk parça "Kedi ilanları" olur, bağlantılar seçili tipi korur.
  const rootName = (name: string) =>
    adoption ? t("breadcrumbAdoption", { name }) : t("titleSpecies", { species: name })
  const base: ListingFilters = { ...emptyFilters, type: adoption ? [] : filters.type }
  const trail = [
    ...(speciesItem
      ? [{ name: rootName(speciesItem.name), href: filtersHref({ ...base, species: speciesItem.slug }) }]
      : []),
    ...(cityItem
      ? [
          {
            name: speciesItem ? cityItem.name : rootName(cityItem.name),
            href: filtersHref({ ...base, species: filters.species, city: cityItem.slug }),
          },
        ]
      : []),
    ...(breedItem
      ? [
          {
            name: shortBreedName(breedItem.name),
            href: filtersHref({ ...base, species: filters.species, city: filters.city, breed: breedItem.slug }),
          },
        ]
      : []),
  ]
  const crumbs = adoption
    ? breadcrumbLd([
        { name: t("breadcrumbHome"), url: localizedUrl("/", locale) },
        ...trail.map(({ name, href }) => ({ name, url: localizedUrl(href, locale) })),
      ])
    : null

  return (
    <>
      {crumbs && <JsonLd data={crumbs} />}
      <div className="bg-smoke">
        <div className="mx-auto max-w-site px-4 py-5 lg:px-6 lg:py-8">
          <nav aria-label="breadcrumb" className="text-sm">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="font-bold text-primary">
                  {t("breadcrumbHome")}
                </Link>
              </li>
              {trail.length === 0 && (
                <>
                  <li aria-hidden="true">/</li>
                  <li aria-current="page" className="text-heading">
                    {t("breadcrumbListings")}
                  </li>
                </>
              )}
              {trail.map(({ name, href }, i) => (
                <Fragment key={name}>
                  <li aria-hidden="true">/</li>
                  <li>
                    {i < trail.length - 1 ? (
                      <Link href={href} className="font-bold text-primary">
                        {name}
                      </Link>
                    ) : (
                      <span aria-current="page" className="text-heading">
                        {name}
                      </span>
                    )}
                  </li>
                </Fragment>
              ))}
            </ol>
          </nav>
          <h1 className="mt-2 text-h1 text-heading">{title}</h1>
        </div>
      </div>

      <div className="mx-auto grid max-w-site gap-6 px-4 py-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:px-6 lg:py-8">
        <div className="hidden lg:block">
          {/* key: adres değişince taslak filtreler yeni adresten başlasın */}
          <FilterPanel
            key={JSON.stringify(filters)}
            variant="sidebar"
            filters={filters}
            species={species.map(({ id, name, slug, icon }) => ({ id, name, slug, icon }))}
            cities={named(cities)}
            initialDistricts={named(districts)}
          />
        </div>
        <ListingResults
          filters={filters}
          page={page}
          pageSize={PAGE_SIZE}
          chips={chips}
          species={species.map(({ id, name, slug, icon }) => ({ id, name, slug, icon }))}
          cities={named(cities)}
          districts={named(districts)}
        />
      </div>
    </>
  )
}
