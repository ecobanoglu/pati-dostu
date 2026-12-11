import { Injectable } from "@nestjs/common"
import { contactMessage, type Database, listing, organization, post, report } from "@pati-dostu/db"
import { and, count, eq, isNull, sql } from "drizzle-orm"

import { InjectDb } from "../database/database.module.js"
import { unreviewedAgentDraft } from "../posts/admin-posts.service.js"
import type { AdminCounts } from "./admin.dto.js"

/** Admin paneline özgü, tek bir modüle ait olmayan okumalar (kenar çubuğu rozetleri). */
@Injectable()
export class AdminService {
  constructor(@InjectDb() private readonly db: Database) {}

  /** Bekleyen işler: onay bekleyen ilan, değerlendirilmemiş kurum başvurusu, açık şikâyet dosyası, yeni iletişim mesajı, ajan taslağı. */
  async counts(): Promise<AdminCounts> {
    const [[listings], [applications], [reports], [contacts], drafts] = await Promise.all([
      this.db
        .select({ value: count() })
        .from(listing)
        .where(and(eq(listing.status, "pending"), isNull(listing.deletedAt))),
      this.db
        .select({ value: count() })
        .from(organization)
        .where(and(eq(organization.status, "pending"), isNull(organization.deletedAt))),
      // Şikâyet dosyası sayısı: aynı içeriğe gelen şikâyetler tek dosya (Şikayetler sayfasıyla aynı).
      this.db
        .select({ value: sql<number>`count(distinct (${report.targetType}, ${report.targetId}))::int` })
        .from(report)
        .where(eq(report.status, "open")),
      this.db
        .select({ value: count() })
        .from(contactMessage)
        .where(and(eq(contactMessage.status, "new"), isNull(contactMessage.deletedAt))),
      this.db.select({ type: post.type, value: count() }).from(post).where(unreviewedAgentDraft).groupBy(post.type),
    ])
    return {
      pendingListings: listings?.value ?? 0,
      pendingApplications: applications?.value ?? 0,
      openReports: reports?.value ?? 0,
      newContactMessages: contacts?.value ?? 0,
      agentBlogDrafts: drafts.find((d) => d.type === "blog")?.value ?? 0,
      agentNewsDrafts: drafts.find((d) => d.type === "news")?.value ?? 0,
    }
  }
}
