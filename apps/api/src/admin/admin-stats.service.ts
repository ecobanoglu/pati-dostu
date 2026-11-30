import { Injectable } from "@nestjs/common"
import {
  auditLog,
  breed,
  city,
  conversation,
  type Database,
  district,
  favorite,
  forumReply,
  forumTopic,
  listing,
  listingComment,
  type LocalizedText,
  localize,
  message,
  moderationHit,
  organization,
  post,
  report,
  species,
  user,
} from "@pati-dostu/db"
import { rangeDays, STATS_CSV_MAX, type StatsRange, type StatsReportQuery } from "@pati-dostu/validators"
import { and, asc, count, desc, eq, inArray, isNull, ne, type SQL, sql } from "drizzle-orm"

import { InjectDb } from "../database/database.module.js"
import type { AdminDashboard, AdminReport } from "./admin-stats.dto.js"

const BOM = String.fromCharCode(0xfeff)
const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000
/** Türkiye 2016'dan beri yaz saati uygulamıyor: İstanbul her zaman UTC+3. */
const TZ = "Europe/Istanbul"
const OFFSET_MS = 3 * HOUR_MS
/** Sahiplendirme sayılan ilan türleri (kayıp / bulunanda sonuç "Kavuştu", ayrı sayılır — karar). */
const ADOPTION_TYPES = ["adoption", "foster"] as const
/** Raporlarda admin kararı sayılan denetim kaydı eylemleri. */
const DECISION_ACTIONS = {
  approved: "listing.approve",
  changesRequested: "listing.request_changes",
  rejected: "listing.reject",
  closed: "listing.admin_close",
  removed: "listing.delete",
} as const

type Bounds = { start: Date; end: Date; days: number }
type Column = Parameters<typeof eq>[0]
type BreakdownRow = { key: string; label: unknown; published: number; concluded: number; active: number }

/** Aralığın İstanbul takvimine göre başı (dahil) ve sonu (hariç). */
function bounds(r: StatsRange): Bounds {
  const start = new Date(Date.parse(`${r.from}T00:00:00Z`) - OFFSET_MS)
  const end = new Date(Date.parse(`${r.to}T00:00:00Z`) - OFFSET_MS + DAY_MS)
  return { start, end, days: rangeDays(r.from, r.to) }
}

/** Sütun aralıkta mı: start ≤ x < end. */
const within = (col: Column, b: Bounds) =>
  sql`(${col} >= ${b.start.toISOString()}::timestamptz and ${col} < ${b.end.toISOString()}::timestamptz)`

/** `count(*) filter (where …)` kısaltması. */
const countIf = (cond: SQL | undefined) => sql<number>`(count(*) filter (where ${cond}))::int`

/** CSV hücresi: formül enjeksiyonuna karşı (=, +, -, @) başa tek tırnak; ayraç / tırnak / satır sonu varsa tırnak. */
function cell(v: string | number | null): string {
  const s = v == null ? "" : String(v)
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s
  return /[;"\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** İstanbul saatine göre "YYYY-MM-DD" (CSV tarih sütunları). */
const istanbulDate = (d: Date | null) => (d ? new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 10) : "")

/**
 * Admin › Dashboard ve Raporlar (5. aşama 9. adım). Aralık İstanbul takvim günleridir. Tanımlar: "yayına giren" =
 * ilanın ilk yayın tarihi (`publishedAt`, düzenlemede değişmez) aralıkta; "sonuçlanan" = sahibinin Sahiplendirildi /
 * Kavuştu işareti (`closedAt`) aralıkta; "yayında" = şu anki durum. Silinmiş ilanlar ve taslaklar sayılmaz.
 */
@Injectable()
export class AdminStatsService {
  constructor(@InjectDb() private readonly db: Database) {}

  /** Dashboard: sayaç kartları, yeni ilan / sahiplendirme grafiği, şehirlere göre aktif ilan. */
  async dashboard(r: StatsRange): Promise<AdminDashboard> {
    const b = bounds(r)
    const live = isNull(listing.deletedAt)
    const adoptionType = inArray(listing.type, [...ADOPTION_TYPES])
    const concluded = sql`${listing.status} = 'adopted' and ${within(listing.closedAt, b)}`
    const [[listings], [users], [orgs], [cases], series, cities] = await Promise.all([
      this.db
        .select({
          pending: countIf(sql`${listing.status} = 'pending'`),
          oldestPending: sql<string | null>`min(${listing.submittedAt}) filter (where ${listing.status} = 'pending')`,
          active: countIf(sql`${listing.status} = 'active'`),
          published: countIf(within(listing.publishedAt, b)),
          adopted: countIf(sql`${concluded} and ${adoptionType}`),
          reunited: countIf(sql`${concluded} and not ${adoptionType}`),
          avgDays: sql<
            string | null
          >`avg(extract(epoch from ${listing.closedAt} - ${listing.publishedAt}) / 86400) filter (where ${concluded} and ${adoptionType} and ${listing.publishedAt} is not null)`,
        })
        .from(listing)
        .where(live),
      this.db.select({ value: count() }).from(user).where(within(user.createdAt, b)),
      this.db
        .select({ value: count() })
        .from(organization)
        .where(and(within(organization.createdAt, b), isNull(organization.deletedAt))),
      // Şikâyet dosyası = hedef başına açık şikâyetler (Şikayetler sayfasıyla aynı); 24 saat ilk şikâyetten.
      this.db.execute<{ open: number; overdue: number }>(sql`
        select count(*)::int as open,
               (count(*) filter (where first_at < now() - interval '24 hours'))::int as overdue
        from (
          select min(${report.createdAt}) as first_at from ${report}
          where ${report.status} = 'open' group by ${report.targetType}, ${report.targetId}
        ) cases`),
      this.series(b),
      this.db
        .select({ name: city.name, value: count() })
        .from(listing)
        .innerJoin(city, eq(city.id, listing.cityId))
        .where(and(live, eq(listing.status, "active")))
        .groupBy(city.id, city.name)
        .orderBy(desc(count()), asc(city.name)),
    ])
    const avg = listings?.avgDays == null ? null : Number(listings.avgDays)
    return {
      from: r.from,
      to: r.to,
      generatedAt: new Date().toISOString(),
      pending: {
        count: listings?.pending ?? 0,
        oldestSubmittedAt: listings?.oldestPending ? new Date(listings.oldestPending).toISOString() : null,
      },
      active: { count: listings?.active ?? 0, publishedInRange: listings?.published ?? 0 },
      newUsers: { count: users?.value ?? 0, orgApplications: orgs?.value ?? 0 },
      adopted: {
        count: listings?.adopted ?? 0,
        reunited: listings?.reunited ?? 0,
        avgDaysLive: avg == null ? null : Math.round(avg * 10) / 10,
      },
      reports: { open: cases?.open ?? 0, overdue: cases?.overdue ?? 0 },
      series,
      cities: {
        total: cities.reduce((sum, c) => sum + c.value, 0),
        items: cities.slice(0, 5).map((c) => ({ name: c.name, count: c.value })),
      },
    }
  }

  /**
   * Grafik verisi: dilim başına ilk kez yayına giren ilan ve sahiplendirilen (sahiplendirme + geçici yuva). Tek
   * günlük aralıkta saatlik, değilse günlük; boş dilimler 0 ile doldurulur.
   */
  private async series(b: Bounds): Promise<AdminDashboard["series"]> {
    const bucket = b.days === 1 ? "hour" : "day"
    const slot = (col: Column) =>
      sql<string>`to_char(date_trunc(${sql.raw(`'${bucket}'`)}, ${col} at time zone ${sql.raw(`'${TZ}'`)}), 'YYYY-MM-DD"T"HH24')`
    const [published, adopted] = await Promise.all([
      this.db
        .select({ slot: slot(listing.publishedAt), value: count() })
        .from(listing)
        .where(and(isNull(listing.deletedAt), within(listing.publishedAt, b)))
        .groupBy(sql`1`),
      this.db
        .select({ slot: slot(listing.closedAt), value: count() })
        .from(listing)
        .where(
          and(
            isNull(listing.deletedAt),
            eq(listing.status, "adopted"),
            inArray(listing.type, [...ADOPTION_TYPES]),
            within(listing.closedAt, b)
          )
        )
        .groupBy(sql`1`),
    ])
    const toMap = (rows: Array<{ slot: string; value: number }>) => new Map(rows.map((x) => [x.slot, x.value]))
    const p = toMap(published)
    const a = toMap(adopted)
    const step = bucket === "hour" ? HOUR_MS : DAY_MS
    const points: AdminDashboard["series"]["points"] = []
    for (let t = b.start.getTime(); t < b.end.getTime(); t += step) {
      // Dilim anahtarı İstanbul yerel saatiyle (sorgudaki to_char ile aynı biçim).
      const key = new Date(t + OFFSET_MS).toISOString().slice(0, 13)
      points.push({ at: new Date(t).toISOString(), newListings: p.get(key) ?? 0, adopted: a.get(key) ?? 0 })
    }
    return { bucket, points }
  }

  /** Raporlar: ilan kırılımları (tür, hayvan türü, şehir), admin kararları, üyeler, etkileşim, içerik, moderasyon. */
  async report(q: StatsReportQuery): Promise<AdminReport> {
    const b = bounds(q)
    const [byType, bySpecies, byCity, decisions, users, engagement, content, moderation] = await Promise.all([
      this.breakdown(b, sql`${listing.type}::text`, sql`${listing.type}::text`, sql``),
      this.breakdown(
        b,
        sql`${species.slug}`,
        sql`${species.name}`,
        sql`join ${species} on ${species.id} = ${listing.speciesId}`
      ),
      this.breakdown(b, sql`${city.slug}`, sql`${city.name}`, sql`join ${city} on ${city.id} = ${listing.cityId}`),
      this.decisions(b),
      this.users(b),
      this.engagement(b),
      this.content(b),
      this.moderation(b),
    ])
    const rows = (list: BreakdownRow[]) =>
      list
        .filter((x) => x.published + x.concluded + x.active > 0)
        .map((x) => ({
          key: x.key,
          label: typeof x.label === "string" ? x.label : localize(x.label as LocalizedText, q.locale),
          published: x.published,
          concluded: x.concluded,
          active: x.active,
        }))
    return {
      from: q.from,
      to: q.to,
      generatedAt: new Date().toISOString(),
      listings: { byType: rows(byType), bySpecies: rows(bySpecies), byCity: rows(byCity), decisions },
      users,
      engagement,
      content,
      moderation,
    }
  }

  /** Bir alana göre ilan kırılımı: aralıkta yayına giren, aralıkta sonuçlanan, şu an yayında (en çok yayında önce). */
  private async breakdown(b: Bounds, key: SQL, label: SQL, join: SQL): Promise<BreakdownRow[]> {
    const rows = await this.db.execute<BreakdownRow>(sql`
      select ${key} as key, ${label} as label,
        (count(*) filter (where ${within(listing.publishedAt, b)}))::int as published,
        (count(*) filter (where ${listing.status} = 'adopted' and ${within(listing.closedAt, b)}))::int as concluded,
        (count(*) filter (where ${listing.status} = 'active'))::int as active
      from ${listing} ${join}
      where ${listing.deletedAt} is null and ${listing.status} <> 'draft'
      group by 1, 2
      order by 5 desc, 3 desc, 1`)
    return [...rows]
  }

  /** Aralıktaki admin ilan kararları (denetim kaydından; silmede yalnız admin'in yaptığı). */
  private async decisions(b: Bounds): Promise<AdminReport["listings"]["decisions"]> {
    const rows = await this.db
      .select({ action: auditLog.action, value: count() })
      .from(auditLog)
      .innerJoin(user, eq(user.id, auditLog.actorId))
      .where(
        and(
          within(auditLog.createdAt, b),
          eq(user.role, "admin"),
          inArray(auditLog.action, Object.values(DECISION_ACTIONS))
        )
      )
      .groupBy(auditLog.action)
    const of = (action: string) => rows.find((x) => x.action === action)?.value ?? 0
    return {
      approved: of(DECISION_ACTIONS.approved),
      changesRequested: of(DECISION_ACTIONS.changesRequested),
      rejected: of(DECISION_ACTIONS.rejected),
      closed: of(DECISION_ACTIONS.closed),
      removed: of(DECISION_ACTIONS.removed),
    }
  }

  /** Üyeler: kayıt, doğrulanan e-posta, kurum başvuruları ve kararları, uyarı ve askı. */
  private async users(b: Bounds): Promise<AdminReport["users"]> {
    const [[reg], [orgs], audits] = await Promise.all([
      this.db
        .select({ registered: count(), verified: countIf(sql`${user.emailVerified}`) })
        .from(user)
        .where(within(user.createdAt, b)),
      this.db
        .select({ value: count() })
        .from(organization)
        .where(and(within(organization.createdAt, b), isNull(organization.deletedAt))),
      this.db
        .select({ action: auditLog.action, value: count() })
        .from(auditLog)
        .where(
          and(
            within(auditLog.createdAt, b),
            inArray(auditLog.action, ["organization.approve", "organization.reject", "user.warn", "user.ban"])
          )
        )
        .groupBy(auditLog.action),
    ])
    const of = (action: string) => audits.find((x) => x.action === action)?.value ?? 0
    return {
      registered: reg?.registered ?? 0,
      verified: reg?.verified ?? 0,
      orgApplications: orgs?.value ?? 0,
      orgApproved: of("organization.approve"),
      orgRejected: of("organization.reject"),
      warned: of("user.warn"),
      banned: of("user.ban"),
    }
  }

  /** Etkileşim: başlayan konuşma, gönderilen mesaj, favoriye ekleme, ilan yorumu (silinmemiş). */
  private async engagement(b: Bounds): Promise<AdminReport["engagement"]> {
    const [[c], [m], [f], [k]] = await Promise.all([
      this.db.select({ value: count() }).from(conversation).where(within(conversation.createdAt, b)),
      this.db.select({ value: count() }).from(message).where(within(message.createdAt, b)),
      this.db.select({ value: count() }).from(favorite).where(within(favorite.createdAt, b)),
      this.db
        .select({ value: count() })
        .from(listingComment)
        .where(and(within(listingComment.createdAt, b), isNull(listingComment.deletedAt))),
    ])
    return { conversations: c?.value ?? 0, messages: m?.value ?? 0, favorites: f?.value ?? 0, comments: k?.value ?? 0 }
  }

  /** İçerik: topluluk konusu ve cevabı (silinmemiş), yayımlanan blog yazısı ve haber. */
  private async content(b: Bounds): Promise<AdminReport["content"]> {
    const [[t], [r], posts] = await Promise.all([
      this.db
        .select({ value: count() })
        .from(forumTopic)
        .where(and(within(forumTopic.createdAt, b), isNull(forumTopic.deletedAt))),
      this.db
        .select({ value: count() })
        .from(forumReply)
        .where(and(within(forumReply.createdAt, b), isNull(forumReply.deletedAt))),
      // Planlı yazı saati gelince yayında sayılır (herkese açık listelerle aynı).
      this.db
        .select({ type: post.type, value: count() })
        .from(post)
        .where(
          and(
            isNull(post.deletedAt),
            inArray(post.status, ["published", "scheduled"]),
            within(post.publishedAt, b),
            sql`${post.publishedAt} <= now()`
          )
        )
        .groupBy(post.type),
    ])
    return {
      topics: t?.value ?? 0,
      replies: r?.value ?? 0,
      blogPosts: posts.find((x) => x.type === "blog")?.value ?? 0,
      newsPosts: posts.find((x) => x.type === "news")?.value ?? 0,
    }
  }

  /** Moderasyon: gelen şikâyet (nedene göre), sonuçlanan / asılsız sayılan dosya, içerik filtresinin engellediği. */
  private async moderation(b: Bounds): Promise<AdminReport["moderation"]> {
    const [byReason, [cases], [hits]] = await Promise.all([
      this.db
        .select({ reason: report.reason, value: count() })
        .from(report)
        .where(within(report.createdAt, b))
        .groupBy(report.reason)
        .orderBy(desc(count()), asc(report.reason)),
      // Dosya = hedef; sonuçlandırma zamanı şikâyetin son güncellemesi.
      this.db
        .select({
          resolved: sql<number>`(count(distinct (${report.targetType}, ${report.targetId})) filter (where ${report.status} = 'resolved'))::int`,
          dismissed: sql<number>`(count(distinct (${report.targetType}, ${report.targetId})) filter (where ${report.status} = 'dismissed'))::int`,
        })
        .from(report)
        .where(and(ne(report.status, "open"), within(report.updatedAt, b))),
      this.db.select({ value: count() }).from(moderationHit).where(within(moderationHit.createdAt, b)),
    ])
    return {
      reportsReceived: byReason.reduce((sum, x) => sum + x.value, 0),
      casesResolved: cases?.resolved ?? 0,
      casesDismissed: cases?.dismissed ?? 0,
      blocked: hits?.value ?? 0,
      byReason: byReason.map((x) => ({ reason: x.reason, count: x.value })),
    }
  }

  /**
   * Ham ilan CSV'si: ilk yayın tarihi aralıkta olan ilanlar (en fazla {@link STATS_CSV_MAX}); noktalı virgül ayraçlı,
   * Excel Türkçe karakterleri doğru açsın diye UTF-8 BOM. Başlıklar Kullanıcılar CSV'si gibi Türkçe.
   */
  async listingsCsv(r: StatsRange): Promise<string> {
    const b = bounds(r)
    const rows = await this.db
      .select({
        no: listing.listingNo,
        title: listing.title,
        type: listing.type,
        status: listing.status,
        species: species.name,
        breed: breed.name,
        city: city.name,
        district: district.name,
        ownerRole: user.role,
        publishedAt: listing.publishedAt,
        closedAt: listing.closedAt,
        views: listing.viewCount,
      })
      .from(listing)
      .innerJoin(user, eq(user.id, listing.ownerId))
      .leftJoin(species, eq(species.id, listing.speciesId))
      .leftJoin(breed, eq(breed.id, listing.breedId))
      .leftJoin(city, eq(city.id, listing.cityId))
      .leftJoin(district, eq(district.id, listing.districtId))
      .where(and(isNull(listing.deletedAt), within(listing.publishedAt, b)))
      .orderBy(asc(listing.publishedAt), asc(listing.listingNo))
      .limit(STATS_CSV_MAX)
    const typeLabel = { adoption: "Sahiplendirme", foster: "Geçici yuva", lost: "Kayıp", found: "Bulunan" }
    const statusLabel: Record<string, string> = {
      draft: "Taslak",
      pending: "Onay bekliyor",
      changes_requested: "Düzeltme istendi",
      rejected: "Reddedildi",
      active: "Yayında",
      adopted: "Sonuçlandı",
      closed: "Kapatıldı",
    }
    const ownerLabel = { user: "Bireysel", admin: "Bireysel", clinic: "Klinik", shelter: "Barınak" }
    const lines = [
      [
        "İlan no",
        "Başlık",
        "İlan türü",
        "Durum",
        "Hayvan",
        "Irk",
        "Şehir",
        "İlçe",
        "Kimden",
        "Yayın",
        "Sonuç / kapanış",
        "Görüntülenme",
      ].join(";"),
      ...rows.map((x) =>
        [
          `PD-${x.no}`,
          x.title,
          typeLabel[x.type],
          x.status === "adopted" && (x.type === "lost" || x.type === "found")
            ? "Kavuştu"
            : x.status === "adopted"
              ? "Sahiplendirildi"
              : (statusLabel[x.status] ?? x.status),
          x.species ? localize(x.species, "tr") : "",
          x.breed ? localize(x.breed, "tr") : "",
          x.city,
          x.district,
          ownerLabel[x.ownerRole],
          istanbulDate(x.publishedAt),
          x.status === "adopted" || x.status === "closed" ? istanbulDate(x.closedAt) : "",
          x.views,
        ]
          .map(cell)
          .join(";")
      ),
    ]
    return `${BOM}${lines.join("\r\n")}\r\n`
  }
}
