type SearchParams = Record<string, string | string[] | undefined>

/** Sözlük sekmeleri (adresteki Türkçe karşılıklarıyla). İçerik filtreleri 8b'de eklenir. */
export const DICTIONARY_TABS = {
  species: "turler",
  forum: "topluluk",
  posts: "blog",
  cities: "sehir",
  reasons: "red",
} as const
export type DictionaryTab = keyof typeof DICTIONARY_TABS

/**
 * Sözlük adres durumu: sekme (`sekme`; varsayılan türler), seçili tür (`tur` slug), blog/haber (`yazi=haber`), seçili
 * il (`il` slug).
 */
export type DictionaryState = {
  tab: DictionaryTab
  species: string | null
  postType: "blog" | "news"
  city: string | null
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
  }
}

/** Durumdan sayfa adresi (varsayılanlar yazılmaz). */
export function dictionaryHref(state: Partial<DictionaryState> & { tab: DictionaryTab }) {
  const query: Record<string, string> = {}
  if (state.tab !== "species") query.sekme = DICTIONARY_TABS[state.tab]
  if (state.tab === "species" && state.species) query.tur = state.species
  if (state.tab === "posts" && state.postType === "news") query.yazi = "haber"
  if (state.tab === "cities" && state.city) query.il = state.city
  return { pathname: "/admin/dictionary" as const, query }
}
