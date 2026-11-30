import type { Metadata } from "next"
import { getLocale } from "next-intl/server"
import type { ComponentProps } from "react"

import { getPathname, type Link } from "@/i18n/navigation"
import { type Locale, routing } from "@/i18n/routing"

type Href = ComponentProps<typeof Link>["href"]

/** Sitenin kök adresi (canonical, sitemap, JSON-LD); `NEXT_PUBLIC_SITE_URL`, yoksa pati-dostu.com. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://pati-dostu.com").replace(/\/$/, "")

/**
 * Yayın ortamı mı (`NEXT_PUBLIC_SITE_ENV=production`). Değilse (Vercel preview, yerel) robots.txt tüm siteyi kapatır
 * ve sayfalara noindex eklenir — karar, 6. aşama 2.
 */
export const isProductionSite = process.env.NEXT_PUBLIC_SITE_ENV === "production"

/** Yoldan tam adres: "/ilanlar" → "https://pati-dostu.com/ilanlar"; kök "/" → "https://pati-dostu.com" (canonical gibi). */
export function absoluteUrl(path: string): string {
  if (path === "/" || path === "") return SITE_URL
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`
}

/** Sayfanın bir dildeki tam adresi (çevrilmiş yol, varsayılan dilde önek yok). */
export function localizedUrl(href: Href, locale: Locale): string {
  return absoluteUrl(getPathname({ href, locale } as Parameters<typeof getPathname>[0]))
}

/**
 * Canonical adres ve dil alternatifleri: canonical = sayfanın aktif dildeki temiz adresi (süzgeç ve sayfa sorguları
 * olmadan); birden çok dil açıksa `hreflang` alternatifleri ve x-default (Türkçe).
 */
export async function pageAlternates(href: Href): Promise<Metadata["alternates"]> {
  const locale = (await getLocale()) as Locale
  const languages =
    routing.locales.length > 1
      ? Object.fromEntries([
          ...routing.locales.map((l) => [l, localizedUrl(href, l)]),
          ["x-default", localizedUrl(href, routing.defaultLocale)],
        ])
      : undefined
  return { canonical: localizedUrl(href, locale), ...(languages ? { languages } : {}) }
}

/** Varsayılan paylaşım görseli (Open Graph / X), aktif dilde. */
export function defaultOgImage(locale: string) {
  return { url: absoluteUrl(`/api/og/site?l=${locale}`), width: 1200, height: 630 }
}
