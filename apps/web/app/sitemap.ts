import type { MetadataRoute } from "next"
import type { ComponentProps } from "react"

import type { Link } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"
import { legalSlugs } from "@/features/static-pages/legal-content"
import { adoptionSlug } from "@/lib/listing-filters"
import { listingHref } from "@/lib/listing-href"
import { localizedUrl } from "@/lib/seo"
import { getSiteMapData } from "@/lib/site-stats"

type Href = ComponentProps<typeof Link>["href"]
type Entry = MetadataRoute.Sitemap[number]

/** Herkese açık sabit sayfalar (veteriner / barınak "Çok yakında" noindex olduğu için yok). */
const STATIC: Array<{ href: Href; priority: number; changeFrequency: Entry["changeFrequency"] }> = [
  { href: "/", priority: 1, changeFrequency: "daily" },
  { href: "/listings", priority: 0.9, changeFrequency: "hourly" },
  { href: "/community", priority: 0.8, changeFrequency: "daily" },
  { href: "/blog", priority: 0.7, changeFrequency: "weekly" },
  { href: "/news", priority: 0.7, changeFrequency: "daily" },
  { href: "/about", priority: 0.5, changeFrequency: "monthly" },
  { href: "/social-responsibility", priority: 0.4, changeFrequency: "monthly" },
  { href: "/contact", priority: 0.4, changeFrequency: "yearly" },
  { href: "/faq", priority: 0.5, changeFrequency: "monthly" },
  ...legalSlugs.map((slug) => ({
    href: { pathname: "/legal/[slug]" as const, params: { slug } },
    priority: 0.2,
    changeFrequency: "yearly" as const,
  })),
]

/** Bir sayfanın her açık dildeki kaydı (birden çok dil varsa hreflang alternatifleriyle). */
function entries(href: Href, extra: Omit<Entry, "url" | "alternates"> = {}): Entry[] {
  const languages =
    routing.locales.length > 1 ? Object.fromEntries(routing.locales.map((l) => [l, localizedUrl(href, l)])) : undefined
  return routing.locales.map((locale) => ({
    url: localizedUrl(href, locale),
    ...extra,
    ...(languages ? { alternates: { languages } } : {}),
  }))
}

/**
 * sitemap.xml (karar, 6. aşama 2: hepsi): sabit sayfalar, yayında ilanı olan tür, ırk, şehir ve şehir × tür
 * sahiplendirme sayfaları, yayındaki ilanlar, topluluk kategorileri ve konuları, blog yazıları ve haberler. Veri API'den saatlik önbellekle; yumuşak
 * 404 veren adresler listelenmez.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await getSiteMapData()
  const at = (iso: string) => new Date(iso)
  // Liste sayfalarının son değişikliği: içindeki en yeni kaydınki (sabit metin sayfalarında tarih verilmez).
  const latest = (items: Array<{ updatedAt: string }> | undefined) =>
    items?.length ? at(items.reduce((a, b) => (b.updatedAt > a ? b.updatedAt : a), items[0]!.updatedAt)) : undefined
  const listModified: Partial<Record<string, Date>> = {
    "/listings": latest(data?.listings),
    "/community": latest(data?.topics),
    "/blog": latest(data?.posts.filter((p) => p.type === "blog")),
    "/news": latest(data?.posts.filter((p) => p.type === "news")),
  }
  listModified["/"] = [
    listModified["/listings"],
    listModified["/community"],
    listModified["/blog"],
    listModified["/news"],
  ]
    .filter((d): d is Date => !!d)
    .sort((a, b) => b.getTime() - a.getTime())[0]
  // Yalnız şehir sayfaları (/izmir-sahiplendirme): şehrin türlerinden en yeni güncelleme.
  const byCity = new Map<string, string>()
  for (const c of data?.listingCategories ?? []) {
    if (c.city && c.updatedAt > (byCity.get(c.city) ?? "")) byCity.set(c.city, c.updatedAt)
  }
  const adoptionPages = [
    ...(data?.listingCategories ?? []).map((c) => ({ ...c, priority: c.city ? 0.6 : 0.8 })),
    ...[...byCity].map(([city, updatedAt]) => ({ species: null, city, updatedAt, priority: 0.7 })),
  ]
  return [
    ...STATIC.flatMap((s) => {
      const lastModified = typeof s.href === "string" ? listModified[s.href] : undefined
      return entries(s.href, {
        priority: s.priority,
        changeFrequency: s.changeFrequency,
        ...(lastModified ? { lastModified } : {}),
      })
    }),
    ...adoptionPages.flatMap((c) =>
      entries(
        { pathname: "/listings/[slug]", params: { slug: adoptionSlug(c) } },
        { lastModified: at(c.updatedAt), changeFrequency: "daily", priority: c.priority }
      )
    ),
    ...(data?.listingBreeds ?? []).flatMap((b) =>
      entries(
        { pathname: "/listings/[slug]/[breed]", params: { slug: b.species, breed: b.breed } },
        { lastModified: at(b.updatedAt), changeFrequency: "daily", priority: 0.6 }
      )
    ),
    ...(data?.listings ?? []).flatMap((l) =>
      entries(listingHref({ slug: l.slug, listingNo: l.no, species: l.species ? { slug: l.species } : null }), {
        lastModified: at(l.updatedAt),
        changeFrequency: "weekly",
        priority: 0.7,
      })
    ),
    ...(data?.forumCategories ?? []).flatMap((c) =>
      entries(
        { pathname: "/community/[category]", params: { category: c.slug } },
        { changeFrequency: "daily", priority: 0.5 }
      )
    ),
    ...(data?.topics ?? []).flatMap((t) =>
      entries(
        { pathname: "/community/[category]/[slug]", params: { category: t.category, slug: t.slug } },
        { lastModified: at(t.updatedAt), changeFrequency: "weekly", priority: 0.5 }
      )
    ),
    ...(data?.posts ?? []).flatMap((p) =>
      entries(
        p.type === "blog"
          ? { pathname: "/blog/[slug]", params: { slug: p.slug } }
          : { pathname: "/news/[slug]", params: { slug: p.slug } },
        { lastModified: at(p.updatedAt), changeFrequency: "monthly", priority: 0.6 }
      )
    ),
  ]
}
