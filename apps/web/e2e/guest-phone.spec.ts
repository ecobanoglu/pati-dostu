import { listing, phoneChallenge } from "@pati-dostu/db"
import { devices, expect, type Page, test } from "@playwright/test"
import { eq } from "drizzle-orm"

import { Api, API_URL, createUser, db, dictionary, hasNoHorizontalOverflow, signIn } from "./support"

/** Telefonu gösterilen, yayında bir ilan (fotoğrafsız: taslak API'den, yayına alma veritabanından — depo gerekmez). */
async function phoneListing(phonePublic: boolean | undefined) {
  const owner = await createUser()
  const { species, city, district } = await dictionary()
  const api = await Api.signIn(owner.email)
  const created = await api.ok<{ id: string; listingNo: number }>("POST", "/listings", {
    type: "adoption",
    title: "Misafire telefon testi",
    description: "Telefon numarasının üye olmayanlara gösterilmesini deneyen test ilanı; sağlıklı ve uysal.",
    speciesId: species.id,
    cityId: city.id,
    districtId: district?.id ?? null,
    images: [],
    showPhone: true,
    phonePublic,
    contactPhone: "0555 000 01 11",
    submit: false,
  })
  await db().update(listing).set({ status: "active", publishedAt: new Date() }).where(eq(listing.id, created.id))
  return created
}

/** Penceredeki QR kodun çözülmüş adresi yerine: aynı sayfanın aldığı anahtarla telefonun açacağı adres. */
async function openQr(page: Page): Promise<string> {
  const response = page.waitForResponse((r) => r.url().endsWith("/phone/challenge"))
  await page.getByRole("button", { name: "Numarayı göster" }).filter({ visible: true }).click()
  const { token } = (await (await response).json()) as { token: string }
  await expect(page.getByAltText("Telefonla okutulacak doğrulama QR kodu")).toBeVisible()
  return `/numara-dogrula#${token}`
}

test("bilgisayarda QR: telefon doğrulayınca pencere kapanır, numara görünür", async ({ page, browser, baseURL }) => {
  const { listingNo } = await phoneListing(true)
  await page.goto(`/ilan/PD-${listingNo}`)
  const phoneUrl = await openQr(page)
  await expect(page.getByText("0555 000 01 11")).toHaveCount(0)

  const mobile = await browser.newContext({ ...devices["Pixel 7"], baseURL, locale: "tr-TR" })
  const phone = await mobile.newPage()
  await phone.goto(phoneUrl)
  await expect(phone.getByRole("heading", { name: "Doğrulandı" })).toBeVisible({ timeout: 30_000 })
  expect(await hasNoHorizontalOverflow(phone)).toBe(true)
  await expect(phone.getByText("0555 000 01 11")).toHaveCount(0)

  await expect(page.getByText("0555 000 01 11").filter({ visible: true })).toBeVisible()
  await expect(page.locator("dialog[open]")).toHaveCount(0)
  await expect(page.getByRole("link", { name: "WhatsApp ile yaz" }).filter({ visible: true })).toBeVisible()

  // Kod tek kullanımlık.
  await phone.reload()
  await expect(phone.getByText("Bu kodun süresi dolmuş")).toBeVisible({ timeout: 30_000 })
  await mobile.close()
})

test("süresi dolan QR yerine yeni kod alınır", async ({ page }) => {
  const { id, listingNo } = await phoneListing(true)
  await page.goto(`/ilan/PD-${listingNo}`)
  await openQr(page)
  await db()
    .update(phoneChallenge)
    .set({ expiresAt: new Date(Date.now() - 1000) })
    .where(eq(phoneChallenge.listingId, id))
  await page.getByRole("button", { name: "Yeni QR kod al" }).click()
  await expect(page.getByAltText("Telefonla okutulacak doğrulama QR kodu")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.locator("dialog[open]")).toHaveCount(0)
})

test("telefonda Turnstile geçince numara görünür", async ({ browser, baseURL }) => {
  const { listingNo } = await phoneListing(true)
  const mobile = await browser.newContext({ ...devices["Pixel 7"], baseURL, locale: "tr-TR" })
  const page = await mobile.newPage()
  await page.goto(`/ilan/PD-${listingNo}`)
  await page.getByRole("button", { name: "Numarayı göster" }).filter({ visible: true }).click()
  await expect(page.getByText("0555 000 01 11").filter({ visible: true })).toBeVisible({ timeout: 30_000 })
  expect(await hasNoHorizontalOverflow(page)).toBe(true)
  await mobile.close()
})

test("ilan sahibi izin vermediyse misafir girişe yönlenir, API numarayı vermez", async ({ page }) => {
  // Seçim gönderilmezse kapalı sayılır.
  const { listingNo } = await phoneListing(undefined)
  await page.goto(`/ilan/PD-${listingNo}`)
  await expect(page.getByRole("link", { name: /Numarayı göster/ }).filter({ visible: true })).toHaveAttribute(
    "href",
    /\/giris\?next=/
  )
  const post = (path: string, data: object) => page.request.post(`${API_URL}/api/v1${path}`, { data })
  expect((await post(`/listings/${listingNo}/phone/challenge`, {})).status()).toBe(404)
  expect((await post(`/listings/${listingNo}/phone/guest`, { captcha: "x" })).status()).toBe(404)
  expect((await page.request.get(`${API_URL}/api/v1/listings/${listingNo}/phone`)).status()).toBe(401)
  // Onaylanmamış / uydurma anahtarla numara alınamaz.
  expect((await post("/phone-challenges/poll", { secret: "a".repeat(32) })).status()).toBe(410)
})

test("ilan formunda 'Üye olmayanlar da' seçeneği açık başlar", async ({ page, context }) => {
  await signIn(context, await createUser())
  await page.goto("/ilan-ver", { waitUntil: "networkidle" })
  await expect(page.locator("#phonePublic")).toHaveCount(0)
  await page.locator("#showPhone").click()
  await expect(page.locator("#phonePublic")).toBeChecked()
})
