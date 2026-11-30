import { absoluteUrl, SITE_URL } from "./seo"
import { site } from "./site"

/** Sınırlı Markdown'dan (kalın, italik, liste) düz metin: yapılandırılmış verideki soru ve cevap metinleri. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|\s)[*_](.+?)[*_](?=\s|$)/g, "$1$2")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
}

/** Kuruluş (Organization): ad, adres, logo, iletişim e-postası, sosyal hesaplar. */
export function organizationLd() {
  return {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "Pati Dostu",
    url: SITE_URL,
    logo: absoluteUrl("/icon.svg"),
    email: site.email,
    sameAs: site.social.map((s) => s.href),
  }
}

/** Site (WebSite) ve site içi arama: Google arama kutusunda ilan araması (`/ilanlar?ara=`). */
export function websiteLd(searchPath: string, locale: string) {
  return {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: "Pati Dostu",
    url: SITE_URL,
    inLanguage: locale,
    publisher: { "@id": `${SITE_URL}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl(searchPath)}?ara={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  }
}

/** Yol izi (BreadcrumbList): sayfada görünen yol iziyle aynı halkalar; son halka sayfanın kendisi. */
export function breadcrumbLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  }
}
