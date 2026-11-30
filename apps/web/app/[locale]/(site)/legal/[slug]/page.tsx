import type { Metadata } from "next"
import { Suspense } from "react"

import { legalSlugs } from "@/features/static-pages/legal-content"
import { legalMetadata, LegalView } from "@/features/static-pages/legal-view"

/** Beş yasal metin derleme sırasında üretilir; başka slug 404. */
export function generateStaticParams() {
  return legalSlugs.map((slug) => ({ slug }))
}

/** Sekme başlığı ve açıklaması: belgenin adı. */
export async function generateMetadata({ params }: PageProps<"/[locale]/legal/[slug]">): Promise<Metadata> {
  const { slug } = await params
  return legalMetadata(slug)
}

/**
 * Yasal metin — /yasal/{kvkk|gizlilik|cerez|kullanim-sartlari|kurumsal-uyelik-sartlari}. Adres parametresi Suspense
 * içinde okunur (Cache Components: sekmeler arası geçiş bekletmez); beş belge önceden üretilir.
 */
export default function LegalPage({ params }: PageProps<"/[locale]/legal/[slug]">) {
  return (
    <Suspense fallback={<div className="h-96" aria-hidden="true" />}>
      <LegalView params={params} />
    </Suspense>
  )
}
