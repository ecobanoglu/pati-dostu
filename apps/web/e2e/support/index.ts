import { readFileSync } from "node:fs"
import { join } from "node:path"

import type { BrowserContext, Page } from "@playwright/test"
import { createDb, user as userTable } from "@pati-dostu/db"
import { eq } from "drizzle-orm"

/** Test ortamının adresleri (playwright.config.ts ayarlar). */
export const API_URL = process.env.E2E_API_URL ?? "http://localhost:4010"
export const WEB_URL = process.env.E2E_WEB_URL ?? "http://localhost:3010"
export const MAILPIT_URL = process.env.E2E_MAILPIT_URL ?? "http://localhost:8025"
export const PASSWORD = "Pati2026!"

let dbInstance: ReturnType<typeof createDb> | null = null
/** Test veritabanı (yalnız rol / doğrulama gibi arayüzden yapılamayan hazırlıklar için). */
export function db() {
  dbInstance ??= createDb(process.env.E2E_DATABASE_URL ?? "", { max: 2 })
  return dbInstance
}

/** Koşu içinde benzersiz ek (e-posta ve başlıklar çakışmasın). */
export function uid(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export type TestUser = { id: string; name: string; email: string }

/**
 * API'yi oturumla çağıran küçük istemci (çerezler elde tutulur). Hata yanıtında `{ status, body }` döner; JSON
 * olmayan gövde metin olarak gelir.
 */
export class Api {
  private cookie = ""

  /** Better Auth ile giriş; oturum çerezini saklar. */
  static async signIn(email: string, password = PASSWORD): Promise<Api> {
    const api = new Api()
    const res = await fetch(`${API_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: WEB_URL },
      body: JSON.stringify({ email, password }),
    })
    if (!res.ok) throw new Error(`Giriş başarısız (${res.status}): ${email}`)
    api.cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ")
    return api
  }

  /** /api/v1 altındaki bir uca istek. */
  async call<T = unknown>(method: string, path: string, body?: unknown): Promise<{ status: number; body: T }> {
    const res = await fetch(`${API_URL}/api/v1${path}`, {
      method,
      headers: { "content-type": "application/json", origin: WEB_URL, ...(this.cookie ? { cookie: this.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await res.text()
    let parsed: unknown = text
    try {
      parsed = text ? JSON.parse(text) : null
    } catch {
      // metin gövde
    }
    return { status: res.status, body: parsed as T }
  }

  /** Hata vermesi beklenmeyen çağrı: 2xx değilse fırlatır. */
  async ok<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await this.call<T>(method, path, body)
    if (res.status >= 300) throw new Error(`${method} ${path} → ${res.status}: ${JSON.stringify(res.body)}`)
    return res.body
  }
}

/**
 * Hazır kullanıcı: API'den kayıt + veritabanında e-posta doğrulanmış (ve istenirse admin). Arayüzden kayıt akışı
 * ayrıca `listing-lifecycle` testinde denenir.
 */
export async function createUser(opts: { name?: string; admin?: boolean; verified?: boolean } = {}): Promise<TestUser> {
  const id = uid()
  const name = opts.name ?? `Test Kullanıcı ${id}`
  const email = `e2e-${id}@example.com`
  const res = await fetch(`${API_URL}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: WEB_URL },
    body: JSON.stringify({ name, email, password: PASSWORD, acceptTerms: true }),
  })
  if (!res.ok) throw new Error(`Kayıt başarısız (${res.status}): ${await res.text()}`)
  const [row] = await db()
    .update(userTable)
    .set({ emailVerified: opts.verified ?? true, ...(opts.admin ? { role: "admin" as const } : {}) })
    .where(eq(userTable.email, email))
    .returning({ id: userTable.id })
  if (!row) throw new Error(`Kullanıcı bulunamadı: ${email}`)
  return { id: row.id, name, email }
}

/** Tarayıcı bağlamına oturum açar (API çerezi localhost'ta web'e de geçer). */
export async function signIn(context: BrowserContext, user: { email: string }, password = PASSWORD): Promise<void> {
  const res = await context.request.post(`${API_URL}/api/auth/sign-in/email`, {
    headers: { origin: WEB_URL },
    data: { email: user.email, password },
  })
  if (!res.ok()) throw new Error(`Giriş başarısız (${res.status()}): ${user.email}`)
}

type MailpitMessage = { ID: string; Subject: string; To: Array<{ Address: string }> }

/** Mailpit'te bu adrese gelen (konusu eşleşen) en yeni e-postayı bekler; metni ve HTML'iyle döner. */
export async function waitForMail(
  to: string,
  subject?: RegExp
): Promise<{ subject: string; text: string; html: string }> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`)
    const { messages = [] } = (await res.json()) as { messages?: MailpitMessage[] }
    const hit = messages.find((m) => !subject || subject.test(m.Subject))
    if (hit) {
      const full = (await (await fetch(`${MAILPIT_URL}/api/v1/message/${hit.ID}`)).json()) as {
        Text: string
        HTML: string
      }
      return { subject: hit.Subject, text: full.Text, html: full.HTML }
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`E-posta gelmedi: ${to} ${subject ?? ""}`)
}

/** Mailpit'e ulaşılabiliyor mu (Docker kapalıysa testler anlaşılır hatayla durur). */
export async function assertMailpit(): Promise<void> {
  try {
    const res = await fetch(`${MAILPIT_URL}/api/v1/info`)
    if (!res.ok) throw new Error(String(res.status))
  } catch {
    throw new Error(`Mailpit'e ulaşılamadı (${MAILPIT_URL}). Docker'ı başlatın: docker compose up -d`)
  }
}

const FIXTURE = join(import.meta.dirname, "..", "fixtures", "kedi.jpg")

/** Test fotoğrafının yolu (arayüzden yükleme için). */
export const fixturePhoto = FIXTURE

type Named = { id: string; name: string; slug: string }

/** Sözlükten tür, şehir ve ilçe kimlikleri (adla). */
export async function dictionary(speciesName = "Kedi", cityName = "İzmir", districtName = "Bornova") {
  const species = (await (await fetch(`${API_URL}/api/v1/species?locale=tr`)).json()) as Named[]
  const cities = (await (await fetch(`${API_URL}/api/v1/cities`)).json()) as Named[]
  const s = species.find((x) => x.name === speciesName)
  const c = cities.find((x) => x.name === cityName)
  if (!s || !c) throw new Error("Sözlük verisi eksik (seed?)")
  const districts = (await (await fetch(`${API_URL}/api/v1/cities/${c.id}/districts`)).json()) as Named[]
  return { species: s, city: c, district: districts.find((d) => d.name === districtName) ?? null }
}

export type CreatedListing = { id: string; listingNo: number; slug: string; title: string; path: string }

/**
 * Fotoğraflı ilan oluşturur (imzalı adresle RustFS'e gerçek yükleme) ve onaya gönderir; `approver` verilirse onaylar
 * (yayına girer). Arayüzden ilan verme `listing-lifecycle` testinde ayrıca denenir.
 */
export async function createListing(
  owner: Api,
  opts: {
    title?: string
    type?: "adoption" | "foster" | "lost" | "found"
    approver?: Api
    /** İlanda telefon gösterilsin; `contactPhone` verilmezse profildeki numara. */
    showPhone?: boolean
    contactPhone?: string
  } = {}
): Promise<CreatedListing> {
  const { species, city, district } = await dictionary()
  const file = readFileSync(FIXTURE)
  const up = await owner.ok<{ uploadUrl: string; key: string; headers: Record<string, string> }>(
    "POST",
    "/uploads/listing-image",
    { contentType: "image/jpeg", size: file.length }
  )
  // R2 imzalı adresteki sağlama toplamını kabul etmez (RustFS eder — fark yerelde görünmez).
  if (/checksum/i.test(up.uploadUrl)) throw new Error("İmzalı yükleme adresinde sağlama toplamı var (R2 reddeder).")
  const put = await fetch(up.uploadUrl, { method: "PUT", headers: { ...up.headers, Origin: WEB_URL }, body: file })
  if (!put.ok) throw new Error(`Fotoğraf yüklenemedi (${put.status}). RustFS (Docker) açık mı?`)
  const title = opts.title ?? `Test ilanı ${uid()} – tekir yavru`
  const created = await owner.ok<{ id: string; listingNo: number; slug: string }>("POST", "/listings", {
    type: opts.type ?? "adoption",
    title,
    description: "Uçtan uca test için oluşturulan ilan. Sağlıklı, oyuncu ve insan seven bir yavru; aşıları yapıldı.",
    speciesId: species.id,
    gender: "female",
    ageGroup: "puppy",
    size: "small",
    cityId: city.id,
    districtId: district?.id ?? null,
    images: [up.key],
    showPhone: opts.showPhone ?? false,
    contactPhone: opts.contactPhone ?? "",
    confirmNoFee: true,
    acceptTerms: true,
    submit: true,
  })
  if (opts.approver) await opts.approver.ok("POST", `/admin/listings/${created.id}/approve`)
  return { ...created, title, path: `/kedi-sahiplendirme/${created.slug}-${created.listingNo}` }
}

/** Sayfada yatay taşma yok mu (CLAUDE.md › mobil yatay taşma tuzağı). */
export async function hasNoHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
}
