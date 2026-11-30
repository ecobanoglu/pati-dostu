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
