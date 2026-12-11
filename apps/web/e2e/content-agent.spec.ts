import { expect, test } from "@playwright/test"

import { API_URL, createUser, hasNoHorizontalOverflow, signIn, uid } from "./support"

/** playwright.config.ts › API ortamındaki `CONTENT_AGENT_TOKEN` ile aynı. */
const TOKEN = "e2e-icerik-ajani-anahtari-0123456789"

type Photo = { file: string; previewUrl: string; license: string }

/** İçerik ajanı olarak istek (oturum yok, yalnız anahtar). */
async function agent<T>(method: string, path: string, body?: unknown, token = TOKEN) {
  const res = await fetch(`${API_URL}/api/v1/content-agent${path}`, {
    method,
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, body: (await res.json()) as T }
}

/** İstenen kelime sayısında paragraf. */
const paragraph = (words: number) => ({
  type: "paragraph",
  content: [{ type: "text", text: Array.from({ length: words }, () => "kedi").join(" ") }],
})

/** Geçerli bir blog taslağı. */
const draft = (title: string, extra: object = {}) => ({
  type: "blog",
  title,
  excerpt: "Evde yapabileceğiniz basit hazırlıklarla yeni dostunuzu rahat ettirin.",
  category: "bakim",
  tags: ["kedi", "bakım"],
  content: {
    type: "doc",
    content: [
      paragraph(200),
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Hazırlık" }] },
      paragraph(200),
    ],
  },
  ...extra,
})

test("içerik ajanı taslak gönderir, admin yayınlar ve yazarı olur", async ({ page, context }) => {
  const publisher = await createUser({ name: `Yayınlayan ${uid()}`, admin: true })
  const title = `${uid()} tüy bakımı ${uid()}`

  await test.step("anahtar olmadan kapalı; anahtar başka uç açmaz", async () => {
    expect((await agent("GET", "/context", undefined, "yanlis")).status).toBe(401)
    const other = await fetch(`${API_URL}/api/v1/admin/posts`, { headers: { authorization: `Bearer ${TOKEN}` } })
    expect(other.status).toBe(401)
  })

  await test.step("eksik taslak nedeniyle birlikte reddedilir", async () => {
    const short = await agent("POST", "/drafts", draft(title, { content: { type: "doc", content: [paragraph(20)] } }))
    expect(short.status).toBe(400)
    expect(JSON.stringify(short.body)).toContain("en az 350 kelime")
    const news = await agent("POST", "/drafts", draft(title, { type: "news", category: "haber" }))
    expect(news.status).toBe(400)
    expect(JSON.stringify(news.body)).toContain("haberde zorunlu")
    expect((await agent("POST", "/drafts", draft(title, { category: "yok" }))).status).toBe(400)
  })

  // Gerçek Wikimedia Commons araması ağ ister: yalnız E2E_COMMONS=1 ile.
  let coverFile: string | undefined
  if (process.env.E2E_COMMONS) {
    const photos = await agent<{ items: Photo[] }>("GET", "/photos?q=cat%20grooming")
    expect(photos.status).toBe(200)
    expect(photos.body.items.length).toBeGreaterThan(0)
    coverFile = photos.body.items[0]!.file
  }

  let id = ""
  let slug = ""
  await test.step("taslak kaydedilir, yayınlanmaz; aynı konu ikinci kez alınmaz", async () => {
    const saved = await agent<{ id: string; slug: string }>("POST", "/drafts", draft(title, { coverFile }))
    expect(saved.status, JSON.stringify(saved.body)).toBe(201)
    ;({ id, slug } = saved.body)
    expect((await fetch(`${API_URL}/api/v1/posts/${slug}?locale=tr`)).status).toBe(404)
    expect((await agent("POST", "/drafts", draft(title))).status).toBe(409)
    const ctx = await agent<{ pendingDrafts: number; recent: Array<{ title: string; status: string }> }>(
      "GET",
      "/context"
    )
    expect(ctx.status).toBe(200)
    expect(ctx.body.pendingDrafts).toBeGreaterThan(0)
    expect(ctx.body.recent.find((r) => r.title === title)?.status).toBe("draft")
  })

  await test.step("admin menüde rozeti görür, taslağı yayınlar", async () => {
    await signIn(context, publisher)
    await page.goto("/admin/yazilar?tur=blog")
    const row = page.locator("tr", { hasText: title })
    await expect(row.getByText("Otomatik taslak")).toBeVisible()
    await expect(page.getByRole("link", { name: /^Blog [0-9]+ bekliyor/ })).toBeVisible()
    await row.getByRole("link", { name: title, exact: true }).click()
    await page.waitForURL(new RegExp(id))
    if (coverFile) await expect(page.getByText("Wikimedia Commons")).toBeVisible()
    await page.locator("#post-status").selectOption("published")
    await page.getByRole("button", { name: "Yayınla", exact: true }).first().click()
    await expect
      .poll(async () => (await fetch(`${API_URL}/api/v1/posts/${slug}?locale=tr`)).status, { timeout: 15_000 })
      .toBe(200)
  })

  await test.step("yazıda yayınlayan admin'in adı ve fotoğrafın kaynağı görünür", async () => {
    await page.goto(`/blog/${slug}`)
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible()
    await expect(page.getByText(publisher.name).first()).toBeVisible()
    if (coverFile) {
      await expect(page.getByRole("link", { name: /^Fotoğraf: .+ Wikimedia Commons/ })).toBeVisible()
      await page.screenshot({ path: test.info().outputPath("masaustu.png") })
    }
    await page.setViewportSize({ width: 390, height: 844 })
    expect(await hasNoHorizontalOverflow(page)).toBe(true)
  })
})
