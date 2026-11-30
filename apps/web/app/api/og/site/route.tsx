import { getTranslations } from "next-intl/server"

import { renderSiteImage } from "@/features/share-image/render"
import { routing } from "@/i18n/routing"
import { site } from "@/lib/site"

/** Sitenin varsayılan paylaşım görseli (PNG, 1200×630): /api/og/site?l=tr|en. */
export async function GET(request: Request) {
  const requested = new URL(request.url).searchParams.get("l")
  const locale = routing.locales.find((l) => l === requested) ?? routing.defaultLocale
  const t = await getTranslations({ locale, namespace: "Metadata" })
  return renderSiteImage({ tagline: t("ogTagline"), host: site.host })
}
