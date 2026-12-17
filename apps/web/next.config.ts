import { existsSync } from "node:fs"

import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

// Monorepo kökündeki .env (NEXT_PUBLIC_LOCALES, NEXT_PUBLIC_API_URL …); apps/web/.env.local varsa o da Next tarafından okunur.
if (existsSync("../../.env")) process.loadEnvFile("../../.env")

const nextConfig: NextConfig = {
  // Uçtan uca testler ayrı klasöre derlenir (NEXT_DIST_DIR=.next-e2e): normal derleme ve pnpm dev etkilenmez.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  // Paylaşım görseli fontları fs ile okunur; Vercel paketine dahil edilsin.
  outputFileTracingIncludes: {
    "/api/og/listing/[no]": ["./assets/fonts/**"],
    "/api/og/site": ["./assets/fonts/**"],
  },
  /**
   * Tüm sayfalarda temel güvenlik başlıkları. CSP yok: Next'in satır içi betikleri istek başına nonce ister, bu da
   * sayfaların önceden üretilmesini (Cache Components) kapatır. HSTS yalnız HTTPS'te etkili (yerelde yok sayılır).
   */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
      {
        // Hero videosu ve kapakları: adında sürüm var, değişince adres de değişir.
        source: "/hero/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ]
  },
}

const withNextIntl = createNextIntlPlugin("./i18n/request.ts")

export default withNextIntl(nextConfig)
