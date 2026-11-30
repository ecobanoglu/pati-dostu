import type { MetadataRoute } from "next"

import { routing } from "@/i18n/routing"
import { absoluteUrl, isProductionSite, localizedUrl, SITE_URL } from "@/lib/seo"

/** Arama motorlarına kapalı alanlar: hesap, admin, kimlik ve form sayfaları (her açık dilde çevrilmiş yolları). */
const PRIVATE = [
  "/admin",
  "/account",
  "/post-listing",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/community/ask",
] as const

/**
 * robots.txt: yayında herkese açık sayfalar açık, hesap / admin / form sayfaları ve API kapalı (paylaşım görselleri
 * `/api/og/` hariç); sitemap adresi. Yayın dışı ortamlarda (preview, yerel) tüm site kapalı — karar, 6. aşama 2.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isProductionSite) return { rules: { userAgent: "*", disallow: "/" } }
  const disallow = [
    "/api/",
    ...routing.locales.flatMap((locale) => PRIVATE.map((href) => new URL(localizedUrl(href, locale)).pathname)),
  ]
  return {
    rules: { userAgent: "*", allow: ["/", "/api/og/"], disallow: [...new Set(disallow)] },
    sitemap: absoluteUrl("/sitemap.xml"),
    host: SITE_URL,
  }
}
