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
}

const withNextIntl = createNextIntlPlugin("./i18n/request.ts")

export default withNextIntl(nextConfig)
