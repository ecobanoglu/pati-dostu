import sharp from "sharp"

/**
 * Kalıcı görsellerin küçültülmüş WebP kopyaları (API yükleme sırasında, demo / tamamlama betiği sonradan üretir):
 * `thumb` kartlar ve küçük resimler, `large` ilan / konu detayı, galeri ve yazı kapağı. Orijinal (tarayıcının
 * küçülttüğü en fazla 2048 px JPEG) saklanır; paylaşım görseli (Satori yalnız JPEG/PNG okur) onu kullanır.
 */
export const IMAGE_VARIANT_WIDTHS = { thumb: 480, large: 1080 } as const
export type ImageVariant = keyof typeof IMAGE_VARIANT_WIDTHS
export const imageVariants = Object.keys(IMAGE_VARIANT_WIDTHS) as ImageVariant[]

/** Kopyanın depo anahtarı: `listings/{id}/{uuid}.jpg` → `listings/{id}/{uuid}.w480.webp`. */
export function imageVariantKey(key: string, variant: ImageVariant): string {
  return `${key.replace(/\.[a-z0-9]+$/i, "")}.w${IMAGE_VARIANT_WIDTHS[variant]}.webp`
}

/** Anahtar bir kopyaya mı ait (tamamlama betiği kopyaların kopyasını üretmesin)? */
export function isImageVariantKey(key: string): boolean {
  return /\.w\d+\.webp$/.test(key)
}

/**
 * Görselden tüm kopyaları üretir. EXIF yönü uygulanır (telefon fotoğrafları yan dönmesin), küçük görsel büyütülmez,
 * üst veri (konum dahil) atılır. Görsel çözülemezse hata fırlatır — çağıran bunu "geçersiz fotoğraf" sayar.
 */
export async function renderImageVariants(
  input: Uint8Array
): Promise<{ variant: ImageVariant; body: Buffer; contentType: "image/webp" }[]> {
  return Promise.all(
    imageVariants.map(async (variant) => ({
      variant,
      contentType: "image/webp" as const,
      body: await sharp(input)
        .rotate()
        .resize({ width: IMAGE_VARIANT_WIDTHS[variant], withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer(),
    }))
  )
}
