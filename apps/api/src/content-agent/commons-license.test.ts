import { describe, expect, it } from "vitest"

import { type ImageInfo, isUsablePhoto, photoCredit } from "./commons-license.js"

/** Geçerli bir fotoğraf bilgisi; istenen alanlar değiştirilir. */
const info = (license: string, extra: Partial<ImageInfo> = {}): ImageInfo => ({
  thumburl: "https://upload.wikimedia.org/x.jpg",
  width: 3000,
  height: 2000,
  mime: "image/jpeg",
  descriptionurl: "https://commons.wikimedia.org/wiki/File:Cat.jpg",
  extmetadata: {
    LicenseShortName: { value: license },
    LicenseUrl: { value: "//creativecommons.org/licenses/by-sa/4.0" },
    Artist: { value: '<a href="//x">Ali &amp; Veli</a>' },
  },
  ...extra,
})

describe("isUsablePhoto", () => {
  it.each(["CC0", "CC BY 2.0", "CC BY-SA 4.0", "Public domain"])("serbest lisansı kabul eder: %s", (l) =>
    expect(isUsablePhoto("Cat.jpg", info(l))).toBe(true)
  )
  it.each(["CC BY-NC 2.0", "CC BY-ND 4.0", "CC BY-NC-SA 4.0", "Fair use", ""])("diğerlerini reddeder: %s", (l) =>
    expect(isUsablePhoto("Cat.jpg", info(l))).toBe(false)
  )
  it("küçük, dikey ve çizim olanları reddeder", () => {
    expect(isUsablePhoto("Cat.jpg", info("CC0", { width: 800, height: 500 }))).toBe(false)
    expect(isUsablePhoto("Cat.jpg", info("CC0", { width: 2000, height: 3000 }))).toBe(false)
    expect(isUsablePhoto("Cat painting.jpg", info("CC0"))).toBe(false)
  })
})

describe("photoCredit", () => {
  it("yazarı düz metne, lisans adresini tam adrese çevirir", () => {
    expect(photoCredit("Cat.jpg", info("CC BY-SA 4.0"))).toEqual({
      file: "Cat.jpg",
      author: "Ali & Veli",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Cat.jpg",
    })
  })
})
