import type { Metadata, Viewport } from "next"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getLocale, getTranslations } from "next-intl/server"
import { Nunito } from "next/font/google"
import { notFound } from "next/navigation"

import { MaintenanceBanner } from "@/components/layout/maintenance-banner"
import { routing } from "@/i18n/routing"
import { defaultOgImage, isProductionSite, SITE_URL } from "@/lib/seo"
import { site } from "@/lib/site"

import "../globals.css"

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "latin-ext"],
  display: "swap",
})

/** Açık diller için sayfaları derleme sırasında üretir (/ ve /en). */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

/**
 * Site geneli metadata, sayfanın diline göre: başlık şablonu, açıklama, kök adres (`NEXT_PUBLIC_SITE_URL`),
 * varsayılan Open Graph / X kartı (site görseli; kendi görseli olan sayfalar ezer). Yayın dışı ortamlarda tüm
 * sayfalar noindex (karar, 6. aşama 2). Canonical her sayfanın kendi metadata'sında (`pageAlternates`).
 */
export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations("Metadata"), getLocale()])
  const image = defaultOgImage(locale)
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("title"), template: t("titleTemplate") },
    description: t("description"),
    applicationName: t("title"),
    openGraph: {
      siteName: t("title"),
      locale: locale === "tr" ? "tr_TR" : "en_US",
      type: "website",
      images: [image],
    },
    twitter: { card: "summary_large_image", site: site.socialHandle, images: [image.url] },
    ...(isProductionSite ? {} : { robots: { index: false, follow: false } }),
  }
}

export const viewport: Viewport = {
  themeColor: "#6839cc",
}

/** Tüm sayfaların kök düzeni: dil etiketi, Nunito fontu, global stiller ve istemci bileşenleri için çeviriler. */
export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale()
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations("Common")

  return (
    <html lang={locale} className={nunito.variable}>
      <body>
        {/* Klavye kullanıcıları için menüyü atlayıp içeriğe geçiş (Tab ile ilk odaklanan öğe). */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:font-bold focus:text-primary-foreground"
        >
          {t("skipToContent")}
        </a>
        <MaintenanceBanner />
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
