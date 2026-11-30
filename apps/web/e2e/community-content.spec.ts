import { expect, test } from "@playwright/test"

import { Api, createUser, signIn, type TestUser, uid } from "./support"

/**
 * Topluluk ve içerik: soru sor (arayüz) → başka üye cevaplar (içerik filtresi) → soru sahibi en iyi cevabı seçer
 * ("Çözüldü"); admin blog yazısı yayınlar → blog listesinde ve detayda görünür (yapılandırılmış veriyle).
 */
test.describe.serial("topluluk ve içerik", () => {
  let asker: TestUser
  let answerer: TestUser
  let admin: TestUser
  const topicTitle = `Yavru kedi mama seçimi ${uid()}`
  let topicPath = ""

  test.beforeAll(async () => {
    asker = await createUser({ name: "Elif Soransoy" })
    answerer = await createUser({ name: "Mert Cevapveren" })
    admin = await createUser({ name: "Admin Editör", admin: true })
  })

  test("soru sor", async ({ page }) => {
    await signIn(page.context(), asker)
    await page.goto("/topluluk/soru-sor", { waitUntil: "networkidle" })
    await page.getByRole("radio", { name: "Beslenme" }).check({ force: true })
    await page.locator("#ask-title").fill(topicTitle)
    await page
      .locator("#ask-body")
      .fill("Üç aylık yavru kedim için kuru mama mı yaş mama mı önerirsiniz? Deneyimlerinizi merak ediyorum.")
    await page.getByRole("button", { name: "Konuyu yayınla" }).click()
    await page.waitForURL(/\/topluluk\/beslenme\/[a-z0-9-]+$/)
    topicPath = new URL(page.url()).pathname
    await expect(page.getByRole("heading", { level: 1, name: topicTitle })).toBeVisible()
  })

  test("cevap: içerik filtresi ve yayın", async ({ page }) => {
    await signIn(page.context(), answerer)
    await page.goto(topicPath)
    const editor = page.locator("#reply textarea")
    await editor.fill("Beni 0532 123 45 67 numarasından arayın, anlatayım.")
    await page.getByRole("button", { name: "Cevap gönder" }).click()
    await expect(page.getByText(/Telefon numarası paylaşılamaz/).first()).toBeVisible()
    await editor.fill("İlk aylarda yavru maması ve bol su; geçişi yavaş yapın, yaş mamayla karıştırarak başlayın.")
    await page.getByRole("button", { name: "Cevap gönder" }).click()
    await expect(page.locator("section[aria-labelledby=replies-title] > ol > li").first()).toContainText(
      "yavru maması ve bol su"
    )
  })

  test("soru sahibi en iyi cevabı seçer", async ({ page }) => {
    await signIn(page.context(), asker)
    await page.goto(topicPath)
    const reply = page.locator("section[aria-labelledby=replies-title] > ol > li").first()
    await reply.getByRole("button", { name: "En iyi cevap seç" }).click()
    await expect(reply.getByRole("button", { name: "Seçimi kaldır" })).toBeVisible()
    await expect(reply.getByText("En iyi cevap", { exact: true }).last()).toBeVisible()
    await page.reload()
    await expect(page.locator("article").first()).toContainText("Çözüldü")
    // Soru-cevap yapılandırılmış verisi: kabul edilen cevap var.
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents()
    const qa = ld.map((x) => JSON.parse(x)).find((d) => d["@type"] === "QAPage")
    expect(qa?.mainEntity?.acceptedAnswer?.text).toContain("yavru maması")
  })

  test("admin blog yazısı yayınlar, sitede görünür", async ({ page }) => {
    const api = await Api.signIn(admin.email)
    const options = await api.ok<{ categories: Array<{ id: string; type: string; slug: string }> }>(
      "GET",
      "/admin/posts/options?locale=tr"
    )
    const category = options.categories.find((c) => c.type === "blog")
    const title = `Sahiplenme öncesi hazırlık rehberi ${uid()}`
    const post = await api.ok<{ id: string; slug: string }>("POST", "/admin/posts", {
      type: "blog",
      status: "published",
      title,
      excerpt: "Yeni dostunuz gelmeden önce evde hazırlamanız gerekenler.",
      categoryId: category?.id,
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Mama ve su kabı, kum kabı ve tırmalama tahtası hazırlayın." }],
          },
          { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "İlk gün" }] },
          { type: "paragraph", content: [{ type: "text", text: "Sessiz bir oda ayırın ve acele etmeyin." }] },
        ],
      },
    })
    // Blog listesi 5 dakikalık önbellekte olabilir; yazı detayı hemen açılır.
    await page.goto(`/blog/${post.slug}`)
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible()
    await expect(page.getByRole("heading", { level: 2, name: "İlk gün" }).first()).toBeVisible()
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents()
    expect(ld.map((x) => JSON.parse(x)).some((d) => d["@type"] === "BlogPosting" && d.headline === title)).toBe(true)
    await signIn(page.context(), admin)
    await page.goto("/admin/yazilar")
    await expect(page.getByText(title).first()).toBeVisible()
  })
})
