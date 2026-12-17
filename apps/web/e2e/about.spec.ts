import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

import { hasNoHorizontalOverflow } from "./support"

/** Hakkımızda › "Nasıl çalışır?": masaüstünde adım seçilir, mobilde her adım kendi sahnesiyle görünür. */
test.describe("hakkımızda adımları", () => {
  test("masaüstünde seçilen adımın sahnesi gösterilir (fare ve klavye)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/hakkimizda")
    const steps = page.getByRole("region", { name: "Nasıl çalışır?" })
    const scene = (name: RegExp) => steps.getByRole("img", { name })
    await expect(steps.getByRole("button", { name: "İlan ver" })).toHaveAttribute("aria-pressed", "true")
    await expect(scene(/fotoğrafını çekiyor/)).toBeVisible()

    await steps.getByRole("button", { name: "Mesajlaş" }).click()
    await expect(scene(/el sallayan/)).toBeVisible()
    await expect(scene(/fotoğrafını çekiyor/)).toHaveCount(0)

    await page.keyboard.press("Tab")
    await page.keyboard.press("Enter")
    await expect(steps.getByRole("button", { name: "Yuva" })).toHaveAttribute("aria-pressed", "true")
    await expect(scene(/yeni evlerinin önünde/)).toBeVisible()
  })

  for (const width of [1440, 390]) {
    test(`${width} px: taşma ve erişilebilirlik ihlali yok`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto("/hakkimizda")
      await expect(page.getByRole("button", { name: "İlan ver" })).toHaveCount(width > 1000 ? 1 : 0)
      expect(await hasNoHorizontalOverflow(page)).toBe(true)
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .include("main")
        .analyze()
      expect(violations.map((v) => v.id)).toEqual([])
    })
  }
})
