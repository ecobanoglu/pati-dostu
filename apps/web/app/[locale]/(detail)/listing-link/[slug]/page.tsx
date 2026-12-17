import type { Metadata } from "next"
import { Suspense } from "react"

import {
  ListingDetailFallback,
  listingDetailMetadata,
  ListingDetailView,
} from "@/features/listing-detail/listing-detail-view"

/** Sekme başlığı ve paylaşım önizlemesi (ilan başlığı, açıklama, kapak fotoğrafı). */
export async function generateMetadata({ params }: PageProps<"/[locale]/listing-link/[slug]">): Promise<Metadata> {
  const { slug } = await params
  return listingDetailMetadata(slug)
}

/** Kısa kalıcı bağlantı — /ilan/{slug}-{ilanNo}: proxy yönlendiremediğinde (önizleme, API hatası) asıl adrese yollar. */
export default function ListingDetailPage({ params }: PageProps<"/[locale]/listing-link/[slug]">) {
  return (
    <Suspense fallback={<ListingDetailFallback />}>
      <ListingDetailView params={params} />
    </Suspense>
  )
}
