import { createZodDto } from "nestjs-zod"
import { z } from "zod"

const siteStatsSchema = z
  .object({
    /** Yuvaya kavuşan dost: sahiplendirildi / kavuştu olarak işaretlenmiş ilanlar (tüm zamanlar). */
    adopted: z.number().int(),
    /** Şu an yayındaki ilan. */
    activeListings: z.number().int(),
    /** Doğrulanmış (onaylı) klinik ve barınak. */
    verifiedOrganizations: z.number().int(),
  })
  .meta({ id: "SiteStats" })
export type SiteStats = z.infer<typeof siteStatsSchema>
export class SiteStatsDto extends createZodDto(siteStatsSchema) {}

const lastMod = z.iso.datetime()
const siteMapSchema = z
  .object({
    /** Yayındaki ilanlar: adres /{tür}-sahiplendirme/{slug}-{no}. */
    listings: z.array(
      z.object({ no: z.number().int(), slug: z.string(), species: z.string().nullable(), updatedAt: lastMod })
    ),
    /** Yayında ilanı olan hayvan türleri ve tür × şehir sayfaları (`city` boşsa yalnız tür); son güncelleme en yeni ilan. */
    listingCategories: z.array(z.object({ species: z.string(), city: z.string().nullable(), updatedAt: lastMod })),
    /** Yayında ilanı olan ırk sayfaları: adres /{tür}-sahiplendirme/{ırk}. */
    listingBreeds: z.array(z.object({ species: z.string(), breed: z.string(), updatedAt: lastMod })),
    /** Topluluk kategorileri (silinmemiş). */
    forumCategories: z.array(z.object({ slug: z.string() })),
    /** Yayındaki topluluk konuları: adres /topluluk/{kategori}/{slug}. */
    topics: z.array(z.object({ slug: z.string(), category: z.string(), updatedAt: lastMod })),
    /** Yayındaki blog yazıları ve haberler. */
    posts: z.array(z.object({ type: z.enum(["blog", "news"]), slug: z.string(), updatedAt: lastMod })),
  })
  .meta({ id: "SiteMap" })
export type SiteMap = z.infer<typeof siteMapSchema>
export class SiteMapDto extends createZodDto(siteMapSchema) {}
