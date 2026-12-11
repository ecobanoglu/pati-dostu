import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NotFound,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { HttpStatus, Injectable } from "@nestjs/common"
import { type ImageVariant, imageVariantKey, imageVariants, renderImageVariants } from "@pati-dostu/db/images"

import { AppException, ErrorCode } from "../common/errors.js"
import { env } from "../config/env.js"

/** İmzalı yükleme adresinin geçerlilik süresi (saniye). */
const UPLOAD_URL_TTL = 10 * 60
/** Kalıcı görseller için önbellek: anahtar benzersiz olduğundan içerik asla değişmez. */
const IMMUTABLE_CACHE = "public, max-age=31536000, immutable"

export type PresignedUpload = {
  /** Depodaki nesne anahtarı (ör. tmp/listing-images/{userId}/{uuid}.jpg); ilan kaydedilirken API'ye geri gönderilir. */
  key: string
  /** Tarayıcının PUT isteği atacağı imzalı adres. */
  uploadUrl: string
  /** PUT isteğinde aynen gönderilmesi gereken başlıklar (imzaya dahildir). */
  headers: Record<string, string>
  expiresAt: string
}

export type StoredObject = { size: number; contentType: string | undefined }

/**
 * S3 uyumlu dosya deposu: yerelde RustFS, yayında Cloudflare R2. Kod ikisinde de aynıdır; yalnızca .env değişir.
 * Dosyalar API'den geçmez: tarayıcı imzalı URL ile doğrudan depoya yükler, API yalnızca imzalar ve doğrular.
 */
@Injectable()
export class StorageService {
  private readonly s3 = new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
    // RustFS ve R2 için yol tabanlı adres (endpoint/bucket/key)
    forcePathStyle: true,
    // AWS SDK varsayılanı her yüklemeye CRC32 ekler; imzalı adreste bu boş gövdenin toplamı olur ve R2 yüklemeyi reddeder.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  })

  /**
   * Tek bir dosya için imzalı PUT adresi üretir. İçerik türü ve boyutu imzaya girer: tarayıcı farklı türde
   * ya da beyan ettiğinden büyük dosya gönderirse depo isteği reddeder (R2 imzalı POST'u desteklemediği için
   * boyut sınırı bu yolla uygulanır).
   */
  async presignPut(key: string, contentType: string, size: number): Promise<PresignedUpload> {
    // Doğrudan kalıcı alana yüklenen dosyalar (admin yazı görselleri) uzun önbellekli olur; tmp/ taşınırken alır.
    const cacheControl = key.startsWith("tmp/") ? undefined : IMMUTABLE_CACHE
    const command = new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      ContentType: contentType,
      ContentLength: size,
      CacheControl: cacheControl,
    })
    const uploadUrl = await getSignedUrl(this.s3, command, {
      expiresIn: UPLOAD_URL_TTL,
      // Content-Length imzaya zorla dahil edilir (varsayılanda imzalanmaz).
      signableHeaders: new Set(["content-type", "content-length", ...(cacheControl ? ["cache-control"] : [])]),
    })
    return {
      key,
      uploadUrl,
      headers: { "Content-Type": contentType, ...(cacheControl ? { "Cache-Control": cacheControl } : {}) },
      expiresAt: new Date(Date.now() + UPLOAD_URL_TTL * 1000).toISOString(),
    }
  }

  /** Nesnenin boyutu ve türü; yoksa null (yükleme yapılmamış ya da silinmiş). */
  async head(key: string): Promise<StoredObject | null> {
    try {
      const res = await this.s3.send(new HeadObjectCommand({ Bucket: env.S3_BUCKET, Key: key }))
      return { size: res.ContentLength ?? 0, contentType: res.ContentType }
    } catch (error) {
      if (error instanceof NotFound || (error as { name?: string }).name === "NotFound") return null
      throw error
    }
  }

  /** Nesnenin ilk `bytes` baytını okur (dosya türünü imzasından doğrulamak için). */
  async readStart(key: string, bytes: number): Promise<Uint8Array> {
    const res = await this.s3.send(
      new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key, Range: `bytes=0-${bytes - 1}` })
    )
    return res.Body ? await res.Body.transformToByteArray() : new Uint8Array()
  }

  /**
   * Nesneyi yeni anahtara kopyalar ve eskisini siler (tmp/ → listings/). Kalıcı anahtarlar benzersiz (UUID) ve dosya
   * hiç değişmediği için kopya bir yıl, değişmez önbellekle yazılır (tarayıcı / CDN yeniden sormaz); bunun için
   * üst veri değiştirilir, içerik türü korunur.
   */
  async move(from: string, to: string): Promise<void> {
    const source = await this.head(from)
    await this.s3.send(
      new CopyObjectCommand({
        Bucket: env.S3_BUCKET,
        CopySource: `${env.S3_BUCKET}/${from}`,
        Key: to,
        MetadataDirective: "REPLACE",
        ContentType: source?.contentType,
        CacheControl: IMMUTABLE_CACHE,
      })
    )
    await this.delete(from)
  }

  /**
   * Geçici yüklemeyi kalıcı anahtara alır ve küçük WebP kopyalarını (`imageVariants`) yanına yazar; dosya bir kez
   * okunur. Görsel çözülemezse (bozuk dosya) hiçbir şey yazılmaz, IMAGE_INVALID döner. Hepsi değişmez önbellekli.
   */
  async promoteImage(from: string, to: string): Promise<void> {
    const res = await this.s3.send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: from }))
    const body = res.Body ? await res.Body.transformToByteArray() : new Uint8Array()
    await this.saveImage(to, body, res.ContentType ?? "image/jpeg")
    await this.delete(from)
  }

  /** Görseli kalıcı anahtara küçük kopyalarıyla yazar; çözülemezse hiçbir şey yazılmaz, IMAGE_INVALID döner. */
  async saveImage(to: string, body: Uint8Array, contentType: string): Promise<void> {
    let variants: Awaited<ReturnType<typeof renderImageVariants>>
    try {
      variants = await renderImageVariants(body)
    } catch {
      throw new AppException(HttpStatus.BAD_REQUEST, ErrorCode.IMAGE_INVALID, "Fotoğraf okunamadı.", {
        reason: "decode",
      })
    }
    await Promise.all([
      this.put(to, body, contentType),
      ...variants.map((v) => this.put(imageVariantKey(to, v.variant), v.body, v.contentType)),
    ])
  }

  /**
   * Kalıcı görselin kopyaları yoksa üretir (yazı kapağı gibi doğrudan kalıcı alana yüklenen görseller için; kopya
   * zaten varsa yalnız bir HEAD isteği). Görsel okunamazsa sessizce geçer — adres yine kopyayı gösterir.
   */
  async ensureImageVariants(key: string): Promise<void> {
    if (await this.head(imageVariantKey(key, "thumb"))) return
    try {
      const res = await this.s3.send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }))
      const body = res.Body ? await res.Body.transformToByteArray() : new Uint8Array()
      const variants = await renderImageVariants(body)
      await Promise.all(variants.map((v) => this.put(imageVariantKey(key, v.variant), v.body, v.contentType)))
    } catch {
      // Kopya üretilemedi: tamamlama betiği (pnpm db:images) sonradan dener.
    }
  }

  /** Görseli ve küçük kopyalarını siler. */
  async deleteImage(key: string): Promise<void> {
    await Promise.all([key, ...imageVariants.map((v) => imageVariantKey(key, v))].map((k) => this.delete(k)))
  }

  /** Kalıcı görselin istenen kopyasının herkese açık adresi. */
  imageUrl(key: string, variant: ImageVariant): string {
    return this.publicUrl(imageVariantKey(key, variant))
  }

  /** Nesneyi değişmez önbellekle yazar. */
  private async put(key: string, body: Uint8Array, contentType: string): Promise<void> {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: IMMUTABLE_CACHE,
      })
    )
  }

  /** Nesneyi siler (yoksa hata vermez). */
  async delete(key: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }))
  }

  /** Herkese açık nesnenin adresi (yalnızca listings/ gibi okuma izni olan önekler için çalışır). */
  publicUrl(key: string): string {
    return `${env.S3_PUBLIC_URL}/${key}`
  }
}
