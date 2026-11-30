import { expect, test } from "@playwright/test"

import { Api, createListing, createUser, signIn, type TestUser } from "./support"

type Notification = { type: string; payload: Record<string, unknown> }

/**
 * Etkileşim: site içi mesajlaşma (iki üye, okundu), ilan yorumu (sahibine bildirim, içerik filtresi), şikayet →
 * admin sonuçlandırır (ilan sahibi uyarılır) → şikayet edene sonuç bildirimi.
 */
test.describe.serial("etkileşim", () => {
  let owner: TestUser
  let visitor: TestUser
  let admin: TestUser
  let listing: Awaited<ReturnType<typeof createListing>>

  test.beforeAll(async () => {
    owner = await createUser({ name: "Selin İlansahibi" })
    visitor = await createUser({ name: "Kaan Ziyaretçi" })
    admin = await createUser({ name: "Admin Şikayet", admin: true })
    listing = await createListing(await Api.signIn(owner.email), { approver: await Api.signIn(admin.email) })
  })

  test("mesajlaşma: ilk mesaj, yanıt ve okundu", async ({ page, browser }) => {
    await signIn(page.context(), visitor)
    await page.goto(listing.path)
    await page.getByRole("link", { name: "Mesaj gönder" }).first().click()
    await page.waitForURL(/\/hesabim\/mesajlar\?(ilan|c)=/)
    await page.getByRole("textbox", { name: "Mesajınız" }).fill("Merhaba, ilan hâlâ güncel mi?")
    await page.keyboard.press("Enter")
    await expect(page.getByRole("log").getByText("Merhaba, ilan hâlâ güncel mi?")).toBeVisible()

    const ownerCtx = await browser.newContext()
    await signIn(ownerCtx, owner)
    const o = await ownerCtx.newPage()
    await o.goto("/hesabim/mesajlar")
    await o.getByRole("list", { name: "Konuşmalar" }).locator("li a").first().click()
    await expect(o.getByRole("log").getByText("Merhaba, ilan hâlâ güncel mi?")).toBeVisible()
    await o.getByRole("textbox", { name: "Mesajınız" }).fill("Evet, hâlâ yuva arıyor.")
    await o.keyboard.press("Enter")
    await expect(o.getByRole("log").getByText("Evet, hâlâ yuva arıyor.")).toBeVisible()
    await ownerCtx.close()

    // Açık konuşma birkaç saniyede bir yenilenir: yanıt ziyaretçiye gelir.
    await expect(page.getByRole("log").getByText("Evet, hâlâ yuva arıyor.")).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole("log").getByText("Okundu")).toBeVisible({ timeout: 20_000 })
  })

  test("yorum: içerik filtresi, yayın ve sahibine bildirim", async ({ page }) => {
    await signIn(page.context(), visitor)
    await page.goto(`${listing.path}#comments`)
    const section = page.locator("section#comments")
    const box = section.getByLabel("Yorum yaz")
    await box.fill("Detay için 0532 123 45 67 numarasını arayın")
    await section.getByRole("button", { name: "Gönder" }).click()
    await expect(section.getByText(/Telefon numarası paylaşılamaz/)).toBeVisible()
    await expect(box).toHaveAttribute("aria-invalid", "true")

    await box.fill("Kum kabı ve mama kabı ile birlikte mi veriliyor?")
    await section.getByRole("button", { name: "Gönder" }).click()
    await expect(section.locator("#comments-list > li").first()).toContainText("Kum kabı ve mama kabı")

    const notes = await (await Api.signIn(owner.email)).ok<{ items: Notification[] }>("GET", "/me/notifications")
    expect(notes.items.some((n) => n.type === "listing_comment")).toBe(true)
  })

  test("şikayet → admin sonuçlandırır → bildirimler", async ({ page, browser }) => {
    await signIn(page.context(), visitor)
    await page.goto(listing.path)
    await page.getByRole("button", { name: "İlanı şikayet et" }).first().click()
    const dialog = page.locator("dialog[open]")
    await dialog.getByRole("radio", { name: "Sahte veya yanıltıcı" }).check()
    await dialog.getByRole("button", { name: "Şikayet et" }).click()
    await expect(dialog.getByText("Teşekkürler, şikayetiniz alındı")).toBeVisible()

    const adminCtx = await browser.newContext()
    await signIn(adminCtx, admin)
    const a = await adminCtx.newPage()
    await a.goto("/admin/sikayetler")
    await expect(a.locator("#case-title")).toContainText(listing.title)
    await a.getByLabel("Kullanıcıyı uyar (e-posta + bildirim)").check()
    await a.getByLabel("İç not (yalnız adminler görür)").fill("Uçtan uca test: ilan sahibi uyarıldı.")
    await a.getByRole("button", { name: "Seçili işlemleri uygula" }).click()
    await expect(a.getByText(/Açık şikayet yok|Görüntülenecek şikayet yok/).first()).toBeVisible()
    await adminCtx.close()

    const ownerNotes = await (await Api.signIn(owner.email)).ok<{ items: Notification[] }>("GET", "/me/notifications")
    expect(ownerNotes.items.some((n) => n.type === "user_warned")).toBe(true)
    const visitorNotes = await (
      await Api.signIn(visitor.email)
    ).ok<{ items: Notification[] }>("GET", "/me/notifications")
    expect(visitorNotes.items.some((n) => n.type === "report_resolved")).toBe(true)
  })
})
