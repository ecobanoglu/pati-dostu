import type { Metadata } from "next"
import { Suspense } from "react"

import { ListingsFallback } from "@/features/listings/listings-fallback"
import { listingsMetadata, ListingsView } from "@/features/listings/listings-view"

/** Sekme başlığı ("Tekir sahiplendirme ilanları · Pati Dostu"). */
export async function generateMetadata({ params }: PageProps<"/[locale]/listings/[slug]/[breed]">): Promise<Metadata> {
  const { slug, breed } = await params
  return listingsMetadata({ slug, breed })
}

/** Irk sahiplendirme sayfası — /kedi-sahiplendirme/tekir, /izmir-kedi-sahiplendirme/tekir. Türün ırkı değilse 404. */
export default function BreedListingsPage({ params, searchParams }: PageProps<"/[locale]/listings/[slug]/[breed]">) {
  return (
    <Suspense fallback={<ListingsFallback />}>
      <ListingsView params={params} searchParams={searchParams} />
    </Suspense>
  )
}
