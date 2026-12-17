import { existsSync } from "node:fs"

import { z } from "zod"

// Yerelde kökteki .env yüklenir; Vercel'de değişkenler platformdan gelir.
for (const path of ["../../.env", ".env"]) {
  if (existsSync(path)) {
    process.loadEnvFile(path)
    break
  }
}

const optional = z
  .string()
  .optional()
  .transform((v) => (v === "" ? undefined : v))

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(4000),
  WEB_URL: z.url().default("http://localhost:3000"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL tanımlı değil"),

  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET en az 32 karakter olmalı"),
  BETTER_AUTH_URL: z.url().default("http://localhost:4000"),
  /** Yayında web ve API alt alan adlarında: ".patidostu.org" gibi; yerelde boş. */
  COOKIE_DOMAIN: optional,
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,

  RESEND_API_KEY: optional,
  EMAIL_FROM: z.string().default("Pati Dostu <iletisim@patidostu.org>"),
  /** İletişim formu mesajlarının iletildiği adres (yanıt adresi gönderenin e-postası). */
  CONTACT_INBOX_EMAIL: z.preprocess((v) => (v === "" ? undefined : v), z.email().default("iletisim@patidostu.org")),
  /** İçerik ajanının anahtarı (docs/icerik-ajani.md); boşsa /content-agent uçları kapalı. */
  CONTENT_AGENT_TOKEN: z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || undefined : v),
    z.string().min(32).optional()
  ),
  /** Cloudflare Turnstile gizli anahtarı; boşsa misafirler telefon numarasını göremez (yalnız üyeler). */
  TURNSTILE_SECRET_KEY: optional,
  SMTP_HOST: optional,
  SMTP_PORT: z.coerce.number().int().default(1025),

  // Redis (Upstash REST; yerelde docker-compose'daki serverless-redis-http). Tanımlı değilse tekrar kontrolü atlanır.
  UPSTASH_REDIS_REST_URL: optional,
  UPSTASH_REDIS_REST_TOKEN: optional,

  // Dosya depolama (S3 uyumlu): yerelde RustFS, yayında Cloudflare R2
  S3_ENDPOINT: z.url().default("http://localhost:9000"),
  S3_REGION: z.string().default("us-east-1"),
  S3_ACCESS_KEY_ID: z.string().min(1, "S3_ACCESS_KEY_ID tanımlı değil"),
  S3_SECRET_ACCESS_KEY: z.string().min(1, "S3_SECRET_ACCESS_KEY tanımlı değil"),
  S3_BUCKET: z.string().default("pati-dostu"),
  /** Herkese açık dosya adresi (listings/ önekli nesneler); ör. https://cdn.patidostu.org */
  S3_PUBLIC_URL: z.url().default("http://localhost:9000/pati-dostu"),
})

/**
 * Yayında (NODE_ENV=production — Vercel çalışma anında kendisi verir) yerel varsayılanlara düşmesi sessizce yanlış
 * çalışacak değişkenler zorunludur: e-posta SMTP'ye, oturum çerezi tek alan adına, adresler localhost'a kalmasın.
 */
const PRODUCTION_REQUIRED = [
  "RESEND_API_KEY",
  "COOKIE_DOMAIN",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "WEB_URL",
  "BETTER_AUTH_URL",
  "S3_ENDPOINT",
  "S3_PUBLIC_URL",
] as const

const checkedEnvSchema = envSchema.superRefine((value, ctx) => {
  if (value.NODE_ENV !== "production") return
  // Cloudflare'in herkese açık deneme anahtarları (1x00…, 2x00…, 3x00…) her yanıtı kabul eder: korumasız kalınmasın.
  if (/^[123]x0{10}/.test(value.TURNSTILE_SECRET_KEY ?? ""))
    ctx.addIssue({ code: "custom", path: ["TURNSTILE_SECRET_KEY"], message: "yayında deneme anahtarı olamaz" })
  for (const key of PRODUCTION_REQUIRED) {
    const raw = process.env[key]
    if (!raw) ctx.addIssue({ code: "custom", path: [key], message: "yayında zorunlu" })
    else if (/localhost|127\.0\.0\.1/.test(raw))
      ctx.addIssue({ code: "custom", path: [key], message: "yayında localhost olamaz" })
  }
})

export type Env = z.infer<typeof envSchema>

/** process.env'i şemaya göre doğrular; eksik veya hatalı değişkenleri tek bir okunaklı hata mesajında toplar. */
function loadEnv(): Env {
  const parsed = checkedEnvSchema.safeParse(process.env)
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`)
    throw new Error(`Ortam değişkenleri geçersiz (.env):\n${lines.join("\n")}`)
  }
  return parsed.data
}

export const env = loadEnv()
