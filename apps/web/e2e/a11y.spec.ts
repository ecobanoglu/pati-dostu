import AxeBuilder from "@axe-core/playwright"
import { expect, type Page, test } from "@playwright/test"

import { Api, createListing, createUser, signIn } from "./support"

/** WCAG 2.1 A + AA kuralları (CLAUDE.md › Erişilebilirlik zorunlu). */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]
const VIEWPORTS = [
  { name: "masaüstü", width: 1440, height: 1000 },
  { name: "mobil", width: 390, height: 844 },
]

/** Sayfayı tarar; ciddi ve kritik ihlalleri "kural (etki) — öğeler" olarak döndürür. */
async function scan(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page })
    .withTags(TAGS)
    // Next geliştirme / rota duyurucusu gibi araç öğeleri taranmaz.
    .exclude("nextjs-portal")
    .analyze()
  return result.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map(
      (v) =>
        `${v.id} (${v.impact}): ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(" "))
          .join(" | ")}`
    )
}

/** Bir sayfayı her iki görünümde tarar; tüm ihlaller tek listede. */
async function scanBoth(page: Page, path: string): Promise<string[]> {
  const problems: string[] = []
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    // Giriş yapılmış sayfalar okunmamış sayılarını düzenli yokladığı için "networkidle" geç dolar: yüklenme + başlık yeter.
    await page.goto(path, { waitUntil: "load" })
    // Bazı sayfalarda bir h1 yalnız masaüstünde, diğeri yalnız mobilde görünür: görünür olanı bekle.
    await page.locator("h1:visible").first().waitFor()
    await page.waitForTimeout(500)
    for (const v of await scan(page)) problems.push(`${vp.name} ${path} → ${v}`)
  }
  return problems
}

const PUBLIC = [
  "/",
  "/ilanlar",
  "/kedi-sahiplendirme",
  "{ilan}",
  "/topluluk",
  "/blog",
  "/haberler",
  "/hakkimizda",
  "/sss",
  "/iletisim",
  "/yasal/kvkk",
  "/veterinerler",
  "/giris",
  "/kayit",
  "/olmayan-sayfa",
]
const MEMBER = [
  "/hesabim",
  "/hesabim/ilanlarim",
  "/hesabim/mesajlar",
  "/hesabim/favoriler",
  "/hesabim/bildirimler",
  "/hesabim/ayarlar",
  "/ilan-ver",
  "/topluluk/soru-sor",
  "/hesabim/kurumsal-basvuru",
]
const ADMIN = [
  "/admin",
  "/admin/ilan-onayi",
  "/admin/ilanlar",
  "/admin/kullanicilar",
  "/admin/kurum-basvurulari",
  "/admin/topluluk",
  "/admin/sikayetler",
  "/admin/iletisim",
  "/admin/yazilar",
  "/admin/sozluk",
  "/admin/raporlar",
]

/**
 * Erişilebilirlik taraması (axe-core, WCAG 2.1 AA): herkese açık, üye ve admin sayfaları masaüstü ve mobilde. Ciddi /
 * kritik ihlal olmamalı; rapor hangi sayfada hangi kuralın hangi öğede bozulduğunu listeler.
 */
test.describe("erişilebilirlik", () => {
  let listingPath = ""
  let userEmail = ""
  let adminEmail = ""

  test.beforeAll(async () => {
    const owner = await createUser({ name: "Erişim Sahibi" })
    const admin = await createUser({ name: "Erişim Admin", admin: true })
    userEmail = owner.email
    adminEmail = admin.email
    const listing = await createListing(await Api.signIn(owner.email), { approver: await Api.signIn(admin.email) })
    listingPath = listing.path
  })

  for (const path of PUBLIC) {
    test(`herkese açık ${path}`, async ({ page }) => {
      const problems = await scanBoth(page, path === "{ilan}" ? listingPath : path)
      expect(problems, problems.join("\n")).toEqual([])
    })
  }

  for (const path of MEMBER) {
    test(`üye ${path}`, async ({ page }) => {
      await signIn(page.context(), { email: userEmail })
      const problems = await scanBoth(page, path)
      expect(problems, problems.join("\n")).toEqual([])
    })
  }

  for (const path of ADMIN) {
    test(`admin ${path}`, async ({ page }) => {
      await signIn(page.context(), { email: adminEmail })
      const problems = await scanBoth(page, path)
      expect(problems, problems.join("\n")).toEqual([])
    })
  }
})
