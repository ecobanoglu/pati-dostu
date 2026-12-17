import type { Metadata } from "next"
import { Suspense } from "react"

import { ListingsFallback } from "@/features/listings/listings-fallback"
import { listingsMetadata, ListingsView } from "@/features/listings/listings-view"

/** Sekme başlığı ("İzmir kedi sahiplendirme ilanları · Pati Dostu"). */
export async function generateMetadata({ params }: PageProps<"/[locale]/listings/[slug]">): Promise<Metadata> {
  const { slug } = await params
  return listingsMetadata({ slug })
}

/**
 * Tür ve/veya şehir sahiplendirme sayfası — /kedi-sahiplendirme, /izmir-sahiplendirme, /izmir-kedi-sahiplendirme
 * (sahiplendirme + geçici yuva ilanları). Bilinmeyen tür ya da şehir 404.
 */
export default function AdoptionListingsPage({ params, searchParams }: PageProps<"/[locale]/listings/[slug]">) {
  return (
    <Suspense fallback={<ListingsFallback />}>
      <ListingsView params={params} searchParams={searchParams} />
    </Suspense>
  )
}
