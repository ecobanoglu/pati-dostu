/**
 * Görsel kopyalarını tamamlar: `pnpm db:images`.
 *
 * Depodaki kalıcı görsellerden (ilan, topluluk konusu, yazı) küçük WebP kopyası (480 / 1080 px) olmayanlarınkini
 * üretir. API yeni yüklemelerde kopyaları kendisi üretir; bu betik kopya özelliğinden önce yüklenmiş görseller ve
 * üretimi başarısız olanlar içindir. Hiçbir şeyi silmez, tekrar çalıştırılabilir (yalnız eksikler üretilir).
 * Yayında çalıştırmak için .env yayın deposunu (R2) göstermeli.
 */
import { GetObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from "@aws-sdk/client-s3"

import { imageVariantKey, imageVariants, isImageVariantKey, renderImageVariants } from "../images.js"

/** Kopyası olması gereken görsellerin önekleri (profil fotoğrafları zaten 512 px — kopya gerekmez). */
const PREFIXES = ["listings/", "forum/", "posts/"]
const IMAGE_EXT = /\.(jpe?g|png|webp)$/i

/** Zorunlu ortam değişkeni; yoksa açıklamayla durur. */
function env(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} tanımlı değil (.env)`)
  return value
}

const bucket = env("S3_BUCKET")
const s3 = new S3Client({
  endpoint: env("S3_ENDPOINT"),
  region: env("S3_REGION"),
  credentials: { accessKeyId: env("S3_ACCESS_KEY_ID"), secretAccessKey: env("S3_SECRET_ACCESS_KEY") },
  forcePathStyle: true,
  // AWS SDK varsayılanı her yüklemeye CRC32 ekler; imzalı adreste bu boş gövdenin toplamı olur ve R2 yüklemeyi reddeder.
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
})

/** Önekteki tüm anahtarlar (sayfa sayfa). */
async function listKeys(prefix: string): Promise<string[]> {
  const keys: string[] = []
  let token: string | undefined
  do {
    const res = await s3.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix, ContinuationToken: token }))
    for (const o of res.Contents ?? []) if (o.Key) keys.push(o.Key)
    token = res.IsTruncated ? res.NextContinuationToken : undefined
  } while (token)
  return keys
}

/** Bir görselin kopyalarını üretip yazar. */
async function makeVariants(key: string): Promise<void> {
  const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }))
  const body = res.Body ? await res.Body.transformToByteArray() : new Uint8Array()
  const variants = await renderImageVariants(body)
  await Promise.all(
    variants.map((v) =>
      s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: imageVariantKey(key, v.variant),
          Body: v.body,
          ContentType: v.contentType,
          CacheControl: "public, max-age=31536000, immutable",
        })
      )
    )
  )
}

/** Tüm önekleri tarar, eksik kopyaları üretir ve özet yazar. */
async function main() {
  let made = 0
  let failed = 0
  let total = 0
  for (const prefix of PREFIXES) {
    const keys = await listKeys(prefix)
    const existing = new Set(keys.filter(isImageVariantKey))
    const originals = keys.filter((k) => IMAGE_EXT.test(k) && !isImageVariantKey(k))
    total += originals.length
    for (const key of originals) {
      if (imageVariants.every((v) => existing.has(imageVariantKey(key, v)))) continue
      try {
        await makeVariants(key)
        made++
      } catch (error) {
        failed++
        console.warn(`Kopya üretilemedi: ${key} (${String(error)})`)
      }
    }
  }
  console.log(`Görsel kopyaları: ${total} görsel, ${made} tanesine üretildi, ${failed} hata.`)
  if (failed > 0) process.exitCode = 1
}

await main()
