/** Çok dilli ad (Türkçe zorunlu). */
export type Localized = { tr: string; en?: string }

/** GET /admin/dictionary/species */
export type AdminSpecies = {
  id: string
  slug: string
  name: Localized
  icon: string | null
  sortOrder: number
  breedCount: number
  listingCount: number
}

/** GET /admin/dictionary/species/{id}/breeds */
export type AdminBreed = {
  id: string
  slug: string
  name: Localized
  size: "small" | "medium" | "large" | null
  isMixed: boolean
  active: boolean
  sortOrder: number
  listingCount: number
}

/** GET /admin/dictionary/forum-categories ve post-categories */
export type AdminCategory = {
  id: string
  slug: string
  name: Localized
  description?: Localized | null
  sortOrder: number
  count: number
}

/** GET /admin/dictionary/cities */
export type AdminCity = { id: string; slug: string; name: string; plateCode: number; districtCount: number }

/** GET /admin/dictionary/cities/{id}/districts */
export type AdminDistrict = { id: string; slug: string; name: string; listingCount: number }

/** GET /admin/dictionary/rejection-reasons */
export type AdminReason = { id: string; slug: string; label: Localized; active: boolean; sortOrder: number }
