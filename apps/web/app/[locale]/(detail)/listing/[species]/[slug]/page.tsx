import type { Metadata } from "next"
import { Suspense } from "react"

import {
  ListingDetailFallback,
  listingDetailMetadata,
  ListingDetailView,
} from "@/features/listing-detail/listing-detail-view"

/** Sekme başlığı ve paylaşım önizlemesi (ilan başlığı, açıklama, kapak fotoğrafı). */
export async function generateMetadata({ params }: PageProps<"/[locale]/listing/[species]/[slug]">): Promise<Metadata> {
  const { slug } = await params
  return listingDetailMetadata(slug)
}

/** İlan detayı — /kedi-sahiplendirme/{slug}-{ilanNo}. Yayında olmayan ya da olmayan ilan 404. */
export default function ListingDetailPage({ params }: PageProps<"/[locale]/listing/[species]/[slug]">) {
  return (
    <Suspense fallback={<ListingDetailFallback />}>
      <ListingDetailView params={params} />
    </Suspense>
  )
}
