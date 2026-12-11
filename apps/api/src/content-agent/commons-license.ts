import type { PhotoCredit } from "@pati-dostu/db"

/** Commons API'sinin `imageinfo` yanıtı (kullandığımız alanlar). */
export type ImageInfo = {
  thumburl?: string
  width: number
  height: number
  mime: string
  descriptionurl: string
  extmetadata?: Record<string, { value?: string }>
}

/** Kabul edilen lisanslar: ticari kullanıma ve değiştirmeye izin verenler (NC ve ND dışarıda kalır). */
const LICENSE_OK = /^(cc0|cc[- ]by(-sa)?[- ][0-9.]+|public domain|pd\b)/i
/** Kapak için uygunsuz olanlar: çizim, heykel, müze, ölü hayvan… */
const TITLE_BAD =
  /(meat|dead|skull|skelet|taxiderm|statue|sculpt|drawing|painting|illustrat|stamp|museum|logo|map|diagram|poster)/i

/** Fotoğraf kapak olabilir mi: JPEG, serbest lisans, en az 1200 px, yatay. */
export function isUsablePhoto(file: string, info: ImageInfo): boolean {
  const ratio = info.width / info.height
  return (
    info.mime === "image/jpeg" &&
    LICENSE_OK.test(info.extmetadata?.LicenseShortName?.value ?? "") &&
    !TITLE_BAD.test(file) &&
    info.width >= 1200 &&
    ratio >= 1.2 &&
    ratio <= 2.4
  )
}

/** Sitede gösterilecek kaynak bilgisi (yazar alanı HTML olabilir; düz metne indirilir). */
export function photoCredit(file: string, info: ImageInfo): PhotoCredit {
  const author = (info.extmetadata?.Artist?.value ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&(#\d+|[a-z]+);/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
  const licenseUrl = (info.extmetadata?.LicenseUrl?.value ?? "").replace(/^\/\//, "https://")
  return {
    file,
    author: author.slice(0, 120) || "Wikimedia Commons",
    license: info.extmetadata?.LicenseShortName?.value ?? "",
    licenseUrl: /^https?:\/\//.test(licenseUrl) ? licenseUrl : null,
    sourceUrl: info.descriptionurl,
  }
}
