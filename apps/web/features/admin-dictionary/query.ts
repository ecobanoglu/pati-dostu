type SearchParams = Record<string, string | string[] | undefined>

/** Sözlük sekmeleri (adresteki Türkçe karşılıklarıyla; sıra tasarımdaki sıra). */
export const DICTIONARY_TABS = {
  species: "turler",
  forum: "topluluk",
  posts: "blog",
  cities: "sehir",
  filters: "filtreler",
  reasons: "red",
} as const

/** Yasaklı kelime kategorileri ↔ adresteki karşılıkları. */
const TERM_CATEGORY = { insult: "hakaret", sale: "satis", other: "diger" } as const
export type TermCategory = keyof typeof TERM_CATEGORY
export type DictionaryTab = keyof typeof DICTIONARY_TABS

/**
 * Sözlük adres durumu: sekme (`sekme`; varsayılan türler), seçili tür (`tur` slug), blog/haber (`yazi=haber`), seçili
 * il (`il` slug); içerik filtrelerinde yasaklı kelime araması (`ara`), kategori (`kat`) ve sayfa (`sayfa`).
 */
export type DictionaryState = {
  tab: DictionaryTab
  species: string | null
  postType: "blog" | "news"
  city: string | null
  termQuery: string
  termCategory: TermCategory | null
  termPage: number
}

/** Tek değerli sorgu parametresi. */
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
/** Adres parçası biçimindeyse değeri, değilse null. */
const slug = (v: string | undefined) => (v && /^[a-z0-9-]{1,60}$/.test(v) ? v : null)

/** Adresten durum. */
export function parseDictionaryQuery(sp: SearchParams): DictionaryState {
  const tab = (Object.entries(DICTIONARY_TABS) as Array<[DictionaryTab, string]>).find(
    ([, v]) => v === one(sp.sekme)
  )?.[0]
  return {
    tab: tab ?? "species",
    species: slug(one(sp.tur)),
    postType: one(sp.yazi) === "haber" ? "news" : "blog",
    city: slug(one(sp.il)),
    termQuery: (one(sp.ara) ?? "").trim().slice(0, 60),
    termCategory:
      (Object.entries(TERM_CATEGORY) as Array<[TermCategory, string]>).find(([, v]) => v === one(sp.kat))?.[0] ?? null,
    termPage: (() => {
      const n = Number(one(sp.sayfa))
      return Number.isInteger(n) && n > 1 && n <= 500 ? n : 1
    })(),
  }
}

/** Durumdan sayfa adresi (varsayılanlar yazılmaz). */
export function dictionaryHref(state: Partial<DictionaryState> & { tab: DictionaryTab }) {
  const query: Record<string, string> = {}
  if (state.tab !== "species") query.sekme = DICTIONARY_TABS[state.tab]
  if (state.tab === "species" && state.species) query.tur = state.species
  if (state.tab === "posts" && state.postType === "news") query.yazi = "haber"
  if (state.tab === "cities" && state.city) query.il = state.city
  if (state.tab === "filters") {
    if (state.termQuery) query.ara = state.termQuery
    if (state.termCategory) query.kat = TERM_CATEGORY[state.termCategory]
    if (state.termPage && state.termPage > 1) query.sayfa = String(state.termPage)
  }
  return { pathname: "/admin/dictionary" as const, query }
}
