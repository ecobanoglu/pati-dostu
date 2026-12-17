type ListingRef = { slug: string | null; listingNo: number; species: { slug: string } | null }

/**
 * İlan detayının bağlantı hedefi (@/i18n/navigation): /kedi-sahiplendirme/{slug}-{ilanNo}. Türü bilinmeyen ilanda
 * (taslak) kısa adres: /ilan/{slug}-{ilanNo}.
 */
export function listingHref({ slug, listingNo, species }: ListingRef) {
  const name = slug ? `${slug}-${listingNo}` : String(listingNo)
  return species
    ? { pathname: "/listing/[species]/[slug]" as const, params: { species: species.slug, slug: name } }
    : { pathname: "/listing-link/[slug]" as const, params: { slug: name } }
}

export type ListingHref = ReturnType<typeof listingHref>

/** Adresin slug parçasından ilan numarasını çıkarır: "luna-2-aylik-tekir-kedi-104582" → 104582. */
export function parseListingNo(slug: string): number | null {
  const match = /(?:^|-)(\d{1,9})$/.exec(slug)
  return match ? Number(match[1]) : null
}
