// GEÇİCİ ölçüm dosyası (commit edilmez): hidrasyon denemesi + Lighthouse.
import { writeFileSync } from "node:fs"
import { createRequire } from "node:module"

import { expect, test } from "@playwright/test"

import { Api, createListing, createUser, signIn } from "./support"

const LH = "C:/Users/KULLAN~1/AppData/Local/Temp/claude/3f47309cd2d20b28/ae61baea-9392-4c4c-8d6e-04ebfe1e6e43/scratchpad/lh/"
const req = createRequire(LH + "x.js")

let listingPath = ""

test.beforeAll(async () => {
  test.setTimeout(300_000)
  const owner = await createUser({ name: "Perf Sahibi" })
  const admin = await createUser({ name: "Perf Admin", admin: true })
  const ownerApi = await Api.signIn(owner.email)
  const approver = await Api.signIn(admin.email)
  for (let i = 0; i < 6; i++) {
    const l = await createListing(ownerApi, { approver })
    listingPath = l.path
  }
})

for (const [path, label] of [
  ["/kayit", "Ad soyad"],
  ["/giris", "E-posta"],
  ["/iletisim", "Ad soyad"],
] as const) {
  test(`hidrasyon ${path}`, async ({ page }) => {
    await page.route("**/_next/static/chunks/**", async (route) => {
      await new Promise((r) => setTimeout(r, 3000))
      await route.continue()
    })
    await page.goto(path, { waitUntil: "domcontentloaded" })
    const field = page.getByLabel(label, { exact: false }).first()
    await field.evaluate((el) => el.setAttribute("data-mark", "1"))
    await field.fill("Önceden Yazılan")
    await page.waitForLoadState("networkidle")
    await page.waitForTimeout(1000)
    const value = await field.inputValue()
    const same = await page.locator("[data-mark]").count()
    console.log(`HIDRASYON ${path}: "${value}" aynı-düğüm=${same}`)
    expect(value).toBe("Önceden Yazılan")
  })
}

test("iletişim üyede ad + e-posta dolu", async ({ page }) => {
  const u = await createUser({ name: "Dolu Form" })
  await signIn(page.context(), { email: u.email })
  await page.goto("/iletisim")
  await expect(page.getByLabel("Ad soyad", { exact: false }).first()).toHaveValue("Dolu Form")
  await expect(page.getByLabel("E-posta", { exact: false }).first()).toHaveValue(u.email)
})

test("lighthouse", async () => {
  test.setTimeout(1_800_000)
  const { default: lighthouse } = await import(LH + "node_modules/lighthouse/core/index.js")
  const chromeLauncher = req("chrome-launcher")
  const pages = ["/", "/ilanlar", listingPath, "/topluluk", "/blog", "/iletisim", "/kayit"]
  const rows: string[] = []
  for (const formFactor of ["mobile", "desktop"] as const) {
    for (const p of pages) {
      const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new"] })
      try {
        const config =
          formFactor === "desktop"
            ? (await import(LH + "node_modules/lighthouse/core/config/desktop-config.js")).default
            : undefined
        const r = await lighthouse(
          `http://localhost:3010${p}`,
          { port: chrome.port, output: "json", logLevel: "error", locale: "tr" },
          config
        )
        const lhr = r.lhr
        const c = lhr.categories
        const a = lhr.audits
        const s = (k: string) => Math.round((c[k]?.score ?? 0) * 100)
        const fails = Object.values(lhr.audits as Record<string, { id: string; score: number | null; scoreDisplayMode: string }>)
          .filter((x) => x.score !== null && x.score < 0.9 && ["binary", "numeric", "metricSavings"].includes(x.scoreDisplayMode))
          .map((x) => x.id)
        rows.push(
          `${formFactor}\t${p}\tperf ${s("performance")}\ta11y ${s("accessibility")}\tbp ${s("best-practices")}\tseo ${s("seo")}\tLCP ${a["largest-contentful-paint"].displayValue}\tTBT ${a["total-blocking-time"].displayValue}\tCLS ${a["cumulative-layout-shift"].displayValue}\tFCP ${a["first-contentful-paint"].displayValue}\t| ${fails.join(",")}`
        )
        writeFileSync(`${LH}lhr-${formFactor}-${p.replace(/\W+/g, "_") || "home"}.json`, JSON.stringify(lhr))
      } finally {
        await chrome.kill()
      }
    }
  }
  writeFileSync(LH + "summary.tsv", rows.join("\n"))
  console.log(rows.join("\n"))
})
