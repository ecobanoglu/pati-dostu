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
  test("kendiliğinden oynar, sürekli döner, tıklayınca ve klavyeyle durur", async ({ page }) => {
    const requested = page.waitForRequest((request) => request.url().endsWith("/hero/home-journey-v3.mp4"))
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
    const paused = () => page.locator("video").evaluate((video: HTMLVideoElement) => video.paused)
    const pause = page.getByRole("button", { name: "Animasyonu duraklat" })
    const play = page.getByRole("button", { name: "Animasyonu oynat" })
    await expect.poll(paused).toBe(false)
    await seek(page, 4.5)
    await expect(page.getByText("İlanımı oluştur", { exact: true })).toBeVisible()

    // Sonuna gelince baştan sürer.
    await seek(page, 33.8)
    await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime)).toBeLessThan(10)
    expect(await paused()).toBe(false)

    // Videoya tıklamak durdurur; ekrandan çıkıp dönünce kendiliğinden başlamaz.
    await page.locator("video").click({ position: { x: 60, y: 300 } })
    await expect.poll(paused).toBe(true)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(400)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(400)
    expect(await paused()).toBe(true)

    // Düğme yalnız klavyeyle gelince görünür.
    await expect(play).toHaveCSS("opacity", "0")
    await page.getByRole("link", { name: "Ankara sahiplendirme" }).focus()
    await page.keyboard.press("Tab")
    await expect(play).toBeFocused()
    await expect(play).toHaveCSS("opacity", "1")
    expect((await play.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    await page.keyboard.press("Enter")
    await expect(pause).toBeFocused()
    await expect.poll(paused).toBe(false)

    // Oynarken ekrandan çıkınca durur, dönünce sürer.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect.poll(paused).toBe(true)
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(paused).toBe(false)
  })

  test("hareketi azalt açıkken yalnız son kare; istenirse oynatılır", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    const files = trackHeroFiles(page)
    await page.goto("/")
    const play = page.getByRole("button", { name: "Animasyonu oynat" })
    await expect(page.getByText("Yuvasını buldu!", { exact: true })).toBeVisible()
    await page.waitForTimeout(1500)
    expect(files).toEqual(["home-journey-v3-end.webp"])
    await play.focus()
    await page.keyboard.press("Enter")
    await expect.poll(() => files).toContain("home-journey-v3.mp4")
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
