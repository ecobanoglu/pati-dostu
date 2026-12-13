import { HttpStatus, Injectable, Logger } from "@nestjs/common"
import type { PhotoCredit } from "@pati-dostu/db"
import { MAX_IMAGE_UPLOAD_BYTES } from "@pati-dostu/validators"

import { AppException, ErrorCode } from "../common/errors.js"
import { coverSearchQueries, type ImageInfo, isUsablePhoto, photoCredit } from "./commons-license.js"

const API = "https://commons.wikimedia.org/w/api.php"
/** Fotoğraf dosyaları yalnız bu sunuculardan indirilir; `/photos` da yalnız bunlardaki önizlemeleri döndürür. */
const FILE_HOSTS: ReadonlySet<string> = new Set(["upload.wikimedia.org", "thumb.wikimedia.org"])
const USER_AGENT = "AdoptionSiteCms/1.0 (cover photo import)"
const TIMEOUT_MS = 12_000

type Page = { title: string; index?: number; imageinfo?: ImageInfo[] }

export type CommonsPhoto = {
  /** Commons dosya adı ("File:" öneksiz) — taslak gönderirken `coverFile` olarak verilir. */
  file: string
  previewUrl: string
  width: number
  height: number
  author: string
  license: string
}

/** "File:" önekini ve alt çizgileri kaldırır. */
const fileName = (title: string) =>
  title
    .replace(/^File:/i, "")
    .replace(/_/g, " ")
    .trim()

/** Adres izinli bir Commons dosya sunucusunda (https) mı; bozuk adreste false. */
const isFileHost = (url: string) => {
  try {
    const { protocol, hostname } = new URL(url)
    return protocol === "https:" && FILE_HOSTS.has(hostname)
  } catch {
    return false
  }
}

/** Geçersiz fotoğraf hatası. */
const invalid = (reason: string) =>
  new AppException(HttpStatus.BAD_REQUEST, ErrorCode.IMAGE_INVALID, "Fotoğraf kullanılamıyor.", { reason })

/**
 * Kapak fotoğrafı kaynağı: Wikimedia Commons. Lisans, yazar ve dosya adresi her zaman Commons'tan okunur — içerik
 * ajanının verdiği bilgiye güvenilmez; ajan yalnız dosya adı gönderir.
 */
@Injectable()
export class CommonsService {
  private readonly logger = new Logger(CommonsService.name)

  /**
   * Aramaya uyan, kapak için uygun (serbest lisanslı, yatay, yeterince büyük) fotoğraflar; en fazla 12. Sorgular
   * (`coverSearchQueries`: "fotoğrafta ne var" etiketliler, kalite onaylılar, düz arama) birlikte gönderilir; sonuçlar
   * bu sırayla, tekrarsız birleştirilir. Bir katman hata verirse diğerleriyle devam edilir.
   */
  async search(query: string, exclude: ReadonlySet<string>): Promise<CommonsPhoto[]> {
    const results = await Promise.allSettled(
      coverSearchQueries(query).map((gsrsearch) =>
        this.query({ generator: "search", gsrsearch, gsrnamespace: "6", gsrlimit: "30", iiurlwidth: "960" })
      )
    )
    if (results.every((r) => r.status === "rejected")) throw invalid("unavailable")
    const seen = new Set<string>()
    return results
      .flatMap((r) => (r.status === "fulfilled" ? r.value.sort((a, b) => (a.index ?? 0) - (b.index ?? 0)) : []))
      .flatMap((page) => {
        const info = page.imageinfo?.[0]
        const file = fileName(page.title)
        if (seen.has(file)) return []
        seen.add(file)
        if (!info?.thumburl || !isFileHost(info.thumburl) || exclude.has(file) || !isUsablePhoto(file, info)) return []
        const { author, license } = photoCredit(file, info)
        return [{ file, previewUrl: info.thumburl, width: info.width, height: info.height, author, license }]
      })
      .slice(0, 12)
  }

  /** Dosyayı lisans denetiminden geçirip indirir (kapak boyu) ve kaynak bilgisini döndürür. */
  async download(requested: string): Promise<{ body: Uint8Array; credit: PhotoCredit }> {
    const [page] = await this.query({ titles: `File:${fileName(requested)}`, iiurlwidth: "1920" })
    const info = page?.imageinfo?.[0]
    const file = fileName(page?.title ?? requested)
    if (!info?.thumburl || !isUsablePhoto(file, info)) throw invalid("license")
    if (!isFileHost(info.thumburl)) throw invalid("host")
    const body = new Uint8Array(await (await this.get(info.thumburl)).arrayBuffer())
    if (body.length === 0 || body.length > MAX_IMAGE_UPLOAD_BYTES) throw invalid("size")
    return { body, credit: photoCredit(file, info) }
  }

  /** Commons API sorgusu: dosya sayfaları ve görsel bilgileri. */
  private async query(params: Record<string, string>): Promise<Page[]> {
    const search = new URLSearchParams({
      action: "query",
      format: "json",
      prop: "imageinfo",
      iiprop: "url|mime|size|extmetadata",
      iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist",
      ...params,
    })
    const res = await this.get(`${API}?${search}`)
    const body = (await res.json()) as { query?: { pages?: Record<string, Page> } }
    return Object.values(body.query?.pages ?? {})
  }

  /** Commons'tan okur; ulaşılamazsa ya da reddedilirse IMAGE_INVALID (`reason: "unavailable"`). */
  private async get(url: string): Promise<Response> {
    try {
      const res = await fetch(url, { headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT_MS) })
      if (res.ok) return res
      this.logger.warn(`Commons yanıtı: ${res.status}`)
    } catch (error) {
      this.logger.warn(`Commons'a ulaşılamadı: ${String(error)}`)
    }
    throw invalid("unavailable")
  }
}
