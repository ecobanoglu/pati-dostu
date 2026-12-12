import { describe, expect, it } from "vitest"

import { coverSearchQueries, type ImageInfo, isUsablePhoto, photoCredit } from "./commons-license.js"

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
  it("tabela, afiş ve arşiv kopyalarını reddeder; kelime içindeki 'sign'ı değil", () => {
    expect(isUsablePhoto("Dog on leash sign in Montpellier.jpg", info("CC0"))).toBe(false)
    expect(isUsablePhoto("Queen with dog LCCN92513983.jpg", info("CC0"))).toBe(false)
    expect(isUsablePhoto("Dog design contest.jpg", info("CC0"))).toBe(true)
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

describe("coverSearchQueries", () => {
  it("önce 'fotoğrafta köpek var' etiketliler, sonra kalite onaylılar, en son düz arama", () => {
    expect(coverSearchQueries("happy  dog park")).toEqual([
      "haswbstatement:P180=Q144 happy park filemime:image/jpeg",
      "happy dog park incategory:Quality_images filemime:image/jpeg",
      "happy dog park filemime:image/jpeg",
    ])
  })
  it("hayvan kelimesi tanınmazsa etiket katmanı yok", () => {
    expect(coverSearchQueries("rabbit")).toEqual([
      "rabbit incategory:Quality_images filemime:image/jpeg",
      "rabbit filemime:image/jpeg",
    ])
    expect(coverSearchQueries("kitten")[0]).toBe("haswbstatement:P180=Q146 filemime:image/jpeg")
  })
})
