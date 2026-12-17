import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import { Suspense } from "react"

import { JsonLd } from "@/components/seo/json-ld"

import { BlogHighlights, BlogHighlightsFallback } from "@/features/home/blog-highlights"
import { CommunityQuestions } from "@/features/home/community-questions"
import { Hero } from "@/features/home/hero"
import { LatestListings, LatestListingsFallback } from "@/features/home/latest-listings"
import { getPathname } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { pageAlternates } from "@/lib/seo"
import { organizationLd, websiteLd } from "@/lib/structured-data"

/** Canonical adres (başlık ve açıklama kök düzenden). */
export async function generateMetadata(): Promise<Metadata> {
  return { alternates: await pageAlternates("/") }
}

/** Kuruluş ve site araması (yapılandırılmış veri — karar, 6. aşama 2). */
async function HomeStructuredData() {
  const [locale, t] = await Promise.all([getLocale() as Promise<Locale>, getTranslations("Metadata")])
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [organizationLd(t("description")), websiteLd(getPathname({ href: "/listings", locale }), locale)],
      }}
    />
  )
}

/**
 * Anasayfa — / (tasarım 01-anasayfa, 16-mobil-anasayfa): hero arama, "En yeni ilanlar", "Topluluktan sorular" ve
 * "Blogdan son yazılar". Sekme başlığı ve açıklama kök düzenden.
 */
export default function HomePage() {
  return (
    <>
      <HomeStructuredData />
      <Hero />
      <Suspense fallback={<LatestListingsFallback />}>
        <LatestListings />
      </Suspense>
      {/* Bölüm gizli olabildiği için iskelet yok: görünüp kaybolması sayfayı kaydırırdı. */}
      <Suspense fallback={null}>
        <CommunityQuestions />
      </Suspense>
      <Suspense fallback={<BlogHighlightsFallback />}>
        <BlogHighlights />
      </Suspense>
    </>
  )
}
