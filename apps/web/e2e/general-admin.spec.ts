import { expect, test } from "@playwright/test"

import { Api, createUser, hasNoHorizontalOverflow, PASSWORD, signIn, type TestUser, uid } from "./support"

/** Herkese açık sayfalar ve beklenen h1 (adres → başlık). */
const PUBLIC_PAGES: Array<[string, RegExp]> = [
  ["/", /.+/],
  ["/ilanlar", /ilan/i],
  ["/topluluk", /Topluluk/],
  ["/blog", /Blog/],
  ["/haberler", /Haberler/],
  ["/hakkimizda", /Hakkımızda/],
  ["/sosyal-sorumluluk", /Sosyal sorumluluk/],
  ["/iletisim", /İletişim/],
  ["/sss", /Sık sorulan sorular/],
  ["/yasal/kvkk", /KVKK Aydınlatma Metni/],
  ["/veterinerler", /Veterinerler/],
]

test.describe("genel sayfalar", () => {
  for (const [path, h1] of PUBLIC_PAGES) {
    test(`${path} masaüstü ve mobilde açılır`, async ({ page }) => {
      const errors: string[] = []
      page.on("pageerror", (e) => errors.push(e.message))
      const res = await page.goto(path)
      expect(res?.status()).toBe(200)
      await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(h1)
      await page.setViewportSize({ width: 390, height: 844 })
      await page.reload()
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
      expect(await hasNoHorizontalOverflow(page), "mobilde yatay taşma").toBe(true)
      expect(errors).toEqual([])
    })
  }

  test("olmayan adres gerçek 404", async ({ page }) => {
    const res = await page.goto(`/olmayan-sayfa-${uid()}`)
    expect(res?.status()).toBe(404)
    await expect(page.getByRole("heading", { level: 1, name: "Bu sayfa yuvasını bulamadı" })).toBeVisible()
  })

  test("tür / şehir sahiplendirme adresleri ve eski adreslerin yönlendirmesi", async ({ page, request }) => {
    for (const [path, h1] of [
      ["/kedi-sahiplendirme", "Kedi sahiplendirme ilanları"],
      ["/izmir-sahiplendirme", "İzmir sahiplendirme ilanları"],
      ["/izmir-kedi-sahiplendirme", "İzmir kedi sahiplendirme ilanları"],
      ["/kedi-sahiplendirme/tekir", "Tekir sahiplendirme ilanları"],
      ["/kedi-sahiplendirme/melez", "Melez kedi sahiplendirme ilanları"],
      ["/izmir-kopek-sahiplendirme/labrador-retriever", "İzmir Labrador Retriever sahiplendirme ilanları"],
    ] as const) {
      await page.goto(`${path}?yas=yavru`)
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1)
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://patidostu.org${path}`)
      // Yol izi verisinin son adresi sayfanın kendisi (sonda "?" yok).
      expect(await page.locator('script[type="application/ld+json"]').allTextContents()).toEqual(
        expect.arrayContaining([expect.stringContaining(`"https://patidostu.org${path}"`)])
      )
    }

    // Görünen yol izi adresle aynı sırada; kayıp listesinde "sahiplendirme" demez.
    for (const [path, trail] of [
      ["/kedi-sahiplendirme/tekir", ["Anasayfa", "Kedi sahiplendirme", "Tekir"]],
      ["/izmir-kedi-sahiplendirme/melez", ["Anasayfa", "Kedi sahiplendirme", "İzmir", "Melez"]],
      ["/izmir-sahiplendirme", ["Anasayfa", "İzmir sahiplendirme"]],
      ["/kedi-sahiplendirme?tip=kayip", ["Anasayfa", "Kedi ilanları"]],
      ["/ilanlar", ["Anasayfa", "İlanlar"]],
    ] as const) {
      await page.goto(path)
      const items = page.locator('nav[aria-label="breadcrumb"] li:not([aria-hidden])').filter({ visible: true })
      await expect(items, path).toHaveText([...trail])
    }

    for (const [from, to] of [
      ["/ilanlar/kopek", "/kopek-sahiplendirme"],
      ["/ilanlar/kedi/izmir?yas=yavru&utm_source=x", "/izmir-kedi-sahiplendirme?yas=yavru&utm_source=x"],
      ["/ilanlar?sehir=izmir&tur=", "/izmir-sahiplendirme"],
      ["/ilanlar/kedi?irk=tekir&yas=yavru", "/kedi-sahiplendirme/tekir?yas=yavru"],
      ["/izmir-kedi-sahiplendirme?irk=tekir&tip=kayip", "/izmir-kedi-sahiplendirme/tekir?tip=kayip"],
      ["/ilanlar/kedi/izmir?tip=kayip", "/izmir-kedi-sahiplendirme?tip=kayip"],
      ["/ilanlar?tip=kayip&tur=kedi&sehir=izmir", "/izmir-kedi-sahiplendirme?tip=kayip"],
    ] as const) {
      const res = await request.get(from, { maxRedirects: 0 })
      expect(res.status(), from).toBe(308)
      const location = new URL(res.headers().location!, "http://localhost")
      expect(location.pathname + location.search).toBe(to)
    }

    // Kayıp / bulunan aynı adreste ?tip= ile; başlık "sahiplendirme" demez.
    await page.goto("/izmir-kedi-sahiplendirme?tip=kayip")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("İzmir kedi ilanları")
    expect((await request.get("/ilanlar?tip=kayip", { maxRedirects: 0 })).status()).toBe(200)
    // Bilinmeyen tür, başka türün ırkı ve türsüz ırk 404 sayfasını gösterir.
    for (const path of ["/bilinmeyen-sahiplendirme", "/kopek-sahiplendirme/tekir", "/izmir-sahiplendirme/tekir"]) {
      await page.goto(path)
      await expect(page.getByRole("heading", { level: 1, name: "Bu sayfa yuvasını bulamadı" }), path).toBeVisible()
    }
  })

  test("robots.txt yayın dışında siteyi kapatır, sitemap çalışır", async ({ request }) => {
    const robots = await request.get("/robots.txt")
    expect(await robots.text()).toMatch(/Disallow: \/\s*$/m)
    const sitemap = await request.get("/sitemap.xml")
    expect(sitemap.status()).toBe(200)
    expect(await sitemap.text()).toContain("<loc>https://patidostu.org/hakkimizda</loc>")
  })

  // Diğer testler oturumu API'den açar; bu test giriş formunun yönlendirmesini korur (router.replace + refresh
  // geçişi iptal ediyordu, kullanıcı /giris'te kalıyordu).
  test("arayüzden giriş next'e döner, çıkış anasayfaya", async ({ page }) => {
    const user = await createUser({ name: "Giriş Formu" })
    await page.goto("/giris?next=/hesabim/favoriler", { waitUntil: "networkidle" })
    await page.getByLabel("E-posta").first().fill(user.email)
    await page.getByLabel("Şifre").first().fill(PASSWORD)
    await page.getByRole("button", { name: "Giriş yap" }).click()
    await expect(page).toHaveURL(/\/hesabim\/favoriler$/)

    const menu = page.getByRole("button", { name: /hesap menüsü/ })
    await menu.click()
    await page.getByRole("menuitem", { name: "Çıkış yap" }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(menu).toBeHidden()
    await expect(page.getByRole("link", { name: "Giriş yap" }).first()).toBeVisible()
  })
})

test.describe.serial("iletişim ve admin", () => {
  let admin: TestUser
  let applicant: TestUser

  test.beforeAll(async () => {
    admin = await createUser({ name: "Admin Kutusu", admin: true })
    applicant = await createUser({ name: "Ayşe Barınakçı" })
  })

  test("iletişim formu → admin kutusu", async ({ page, browser }) => {
    const name = `İletişim Deneme ${uid()}`
    await page.goto("/iletisim", { waitUntil: "networkidle" })
    await page.getByLabel(/Ad soyad/).fill(name)
    await page.getByLabel(/E-posta/).fill("ziyaretci-e2e@example.com")
    await page.getByLabel(/Mesajınız/).fill("Merhaba, kurumsal üyelik için gereken bilgileri öğrenmek istiyorum.")
    await page.getByLabel(/KVKK Aydınlatma Metni/).check()
    await page.getByRole("button", { name: "Gönder" }).click()
    await expect(page.getByText("Mesajınız bize ulaştı")).toBeVisible()

    const adminCtx = await browser.newContext()
    await signIn(adminCtx, admin)
    const a = await adminCtx.newPage()
    await a.goto("/admin/iletisim")
    await a.getByRole("link", { name: new RegExp(name) }).click()
    await expect(a.getByRole("heading", { level: 2, name })).toBeVisible()
    await expect(a.locator("article")).toContainText("Okundu")
    await adminCtx.close()
  })

  test("kurum başvurusu → admin onayı → kurum hesabı", async ({ page, browser }) => {
    const orgName = `Patiler Barınağı ${uid()}`
    await signIn(page.context(), applicant)
    await page.goto("/hesabim/kurumsal-basvuru?tur=barinak", { waitUntil: "networkidle" })
    await expect(page.getByRole("heading", { level: 1, name: "Kurumsal başvuru" })).toBeVisible()
    await page.getByRole("button", { name: "Sahiplendirme" }).click()
    await page.getByLabel("Kurum adı").fill(orgName)
    await page.getByLabel("Vergi numarası").fill("35-999-002")
    await page.getByLabel("Kurum telefonu").fill("0232 555 12 34")
    await page.getByLabel("Kurum e-postası").fill("barinak-e2e@example.com")
    await page.getByLabel("Şehir").selectOption({ label: "İzmir" })
    await expect(page.getByLabel("İlçe").locator("option", { hasText: "Bornova" })).toHaveCount(1)
    await page.getByLabel("İlçe").selectOption({ label: "Bornova" })
    await page.getByLabel("Açık adres").fill("Kazımdirik Mah. 100. Sok. No: 1")
    await page.getByRole("checkbox", { name: /Bilgilerin doğru olduğunu/ }).check({ force: true })
    await page.getByRole("checkbox", { name: /Kurumsal Üyelik Şartları/ }).check({ force: true })
    await page.getByRole("button", { name: "Başvuruyu gönder" }).click()
    await expect(page.getByRole("heading", { name: "Başvurunuz inceleniyor" })).toBeVisible()

    const adminCtx = await browser.newContext()
    await signIn(adminCtx, admin)
    const a = await adminCtx.newPage()
    await a.goto("/admin/kurum-basvurulari")
    await a.locator("section[aria-labelledby=apps-title]").getByRole("link", { name: orgName }).click()
    await a.getByRole("button", { name: "Onayla" }).click()
    await a.getByRole("dialog", { name: "Başvuru onaylansın mı?" }).getByRole("button", { name: "Onayla" }).click()
    // Karar kalıcı olarak ayrıntıda görünür (kısa bildirim sayfa yenilenince kaybolabilir).
    await expect(a.locator("section[aria-labelledby=app-result]")).toContainText("onaylandı")
    await adminCtx.close()

    const me = await (await Api.signIn(applicant.email)).ok<{ role: string }>("GET", "/me")
    expect(me.role).toBe("shelter")
  })

  test("admin dashboard ve raporlar", async ({ page }) => {
    await signIn(page.context(), admin)
    await page.goto("/admin")
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible()
    await expect(page.locator("section[aria-labelledby=trend-title] .recharts-line")).toHaveCount(2)
    await page.goto("/admin/raporlar")
    await expect(page.getByRole("heading", { level: 1, name: "Raporlar" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "İlan türüne göre" })).toBeVisible()
    const csv = await page.getByRole("link", { name: "İlan listesi (CSV)" }).getAttribute("href")
    const res = await page.request.get(csv ?? "")
    expect(res.status()).toBe(200)
    expect(await res.text()).toContain("İlan no;Başlık")
  })

  test("admin olmayan admin paneline giremez", async ({ page }) => {
    await signIn(page.context(), applicant)
    await page.goto("/admin")
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toHaveCount(0)
  })
})
