import { statsRangeSchema, statsReportQuerySchema } from "@pati-dostu/validators"
import { createZodDto } from "nestjs-zod"
import { z } from "zod"

export class StatsRangeDto extends createZodDto(statsRangeSchema) {}
export class StatsReportQueryDto extends createZodDto(statsReportQuerySchema) {}

const int = z.number().int()

const adminDashboardSchema = z
  .object({
    from: z.string(),
    to: z.string(),
    generatedAt: z.iso.datetime(),
    /** Onay bekleyen ilan sayısı ve en eski gönderim zamanı. */
    pending: z.object({ count: int, oldestSubmittedAt: z.iso.datetime().nullable() }),
    /** Şu an yayındaki ilan; aralıkta ilk kez yayına giren. */
    active: z.object({ count: int, publishedInRange: int }),
    /** Aralıkta kayıt olan üye; aralıkta gelen kurum başvurusu. */
    newUsers: z.object({ count: int, orgApplications: int }),
    /**
     * Aralıkta sahiplendirilen (sahiplendirme + geçici yuva ilanı); kayıp/bulunanda "Kavuştu" ayrı (`reunited`).
     * `avgDaysLive`: sahiplendirilenlerin yayında kaldığı ortalama gün (yoksa null).
     */
    adopted: z.object({ count: int, reunited: int, avgDaysLive: z.number().nullable() }),
    /** Açık şikâyet dosyası; ilk şikâyeti 24 saati geçenler. */
    reports: z.object({ open: int, overdue: int }),
    /** Grafik: aralık tek günse saatlik, değilse günlük (İstanbul saati); `at` dilimin başı. */
    series: z.object({
      bucket: z.enum(["hour", "day"]),
      points: z.array(z.object({ at: z.iso.datetime(), newListings: int, adopted: int })),
    }),
    /** Şehirlere göre şu an yayındaki ilan (ilk 5) ve toplam. */
    cities: z.object({ total: int, items: z.array(z.object({ name: z.string(), count: int })) }),
  })
  .meta({ id: "AdminDashboard" })
export type AdminDashboard = z.infer<typeof adminDashboardSchema>
export class AdminDashboardDto extends createZodDto(adminDashboardSchema) {}

/** Bir kırılım satırı: aralıkta yayına giren, aralıkta sonuçlanan (sahiplendirildi / kavuştu), şu an yayında. */
const breakdownRowSchema = z.object({ key: z.string(), label: z.string(), published: int, concluded: int, active: int })

const adminReportSchema = z
  .object({
    from: z.string(),
    to: z.string(),
    generatedAt: z.iso.datetime(),
    listings: z.object({
      byType: z.array(breakdownRowSchema),
      bySpecies: z.array(breakdownRowSchema),
      byCity: z.array(breakdownRowSchema),
      /** Aralıktaki admin kararları (denetim kaydından). */
      decisions: z.object({ approved: int, changesRequested: int, rejected: int, closed: int, removed: int }),
    }),
    users: z.object({
      registered: int,
      verified: int,
      orgApplications: int,
      orgApproved: int,
      orgRejected: int,
      warned: int,
      banned: int,
    }),
    engagement: z.object({ conversations: int, messages: int, favorites: int, comments: int }),
    content: z.object({ topics: int, replies: int, blogPosts: int, newsPosts: int }),
    moderation: z.object({
      reportsReceived: int,
      casesResolved: int,
      casesDismissed: int,
      blocked: int,
      /** Aralıkta gelen şikâyetler, nedene göre. */
      byReason: z.array(z.object({ reason: z.string(), count: int })),
    }),
  })
  .meta({ id: "AdminReport" })
export type AdminReport = z.infer<typeof adminReportSchema>
export class AdminReportDto extends createZodDto(adminReportSchema) {}
