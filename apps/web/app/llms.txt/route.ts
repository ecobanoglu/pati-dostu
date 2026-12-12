import { getTranslations } from "next-intl/server"

import { legalDocs, legalSlugs } from "@/features/static-pages/legal-content"
import { routing } from "@/i18n/routing"
import { getSpecies } from "@/lib/dictionary"
import { getForumCategories } from "@/lib/forum"
import { getPosts } from "@/lib/posts"
import { SITE_URL, localizedUrl } from "@/lib/seo"
import { site } from "@/lib/site"
import { getSiteMapData } from "@/lib/site-stats"

/** Sitenin kısa tanıtımındaki temel bilgiler (sıra = dosyadaki sıra); metinler `LlmsTxt.facts.{id}`. */
const FACTS = ["free", "noSale", "review", "phone", "region"] as const

/** "Önemli sayfalar" listesi; açıklamalar `LlmsTxt.pages.{id}`. */
const PAGES = [
  { id: "home", href: "/" },
  { id: "listings", href: "/listings" },
  { id: "community", href: "/community" },
  { id: "blog", href: "/blog" },
  { id: "news", href: "/news" },
  { id: "faq", href: "/faq" },
  { id: "about", href: "/about" },
  { id: "social", href: "/social-responsibility" },
  { id: "contact", href: "/contact" },
] as const

/** Markdown bağlantı satırı: "- [Ad](adres): açıklama". Köşeli parantezler addan çıkarılır. */
function line(name: string, url: string, note?: string | null) {
  const label = name.replace(/[[\]]/g, "")
  return `- [${label}](${url})${note ? `: ${note}` : ""}`
}

/**
 * /llms.txt (llmstxt.org): yapay zekâ araçları için sitenin Markdown özeti — ne olduğu, temel kurallar, önemli
 * sayfalar, yayında ilanı olan türler, topluluk kategorileri, son blog yazıları ve haberler. Varsayılan dilde (Türkçe)
 * üretilir; veriler önbellekli okumalardan gelir (sitemap ile aynı tazelik), metinler dil dosyasında (`LlmsTxt`).
 */
export async function GET() {
  const locale = routing.defaultLocale
  const postsQuery = (type: "blog" | "news") => new URLSearchParams({ type, page: "1", locale }).toString()
  const [t, species, categories, blog, news, map] = await Promise.all([
    getTranslations({ locale, namespace: "LlmsTxt" }),
    getSpecies(locale),
    getForumCategories(locale),
    getPosts(postsQuery("blog")),
    getPosts(postsQuery("news")),
    getSiteMapData(),
  ])

  const activeSpecies = new Set((map?.listingCategories ?? []).map((c) => c.species))
  const blogPosts = [...(blog.featured ? [blog.featured] : []), ...blog.items].slice(0, 10)
  const postUrl = (p: { type: "blog" | "news"; slug: string }) =>
    localizedUrl(
      p.type === "blog"
        ? { pathname: "/blog/[slug]", params: { slug: p.slug } }
        : { pathname: "/news/[slug]", params: { slug: p.slug } },
      locale
    )

  const sections: Array<[string, string[]]> = [
    [
      t("pagesTitle"),
      PAGES.map((p) => line(t(`pages.${p.id}.name`), localizedUrl(p.href, locale), t(`pages.${p.id}.note`))),
    ],
    [
      t("speciesTitle"),
      species
        .filter((s) => activeSpecies.has(s.slug))
        .map((s) =>
          line(
            t("speciesItem", { name: s.name }),
            localizedUrl({ pathname: "/listings/[species]", params: { species: s.slug } }, locale)
          )
        ),
    ],
    [
      t("communityTitle"),
      categories.map((c) =>
        line(
          c.name,
          localizedUrl({ pathname: "/community/[category]", params: { category: c.slug } }, locale),
          c.description
        )
      ),
    ],
    [t("blogTitle"), blogPosts.map((p) => line(p.title, postUrl(p), p.excerpt))],
    [t("newsTitle"), news.items.slice(0, 10).map((p) => line(p.title, postUrl(p), p.excerpt))],
    [
      t("optionalTitle"),
      [
        line(t("sitemap"), `${SITE_URL}/sitemap.xml`),
        ...legalSlugs.map((slug) =>
          line(legalDocs[slug].title, localizedUrl({ pathname: "/legal/[slug]", params: { slug } }, locale))
        ),
      ],
    ],
  ]

  const body = [
    "# Pati Dostu",
    "",
    `> ${t("summary")}`,
    "",
    ...FACTS.map((id) => `- ${t(`facts.${id}`)}`),
    "",
    t("contact", { email: site.email }),
    ...sections.filter(([, items]) => items.length > 0).flatMap(([title, items]) => ["", `## ${title}`, "", ...items]),
    "",
  ].join("\n")

  return new Response(body, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
