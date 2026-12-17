import type { listingFeatures } from "@pati-dostu/validators"

/*
 * İlan listesi filtrelerinin adres (URL) karşılığı. Tür ve/veya şehir seçiliyse adres sahiplendirme sayfasıdır
 * (/kedi-sahiplendirme, /izmir-sahiplendirme, /izmir-kedi-sahiplendirme; ırkla /kedi-sahiplendirme/tekir) ve tip seçilmemişse
 * sahiplendirme + geçici yuva ilanlarını gösterir; kayıp / bulunan ?tip=kayip ile istenir. Diğerleri de
 * Türkçe sorgu parametresidir: ?tip=kayip&yas=yavru&ozellik=asili&ara=tekir&sirala=eski&sayfa=2
 * Değerler URL'de Türkçe, API'de İngilizce (enum) — çeviri burada yapılır.
 */

type Feature = (typeof listingFeatures)[number]

/** Sorgu parametresi değerleri: Türkçe (URL) ↔ API enum. */
const VALUE_MAPS = {
  type: { sahiplendirme: "adoption", "gecici-yuva": "foster", kayip: "lost", bulunan: "found" },
  ageGroup: { yavru: "puppy", genc: "young", yetiskin: "adult", yasli: "senior" },
  gender: { erkek: "male", disi: "female" },
  size: { kucuk: "small", orta: "medium", buyuk: "large" },
  source: { "gecici-ev": "foster_home", sokak: "street", barinak: "shelter", klinik: "clinic" },
  features: { asili: "vaccinated", kisir: "neutered", mikrocipli: "microchipped", "cocuk-dostu": "childFriendly" },
} as const

/** Filtre adı → sorgu parametresi adı. */
const PARAM = {
  type: "tip",
  ageGroup: "yas",
  gender: "cinsiyet",
  size: "boyut",
  source: "kimden",
  features: "ozellik",
  breed: "irk",
  district: "ilce",
  q: "ara",
  sort: "sirala",
  page: "sayfa",
} as const

export type ListFilter = keyof typeof VALUE_MAPS
type ApiValue<K extends ListFilter> = (typeof VALUE_MAPS)[K][keyof (typeof VALUE_MAPS)[K]]

/** Listenin tüm filtreleri (API değerleriyle). */
export type ListingFilters = {
  species: string | null
  city: string | null
  district: string | null
  breed: string | null
  type: ApiValue<"type">[]
  ageGroup: ApiValue<"ageGroup">[]
  gender: ApiValue<"gender">[]
  size: ApiValue<"size">[]
  source: ApiValue<"source">[]
  features: Feature[]
  q: string | null
  sort: "newest" | "oldest"
  page: number
}

export const emptyFilters: ListingFilters = {
  species: null,
  city: null,
  district: null,
  breed: null,
  type: [],
  ageGroup: [],
  gender: [],
  size: [],
  source: [],
  features: [],
  q: null,
  sort: "newest",
  page: 1,
}

export const LIST_FILTERS = Object.keys(VALUE_MAPS) as ListFilter[]

type SearchParams = Record<string, string | string[] | undefined>

/** Tek değerli parametre (dizi gelirse ilki). */
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || null

/** Slug olarak geçerli mi (küçük harf, rakam, tire)? Geçersiz değerler yok sayılır. */
const slug = (v: string | null) => (v && /^[a-z0-9-]{1,80}$/.test(v) ? v : null)

/** URL'deki Türkçe değer listesini API değerlerine çevirir; bilinmeyenleri atar. */
function parseList<K extends ListFilter>(key: K, raw: string | null): ApiValue<K>[] {
  if (!raw) return []
  const map = VALUE_MAPS[key] as unknown as Record<string, ApiValue<K>>
  return [
    ...new Set(
      raw
        .split(",")
        .map((v) => map[v.trim()])
        .filter((v): v is ApiValue<K> => Boolean(v))
    ),
  ]
}

/** Tür / şehir sayfalarında tip seçilmemişken gösterilen ilan tipleri. */
const ADOPTION_TYPES: readonly ApiValue<"type">[] = ["adoption", "foster"]

/** Sahiplendirme sayfasının yol parçası: "izmir-kedi", "kedi" ya da "izmir". */
export const adoptionSlug = (f: { species: string | null; city: string | null }) =>
  [f.city, f.species].filter(Boolean).join("-")

/**
 * Yol parçasını sözlükteki tür ve şehre ayırır ("izmir-kedi" → İzmir + kedi); eşleşmezse null. Tire hem ayraç hem
 * slug'ın parçası olabildiği için metin bölünmez, bilinen slug'larla karşılaştırılır.
 */
export function parseAdoptionSlug<S extends { slug: string }, C extends { slug: string }>(
  value: string,
  species: S[],
  cities: C[]
): { species: S | null; city: C | null } | null {
  const onlySpecies = species.find((s) => s.slug === value)
  if (onlySpecies) return { species: onlySpecies, city: null }
  const onlyCity = cities.find((c) => c.slug === value)
  if (onlyCity) return { species: null, city: onlyCity }
  for (const s of species) {
    const city = cities.find((c) => adoptionSlug({ species: s.slug, city: c.slug }) === value)
    if (city) return { species: s, city }
  }
  return null
}

/** Irkın kısa adı: parantez ve "/" sonrası atılır ("Melez / Bilinmiyor" → "Melez"). */
export const shortBreedName = (name: string) => name.split(/ \/ | \(/)[0] ?? name

/** Tür ya da şehir seçili mi (adres /izmir-kedi-sahiplendirme biçiminde)? */
const isPlacePage = (f: ListingFilters) => Boolean(f.species || f.city)

/** Tür / şehir sayfası yalnız sahiplendirme (ve geçici yuva) ilanlarını mı gösteriyor (kayıp / bulunan seçili değil)? */
export const isAdoptionPage = (f: ListingFilters) =>
  isPlacePage(f) && f.type.every((type) => ADOPTION_TYPES.includes(type))

/**
 * Filtreleri okur. Tür, şehir ve ırk `path` verilmişse (sahiplendirme sayfası) yalnız oradan, yoksa sorgudan gelir
 * (?tur=kedi&sehir=izmir&irk=tekir).
 */
export function parseFilters(
  path: { species: string | null; city: string | null; breed: string | null } | null,
  search: SearchParams
): ListingFilters {
  const page = Number(first(search[PARAM.page]))
  return {
    species: path ? path.species : slug(first(search.tur)),
    city: path ? path.city : slug(first(search.sehir)),
    district: slug(first(search[PARAM.district])),
    breed: path ? path.breed : slug(first(search[PARAM.breed])),
    type: parseList("type", first(search[PARAM.type])),
    ageGroup: parseList("ageGroup", first(search[PARAM.ageGroup])),
    gender: parseList("gender", first(search[PARAM.gender])),
    size: parseList("size", first(search[PARAM.size])),
    source: parseList("source", first(search[PARAM.source])),
    features: parseList("features", first(search[PARAM.features])) as Feature[],
    q: first(search[PARAM.q])?.slice(0, 100) ?? null,
    sort: first(search[PARAM.sort]) === "eski" ? "oldest" : "newest",
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
  }
}

/** API değerini URL'deki Türkçe karşılığına çevirir. */
export function toUrlValue<K extends ListFilter>(key: K, value: ApiValue<K>): string {
  const entry = Object.entries(VALUE_MAPS[key]).find(([, v]) => v === value)
  return entry ? entry[0] : String(value)
}

/** Filtrelerin sorgu parametreleri (tür, şehir ve ırk hariç; onları `filtersHref` yola yazar). Boş/varsayılanlar yazılmaz. */
export function toSearchParams(f: ListingFilters): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of LIST_FILTERS) {
    const values = f[key] as ApiValue<typeof key>[]
    if (values.length) out[PARAM[key]] = values.map((v) => toUrlValue(key, v)).join(",")
  }
  if (f.district) out[PARAM.district] = f.district
  if (f.q) out[PARAM.q] = f.q
  if (f.sort === "oldest") out[PARAM.sort] = "eski"
  if (f.page > 1) out[PARAM.page] = String(f.page)
  return out
}

/** Bağlantı hedefinin sorgu kısmı; boşsa hiç verilmez (next-intl boş sorguda adresin sonuna "?" bırakır). */
const queryPart = (f: ListingFilters) => {
  const query = toSearchParams(f)
  return Object.keys(query).length ? { query } : {}
}

/** Filtrelerin dile duyarlı bağlantı hedefi (@/i18n/navigation Link/router için). İlçe şehir, ırk tür olmadan anlamsızdır. */
export function filtersHref(f: ListingFilters) {
  if (isPlacePage(f)) {
    // Sahiplendirme + geçici yuva birlikte sayfanın varsayılanıdır; adrese yazılmaz.
    const isDefault = isAdoptionPage(f) && f.type.length === ADOPTION_TYPES.length
    const query = queryPart(isDefault ? { ...f, type: [] } : f)
    const slug = adoptionSlug(f)
    return f.species && f.breed
      ? { pathname: "/listings/[slug]/[breed]" as const, params: { slug, breed: f.breed }, ...query }
      : { pathname: "/listings/[slug]" as const, params: { slug }, ...query }
  }
  return { pathname: "/listings" as const, ...queryPart(f) }
}

/** API isteği (GET /listings) için sorgu dizesi; sahiplendirme sayfasında tip seçilmemişse sahiplendirme + geçici yuva. */
export function toApiQuery(f: ListingFilters, locale: string, pageSize: number): string {
  const params = new URLSearchParams({ locale, pageSize: String(pageSize), page: String(f.page), sort: f.sort })
  if (f.species) params.set("species", f.species)
  if (f.city) params.set("city", f.city)
  if (f.district) params.set("district", f.district)
  if (f.breed) params.set("breed", f.breed)
  if (f.q) params.set("q", f.q)
  for (const key of LIST_FILTERS) {
    const values: readonly string[] = key === "type" && !f.type.length && isPlacePage(f) ? ADOPTION_TYPES : f[key]
    if (values.length) params.set(key, values.join(","))
  }
  return params.toString()
}

/** Kaç filtre seçili (mobil "Filtreler (4)" rozeti; tür dahil, sıralama ve sayfa hariç). */
export function activeFilterCount(f: ListingFilters): number {
  return (
    LIST_FILTERS.reduce((n, key) => n + (f[key] as unknown[]).length, 0) +
    [f.species, f.city, f.district, f.breed, f.q].filter(Boolean).length
  )
}
