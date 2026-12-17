import { expect, test, type Page } from "@playwright/test"

import { hasNoHorizontalOverflow } from "./support"

/** Sayfanın istediği hero dosyalarını toplar. */
function trackHeroFiles(page: Page): string[] {
  const files: string[] = []
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname
    if (path.startsWith("/hero/")) files.push(path.split("/").pop() ?? "")
  })
  return files
}

/** Videoyu verilen saniyeye sarar. */
async function seek(page: Page, seconds: number) {
  await page.locator("video").evaluate((video: HTMLVideoElement, time) => {
    video.currentTime = time
  }, seconds)
}

test.describe("anasayfa hero videosu", () => {
  test("kendiliğinden oynar, duraklatılır, biter ve yeniden oynatılır", async ({ page }) => {
    const requested = page.waitForRequest((request) => request.url().endsWith("/hero/home-journey-v1.mp4"))
    await page.goto("/")
    await requested
    // Playwright'ın Chromium'unda (CI) H.264 yok; orada yalnız kapak görseli ve hatasız düşüş denenir.
    const canPlay = await page.evaluate(
      () => document.createElement("video").canPlayType('video/mp4; codecs="avc1.64001f"') !== ""
    )
    if (!canPlay) {
      await expect(page.getByRole("button", { name: "Animasyonu oynat" })).toBeHidden()
      await expect(page.locator("video")).toHaveCount(0)
      return
    }
    const pause = page.getByRole("button", { name: "Animasyonu duraklat" })
    await expect(pause).toBeVisible()
    await seek(page, 4.5)
    await expect(page.getByText("İlanını oluştur", { exact: true })).toBeVisible()

    // Duraklatılan video, ekrandan çıkıp dönünce kendiliğinden başlamaz.
    await pause.click()
    const play = page.getByRole("button", { name: "Animasyonu oynat" })
    await expect(play).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(400)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(400)
    await expect(play).toBeVisible()

    await play.click()
    await expect(pause).toBeVisible()
    // Oynarken ekrandan çıkınca durur, dönünce sürer.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(pause).toBeVisible()

    await seek(page, 33.8)
    const replay = page.getByRole("button", { name: "Animasyonu tekrar oynat" })
    await expect(replay).toBeVisible()
    await expect(page.getByText("Yuvasını buldu!", { exact: true })).toBeVisible()
    await replay.click()
    await expect(pause).toBeVisible()
  })

  test("hareketi azalt açıkken yalnız son kare; istenirse oynatılır", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    const files = trackHeroFiles(page)
    await page.goto("/")
    const play = page.getByRole("button", { name: "Animasyonu oynat" })
    await expect(play).toBeVisible()
    await expect(page.getByText("Yuvasını buldu!", { exact: true })).toBeVisible()
    await page.waitForTimeout(1500)
    expect(files).toEqual(["home-journey-v1-end.webp"])
    await play.click()
    await expect.poll(() => files).toContain("home-journey-v1.mp4")
  })

  test("mobilde görünmez ve hiçbir dosyası inmez", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const files = trackHeroFiles(page)
    await page.goto("/")
    await page.waitForLoadState("load")
    await page.waitForTimeout(1500)
    expect(files).toEqual([])
    expect(await hasNoHorizontalOverflow(page)).toBe(true)
  })
})
