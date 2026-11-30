import { createHash } from "node:crypto"

import { HttpStatus, Injectable, Logger } from "@nestjs/common"
import { auditLog, contactMessage, type Database, listing, user } from "@pati-dostu/db"
import {
  type AdminContactQuery,
  CONTACT_PAGE_SIZE,
  type ContactFormInput,
  type ContactStatus,
  parseListingRef,
} from "@pati-dostu/validators"
import { and, count, desc, eq, isNull } from "drizzle-orm"

import type { AuthSession } from "../auth/auth.js"
import { AppException, ErrorCode } from "../common/errors.js"
import { env } from "../config/env.js"
import { InjectDb } from "../database/database.module.js"
import { MailService } from "../mail/mail.service.js"
import { contactInboxMail } from "../mail/templates.js"
import { ModerationService } from "../moderation/moderation.service.js"
import { RateLimitService } from "../redis/rate-limit.service.js"
import type { AdminContactDetail, AdminContactPage } from "./contact.dto.js"

type SessionUser = AuthSession["user"]

/** İstemcinin IP adresi (Vercel ya da vekil arkasında `x-forwarded-for` başlığının ilk değeri). */
export function clientIp(headers: Record<string, string | string[] | undefined>, fallback?: string): string {
  const forwarded = headers["x-forwarded-for"]
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim()
  return first || fallback || "unknown"
}

/**
 * İletişim formu (6. aşama 1b). Gönderim: istek sınırı (saatte 5; üyede kullanıcı, misafirde IP adresinin özeti —
 * IP saklanmaz), içerik filtresi (`contact` alanı: yasaklı kelimeler + admin'in açtığı kurallar), kayıt, gelen
 * kutusuna e-posta (yanıt adresi gönderen). E-posta gönderilemezse mesaj yine kaydedilir (admin kutusunda görünür).
 * Admin: liste (Yeni / Okundu / Yanıtlandı), ayrıntı (açılınca "yeni" → "okundu"), durum değiştirme, yumuşak silme.
 */
@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name)

  constructor(
    @InjectDb() private readonly db: Database,
    private readonly mail: MailService,
    private readonly moderation: ModerationService,
    private readonly rateLimit: RateLimitService
  ) {}

  /** Formu kaydeder ve gelen kutusuna iletir. */
  async submit(input: ContactFormInput, me: SessionUser | null, ip: string): Promise<void> {
    // Misafirde sayaç anahtarı IP adresinin özeti: adresin kendisi Redis'e de yazılmaz.
    const key = me ? me.id : `guest:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`
    await this.rateLimit.consume("contact", key)
    const text = { name: input.name, message: input.message }
    await this.moderation.assertAllowed("contact", key, text)

    const listingNo = input.listing ? parseListingRef(input.listing) : null
    const [row] = await this.db
      .insert(contactMessage)
      .values({
        topic: input.topic,
        name: input.name,
        email: input.email.toLowerCase(),
        message: input.message,
        listingNo,
        userId: me?.id ?? null,
      })
      .returning({ id: contactMessage.id })
    await this.moderation.remember("contact", key, text)
    if (!row) return

    try {
      await this.mail.send(
        contactInboxMail({
          to: env.CONTACT_INBOX_EMAIL,
          id: row.id,
          topic: input.topic,
          name: input.name,
          email: input.email,
          message: input.message,
          listingNo,
          member: Boolean(me),
          webUrl: env.WEB_URL,
        })
      )
    } catch (error) {
      this.logger.error(`İletişim e-postası gönderilemedi (${row.id}): ${String(error)}`)
    }
  }

  /** Admin listesi: durum sekmesi (en yeni önce), sayfa, sekme sayıları. */
  async list(q: AdminContactQuery): Promise<AdminContactPage> {
    const live = isNull(contactMessage.deletedAt)
    const inTab = and(live, eq(contactMessage.status, q.status))
    const [rows, [total], counts] = await Promise.all([
      this.db
        .select({
          id: contactMessage.id,
          topic: contactMessage.topic,
          name: contactMessage.name,
          email: contactMessage.email,
          message: contactMessage.message,
          listingNo: contactMessage.listingNo,
          userId: contactMessage.userId,
          status: contactMessage.status,
          createdAt: contactMessage.createdAt,
        })
        .from(contactMessage)
        .where(inTab)
        .orderBy(desc(contactMessage.createdAt), desc(contactMessage.id))
        .limit(CONTACT_PAGE_SIZE)
        .offset((q.page - 1) * CONTACT_PAGE_SIZE),
      this.db.select({ value: count() }).from(contactMessage).where(inTab),
      this.db
        .select({ status: contactMessage.status, value: count() })
        .from(contactMessage)
        .where(live)
        .groupBy(contactMessage.status),
    ])
    const of = (s: ContactStatus) => counts.find((c) => c.status === s)?.value ?? 0
    return {
      items: rows.map((r) => ({
        id: r.id,
        topic: r.topic,
        name: r.name,
        email: r.email,
        excerpt: r.message.length > 160 ? `${r.message.slice(0, 159).trimEnd()}…` : r.message,
        listingNo: r.listingNo,
        member: r.userId !== null,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      })),
      total: total?.value ?? 0,
      page: q.page,
      pageSize: CONTACT_PAGE_SIZE,
      counts: { new: of("new"), read: of("read"), replied: of("replied") },
    }
  }

  /** Ayrıntı; "yeni" mesaj açılınca "okundu" olur (admin bir kez bakınca kutuda yeni sayılmaz). */
  async detail(admin: SessionUser, id: string): Promise<AdminContactDetail> {
    const [row] = await this.db
      .select({ c: contactMessage, userName: user.name, userRole: user.role, userDeleted: user.deletedAt })
      .from(contactMessage)
      .leftJoin(user, eq(user.id, contactMessage.userId))
      .where(and(eq(contactMessage.id, id), isNull(contactMessage.deletedAt)))
    if (!row) throw this.notFound()
    let { status, updatedAt } = row.c
    if (status === "new") {
      const [updated] = await this.db
        .update(contactMessage)
        .set({ status: "read" })
        .where(eq(contactMessage.id, id))
        .returning({ status: contactMessage.status, updatedAt: contactMessage.updatedAt })
      if (updated) ({ status, updatedAt } = updated)
      await this.audit(admin.id, "contact.read", id, { status: "read" })
    }
    const [linked] = row.c.listingNo
      ? await this.db
          .select({ no: listing.listingNo, title: listing.title, slug: listing.slug, status: listing.status })
          .from(listing)
          .where(and(eq(listing.listingNo, row.c.listingNo), isNull(listing.deletedAt)))
      : []
    return {
      id: row.c.id,
      topic: row.c.topic,
      name: row.c.name,
      email: row.c.email,
      message: row.c.message,
      listingNo: row.c.listingNo,
      member: row.c.userId !== null,
      status,
      createdAt: row.c.createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
      user:
        row.c.userId && row.userName && !row.userDeleted
          ? { id: row.c.userId, name: row.userName, role: row.userRole ?? "user" }
          : null,
      listing: linked ?? null,
    }
  }

  /** Durum değiştir (okundu / yanıtlandı / yeniden yeni). */
  async setStatus(admin: SessionUser, id: string, status: ContactStatus): Promise<void> {
    const [row] = await this.db
      .update(contactMessage)
      .set({ status })
      .where(and(eq(contactMessage.id, id), isNull(contactMessage.deletedAt)))
      .returning({ id: contactMessage.id })
    if (!row) throw this.notFound()
    await this.audit(admin.id, "contact.status", id, { status })
  }

  /** Yumuşak siler (kutudan kalkar). */
  async remove(admin: SessionUser, id: string): Promise<void> {
    const [row] = await this.db
      .update(contactMessage)
      .set({ deletedAt: new Date() })
      .where(and(eq(contactMessage.id, id), isNull(contactMessage.deletedAt)))
      .returning({ id: contactMessage.id })
    if (!row) throw this.notFound()
    await this.audit(admin.id, "contact.delete", id, {})
  }

  /** Yönetim işlemleri denetim kaydına yazılır. */
  private async audit(actorId: string, action: string, entityId: string, diff: object) {
    await this.db
      .insert(auditLog)
      .values({ actorId, action, entity: "contact", entityId, diff: diff as Record<string, unknown> })
  }

  /** 404. */
  private notFound() {
    return new AppException(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND, "Mesaj bulunamadı.")
  }
}
