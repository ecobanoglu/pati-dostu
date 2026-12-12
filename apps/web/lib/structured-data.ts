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

/** Kuruluş logosu: Google logo için PNG / JPG ister (SVG kabul etmez); 512 px kare (`public/logo.png`). */
export function logoLd() {
  return { "@type": "ImageObject", url: absoluteUrl("/logo.png"), width: 512, height: 512 }
}

/** Yazı ve sayfalarda yayıncı: anasayfadaki tam kuruluş kaydına `@id` ile bağlanan kısa kayıt. */
export function publisherLd() {
  return {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "Pati Dostu",
    url: SITE_URL,
    logo: logoLd(),
  }
}

/**
 * Kuruluş (Organization): ad, tanım, logo (PNG), iletişim e-postası, hizmet bölgesi ve sosyal hesaplar. Anasayfada
 * tam hâliyle; diğer sayfalar `@id` ile bağlanır.
 */
export function organizationLd(description: string) {
  return {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "Pati Dostu",
    url: SITE_URL,
    description,
    logo: logoLd(),
    image: absoluteUrl("/logo.png"),
    email: site.email,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: site.email,
      availableLanguage: ["tr"],
    },
    areaServed: { "@type": "Country", name: "Türkiye" },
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
