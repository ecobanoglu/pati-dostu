import { expect, test } from "@playwright/test"

import { Api, API_URL, assertMailpit, createUser, fixturePhoto, PASSWORD, signIn, uid, waitForMail } from "./support"

/**
 * Üyelik ve ilan döngüsü: arayüzden kayıt → e-postadaki bağlantıyla doğrulama (Mailpit) → ilan ver (fotoğraf
 * yükleme, içerik filtresi) → admin onayı (İlan onayı) → ilan listede ve detayda → başka üye favoriye ekler → sahibi
 * "Sahiplendirildi" işaretler → favorileyene bildirim.
 */
test("kayıt, ilan ver, onay, favori ve sahiplendirme", async ({ page, browser }) => {
  test.setTimeout(240_000)
  await assertMailpit()
  const email = `e2e-kayit-${uid()}@example.com`
  const title = `Pamuk ${uid()} – 2 aylık beyaz yavru`
  const admin = await createUser({ name: "Admin Onaylayan", admin: true })
  const fan = await createUser({ name: "Favori Seven" })

  await test.step("kayıt ve e-posta doğrulama", async () => {
    await page.goto("/kayit", { waitUntil: "networkidle" })
    await page.fill("#name", "Zeynep Kayıtlı")
    await page.fill("#email", email)
    await page.fill("#password", PASSWORD)
    await page.check("#acceptTerms")
    await page.getByRole("button", { name: "Kayıt ol" }).last().click()
    await page.waitForURL(/\/e-posta-dogrula\?email=/)
    await expect(page.getByText(email)).toBeVisible()

    const mail = await waitForMail(email, /doğrula/i)
    const link = mail.text.match(/https?:\/\/\S+verify-email\S+/)?.[0]
    expect(link, "e-postada doğrulama bağlantısı").toBeTruthy()
    await page.goto(link!)
    // Doğrulamadan sonra oturum açılır: Hesabım açılabilir.
    await page.goto("/hesabim")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await expect(page).toHaveURL(/\/hesabim$/)
  })

  let listingNo = ""
  await test.step("ilan ver (fotoğraf + içerik filtresi)", async () => {
    await page.goto("/ilan-ver", { waitUntil: "networkidle" })
    await expect(page.getByRole("heading", { name: "İlan ver", level: 1 })).toBeVisible()
    await page.fill("#title", title)
    await page.selectOption("#speciesId", { label: "Kedi" })
    await page.selectOption("#ageGroup", "puppy")
    await page.selectOption("#gender", "female")
    await page.selectOption("#size", "small")
    // Tür seçimi ırk listesini yüklerken form yeniden çizilir; şehir seçimi tutana ve ilçeler gelene kadar yinelenir.
    await expect(async () => {
      await page.selectOption("#cityId", { label: "İzmir" })
      await expect(page.locator("#districtId option", { hasText: "Bornova" })).toHaveCount(1, { timeout: 3_000 })
    }).toPass({ timeout: 30_000 })
    await page.selectOption("#districtId", { label: "Bornova" })
    await page.setInputFiles('input[type="file"]', fixturePhoto)
    await expect(page.locator('img[src^="blob:"]')).toHaveCount(1, { timeout: 30_000 })
    await page.fill("#description", "Pamuk iki aylık, çok oyuncu. Detay için arayın: 0532 123 45 67")
    await page.check("#confirmNoFee")
    await page.check("#acceptTerms")
    await page.getByRole("button", { name: "Onaya gönder" }).click()
    // Açıklamadaki telefon içerik filtresine takılır; neden alanın altında yazar.
    await expect(page.locator("#description-error")).toContainText("Telefon numarası paylaşılamaz")
    await page.fill("#description", "Pamuk iki aylık, çok oyuncu ve insan seven bir yavru. Aşıları düzenli yapılıyor.")
    await page.getByRole("button", { name: "Onaya gönder" }).click()
    await expect(page.getByText("İlanınız onaya gönderildi")).toBeVisible({ timeout: 30_000 })
    listingNo = ((await page.locator("strong").filter({ hasText: "#" }).first().textContent()) ?? "").replace("#", "")
    expect(listingNo).toMatch(/^\d+$/)
  })

  await test.step("admin onaylar", async () => {
    const adminCtx = await browser.newContext()
    await signIn(adminCtx, admin)
    const a = await adminCtx.newPage()
    await a.goto(`/admin/ilan-onayi?ilan=${listingNo}`)
    await expect(a.getByRole("heading", { level: 2, name: title })).toBeVisible()
    await a.getByRole("button", { name: "Onayla ve yayınla" }).click()
    // Onaydan sonra ekran sıradaki ilana geçer (kısa bildirim kaçabilir): ilanın yayında olduğu API'den doğrulanır.
    await expect
      .poll(async () => (await fetch(`${API_URL}/api/v1/listings/${listingNo}?locale=tr`)).status, { timeout: 15_000 })
      .toBe(200)
    await adminCtx.close()
  })

  let detailPath = ""
  await test.step("ilan listede ve detayda", async () => {
    await expect(async () => {
      await page.goto("/ilanlar/kedi")
      await expect(page.getByRole("link", { name: title }).first()).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 90_000 })
    await page.getByRole("link", { name: title }).first().click()
    await page.waitForURL(new RegExp(`/ilan/.+-${listingNo}$`))
    detailPath = new URL(page.url()).pathname
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible()
  })

  await test.step("başka üye favoriye ekler", async () => {
    const fanCtx = await browser.newContext()
    await signIn(fanCtx, fan)
    const f = await fanCtx.newPage()
    await f.goto("/ilanlar/kedi")
    const heart = f.getByRole("button", { name: `Favorilere ekle: ${title}` })
    await heart.click()
    await expect(heart).toHaveAttribute("aria-pressed", "true")
    await f.goto("/hesabim/favoriler")
    await expect(f.getByText(title)).toBeVisible()
    await fanCtx.close()
  })

  await test.step("sahibi sahiplendirildi işaretler, favorileyene bildirim", async () => {
    await page.goto("/hesabim/ilanlarim")
    const row = page.locator("li", { hasText: title }).first()
    await row.getByRole("button", { name: "Sahiplendirildi olarak işaretle" }).click()
    await page.locator("dialog[open]").getByRole("button", { name: "Sahiplendirildi olarak işaretle" }).click()
    await expect(row.getByText("Sahiplendirildi").first()).toBeVisible()

    const fanApi = await Api.signIn(fan.email)
    const notes = await fanApi.ok<{ items: Array<{ type: string; payload: Record<string, unknown> }> }>(
      "GET",
      "/me/notifications"
    )
    expect(notes.items.some((n) => n.type === "favorite_closed" && n.payload.title === title)).toBe(true)
    // Yayından kalkan ilan herkese açık sayfada artık bulunamaz (yumuşak 404). Herkese açık ilan önbelleği en fazla
    // ~60 sn eski kalabilir (bilinen davranış), bu yüzden yeniden denenir.
    await page.context().clearCookies()
    await expect(async () => {
      await page.goto(detailPath)
      await expect(page.getByText("Bu sayfa yuvasını bulamadı")).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 120_000, intervals: [5_000] })
  })
})
