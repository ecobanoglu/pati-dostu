import { existsSync } from "node:fs"

import { defineConfig, devices } from "@playwright/test"

// Kökteki .env (DATABASE_URL, SMTP, S3 …); aşağıda verilen değerler .env'dekileri ezer.
if (existsSync("../../.env")) process.loadEnvFile("../../.env")

const API_PORT = 4010
const WEB_PORT = 3010
const API_URL = `http://localhost:${API_PORT}`
const WEB_URL = `http://localhost:${WEB_PORT}`

/** Test veritabanı: `E2E_DATABASE_URL`, yoksa DATABASE_URL'deki ad + "_e2e" (packages/db › e2e/reset.ts ile aynı). */
function e2eDatabaseUrl(): string {
  if (process.env.E2E_DATABASE_URL) return process.env.E2E_DATABASE_URL
  const url = new URL(process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/patidostu")
  url.pathname = `${url.pathname.replace(/^\//, "")}_e2e`
  return url.toString()
}
const DATABASE_URL = e2eDatabaseUrl()

// Testlerdeki yardımcılar (e2e/support) bu değerleri okur.
process.env.E2E_DATABASE_URL = DATABASE_URL
process.env.E2E_API_URL = API_URL
process.env.E2E_WEB_URL = WEB_URL
process.env.E2E_MAILPIT_URL ??= "http://localhost:8025"

/**
 * Uçtan uca testler (6. aşama 3): `pnpm test:e2e`.
 * - Her koşuda ayrı test veritabanı (patidostu_e2e) sıfırdan kurulur; geliştirme verisine dokunulmaz.
 * - Önce API derlenir (kökte `pnpm test:e2e` — turbo önbellekli). API 4010'da (Redis kapalı — istek sınırı ve tekrar kontrolü yok; e-posta her zaman Mailpit'e), web `.next-e2e`
 *   klasörüne derlenip 3010'da başlatılır. `E2E_REUSE_BUILD=1` önceki web derlemesini kullanır (hızlı tekrar).
 * - Docker açık olmalı: Mailpit (e-posta doğrulama) ve RustFS (fotoğraf yükleme).
 * - Tarayıcı: bilgisayardaki Chrome (`E2E_CHANNEL`, boşsa Playwright'ın Chromium'u — `pnpm exec playwright install chromium`).
 * - Testler tek işçiyle sırayla çalışır (ortak veritabanı; sayılar tutarlı kalsın).
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: WEB_URL,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chrome",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1000 },
        // Tanımlı değilse bilgisayardaki Chrome; boş ("") ise Playwright'ın Chromium'u (CI).
        channel: process.env.E2E_CHANNEL === undefined ? "chrome" : process.env.E2E_CHANNEL || undefined,
      },
    },
  ],
  webServer: [
    {
      name: "API",
      cwd: "../api",
      // API derlemesi kökteki `pnpm test:e2e`te (turbo önbellekli); burada yalnız veritabanı kurulur ve başlatılır.
      // Bayrak: Vercel'de (AWS Lambda) require() ile ESM yükleme kapalı; testler de aynı koşulda çalışsın.
      command: "pnpm --filter @pati-dostu/db db:e2e:reset && node --no-experimental-require-module dist/main.js",
      url: `${API_URL}/api/v1/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: "ignore",
      stderr: "pipe",
      env: {
        PORT: String(API_PORT),
        DATABASE_URL,
        DIRECT_URL: DATABASE_URL,
        BETTER_AUTH_URL: API_URL,
        WEB_URL,
        UPSTASH_REDIS_REST_URL: "",
        UPSTASH_REDIS_REST_TOKEN: "",
        RESEND_API_KEY: "",
        CONTACT_INBOX_EMAIL: "iletisim-e2e@example.com",
        // Cloudflare'in herkese açık "her zaman geçer" deneme anahtarı
        TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
        CONTENT_AGENT_TOKEN: "e2e-icerik-ajani-anahtari-0123456789",
      },
    },
    {
      name: "Web",
      command: process.env.E2E_REUSE_BUILD
        ? `node node_modules/next/dist/bin/next start --port ${WEB_PORT}`
        : `node node_modules/next/dist/bin/next build && node node_modules/next/dist/bin/next start --port ${WEB_PORT}`,
      url: WEB_URL,
      reuseExistingServer: false,
      timeout: 900_000,
      stdout: "ignore",
      stderr: "pipe",
      env: {
        // .env'deki NODE_ENV=development derlemeye geçerse React sürümleri karışır.
        NODE_ENV: "production",
        NEXT_DIST_DIR: ".next-e2e",
        NEXT_PUBLIC_API_URL: API_URL,
        API_URL,
        BETTER_AUTH_URL: API_URL,
        NEXT_PUBLIC_SITE_ENV: "",
        NEXT_PUBLIC_MAINTENANCE_WINDOW: "",
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
      },
    },
  ],
})
