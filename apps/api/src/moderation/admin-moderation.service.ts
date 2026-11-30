import { HttpStatus, Injectable } from "@nestjs/common"
import { auditLog, bannedTerm, type Database, moderationHit, moderationRule, normalizeTurkish } from "@pati-dostu/db"
import {
  BANNED_TERMS_PAGE_SIZE,
  type BannedTermInput,
  type BannedTermsQuery,
  type ModerationAreaGroup,
  moderationAreaGroupList,
  moderationAreaGroups,
} from "@pati-dostu/validators"
import { and, asc, count, eq, gte, ilike, inArray, isNull, or, sql } from "drizzle-orm"

import type { AuthSession } from "../auth/auth.js"
import { AppException, ErrorCode } from "../common/errors.js"
import { InjectDb } from "../database/database.module.js"
import { type ModerationArea, ModerationService } from "./moderation.service.js"

type SessionUser = AuthSession["user"]
type DbArea = "listing" | "comment" | "topic" | "reply" | "message" | "contact"

const WEEK_MS = 7 * 86_400_000
/** Kural sırası (tasarım): telefon, e-posta, bağlantı, IBAN, fiyat, tekrar. */
const RULE_ORDER = ["phone", "email", "url", "iban", "price", "duplicate"]

/** ILIKE kalıbında `%` ve `_` düz karakter olsun. */
const likeEscape = (q: string) => q.replace(/[\\%_]/g, (c) => `\\${c}`)

/** Veritabanı alanlarından arayüz gruplarına: grup, bütün alanları açıksa açık sayılır ("Konu" = konu + cevap). */
function toGroups(areas: readonly string[]): ModerationAreaGroup[] {
  return moderationAreaGroupList.filter((g) => moderationAreaGroups[g].every((a) => areas.includes(a)))
}

/** Gruplardan veritabanı alanlarına. */
function toAreas(groups: readonly ModerationAreaGroup[]): DbArea[] {
  return [...new Set(groups.flatMap((g) => moderationAreaGroups[g]))]
}

/**
 * Admin › Sözlük › İçerik filtreleri (5. aşama 8b; tasarım 07-admin/09). Kalıp kuralları: aç/kapat ve alanlar (son 7
 * gündeki engel sayısıyla); yasaklı kelimeler: liste, ekle / düzenle / sil, CSV içe aktarma; "Filtreyi dene"; son 7
 * günde engellenen içerik sayısı (karar: yalnız engellenenler sayılır). Kelime normalize edilerek saklanır (eşleştirme
 * için), admin'in yazdığı hâli `label`'da. Her değişiklikten sonra filtre önbelleği boşaltılır; denetim kaydı yazılır.
 */
@Injectable()
export class AdminModerationService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly moderation: ModerationService
  ) {}

  /** Kurallar (alan gruplarıyla, 7 günlük engel sayısıyla) ve toplam engellenen. */
  async overview() {
    const since = new Date(Date.now() - WEEK_MS)
    const [rules, hits, [total]] = await Promise.all([
      this.db
        .select({
          id: moderationRule.id,
          kind: moderationRule.kind,
          enabled: moderationRule.enabled,
          areas: moderationRule.areas,
        })
        .from(moderationRule)
        .where(isNull(moderationRule.deletedAt)),
      this.db
        .select({ ruleId: moderationHit.ruleId, value: count() })
        .from(moderationHit)
        .where(gte(moderationHit.createdAt, since))
        .groupBy(moderationHit.ruleId),
      this.db.select({ value: count() }).from(moderationHit).where(gte(moderationHit.createdAt, since)),
    ])
    const byRule = new Map(hits.map((h) => [h.ruleId, h.value]))
    return {
      rules: rules
        .sort((a, b) => RULE_ORDER.indexOf(a.kind) - RULE_ORDER.indexOf(b.kind))
        .map((r) => ({
          id: r.id,
          kind: r.kind,
          enabled: r.enabled,
          areas: toGroups(r.areas),
          hits7d: byRule.get(r.id) ?? 0,
        })),
      blocked7d: total?.value ?? 0,
      termHits7d: hits.filter((h) => h.ruleId === null).reduce((n, h) => n + h.value, 0),
    }
  }

  /** Kuralı açar / kapatır ya da alanlarını değiştirir. */
  async updateRule(
    admin: SessionUser,
    id: string,
    input: { enabled?: boolean; areas?: ModerationAreaGroup[] }
  ): Promise<void> {
    const [row] = await this.db
      .select({ areas: moderationRule.areas })
      .from(moderationRule)
      .where(and(eq(moderationRule.id, id), isNull(moderationRule.deletedAt)))
    if (!row) throw this.notFound()
    // "contact" gibi arayüzde gösterilmeyen alanlar korunur.
    const hidden = row.areas.filter((a) => !toAreas(moderationAreaGroupList).includes(a))
    await this.db
      .update(moderationRule)
      .set({
        ...(input.enabled !== undefined ? { enabled: input.enabled } : {}),
        ...(input.areas ? { areas: [...toAreas(input.areas), ...hidden] } : {}),
      })
      .where(eq(moderationRule.id, id))
    this.moderation.invalidate()
    await this.audit(admin, "moderation.rule.update", "moderation_rule", id, input)
  }

  /** Yasaklı kelimeler: arama (yazım ya da sadeleştirilmiş hâl), kategori; kategori sonra yazıma göre; sayılar. */
  async terms(q: BannedTermsQuery) {
    const term = q.q ? `%${likeEscape(q.q)}%` : null
    const termNorm = q.q ? `%${likeEscape(normalizeTurkish(q.q))}%` : null
    const base = isNull(bannedTerm.deletedAt)
    const where = and(
      base,
      q.category ? eq(bannedTerm.category, q.category) : undefined,
      term && termNorm ? or(ilike(bannedTerm.label, term), ilike(bannedTerm.term, termNorm)) : undefined
    )
    const [rows, [total], byCategory] = await Promise.all([
      this.db
        .select({
          id: bannedTerm.id,
          term: bannedTerm.term,
          label: bannedTerm.label,
          category: bannedTerm.category,
          match: bannedTerm.match,
        })
        .from(bannedTerm)
        .where(where)
        .orderBy(asc(bannedTerm.category), asc(sql`coalesce(${bannedTerm.label}, ${bannedTerm.term})`))
        .limit(BANNED_TERMS_PAGE_SIZE)
        .offset((q.page - 1) * BANNED_TERMS_PAGE_SIZE),
      this.db.select({ value: count() }).from(bannedTerm).where(where),
      this.db
        .select({ category: bannedTerm.category, value: count() })
        .from(bannedTerm)
        .where(base)
        .groupBy(bannedTerm.category),
    ])
    const counts = Object.fromEntries(byCategory.map((c) => [c.category, c.value]))
    return {
      items: rows.map((r) => ({ ...r, label: r.label ?? r.term })),
      total: total?.value ?? 0,
      page: q.page,
      pageSize: BANNED_TERMS_PAGE_SIZE,
      counts: { insult: counts.insult ?? 0, sale: counts.sale ?? 0, other: counts.other ?? 0 },
    }
  }

  /** Kelime ekler (sadeleştirilmiş hâli zaten varsa 409 `TERM_EXISTS`). */
  async createTerm(admin: SessionUser, input: BannedTermInput) {
    const term = normalizeTurkish(input.term)
    await this.assertNew(term)
    const [row] = await this.db
      .insert(bannedTerm)
      .values({ term, label: input.term.trim(), category: input.category, match: input.match })
      .returning({ id: bannedTerm.id })
    this.moderation.invalidate()
    await this.audit(admin, "moderation.term.create", "banned_term", row!.id, { term })
    return { id: row!.id }
  }

  /** Kelimeyi düzenler. */
  async updateTerm(admin: SessionUser, id: string, input: BannedTermInput) {
    await this.mustTerm(id)
    const term = normalizeTurkish(input.term)
    await this.assertNew(term, id)
    await this.db
      .update(bannedTerm)
      .set({ term, label: input.term.trim(), category: input.category, match: input.match })
      .where(eq(bannedTerm.id, id))
    this.moderation.invalidate()
    await this.audit(admin, "moderation.term.update", "banned_term", id, { term })
  }

  /** Kelimeyi siler (kalıcı; sayaç satırlarındaki bağ boşalır). */
  async removeTerm(admin: SessionUser, id: string) {
    const row = await this.mustTerm(id)
    await this.db.delete(bannedTerm).where(eq(bannedTerm.id, id))
    this.moderation.invalidate()
    await this.audit(admin, "moderation.term.remove", "banned_term", id, { term: row.term })
  }

  /** CSV içe aktarma: listede olanlar ve tekrarlananlar atlanır; eklenen / atlanan sayısı döner. */
  async importTerms(admin: SessionUser, rows: BannedTermInput[]) {
    const unique = new Map<string, BannedTermInput>()
    for (const r of rows) {
      const term = normalizeTurkish(r.term)
      if (!unique.has(term)) unique.set(term, r)
    }
    const keys = [...unique.keys()]
    const existing = new Set<string>()
    for (let i = 0; i < keys.length; i += 500) {
      const part = await this.db
        .select({ term: bannedTerm.term })
        .from(bannedTerm)
        .where(inArray(bannedTerm.term, keys.slice(i, i + 500)))
      part.forEach((p) => existing.add(p.term))
    }
    const fresh = keys.filter((k) => !existing.has(k))
    if (fresh.length > 0) {
      await this.db.insert(bannedTerm).values(
        fresh.map((term) => {
          const r = unique.get(term)!
          return { term, label: r.term.trim(), category: r.category, match: r.match }
        })
      )
      this.moderation.invalidate()
    }
    await this.audit(admin, "moderation.term.import", "banned_term", admin.id, {
      added: fresh.length,
      skipped: rows.length - fresh.length,
    })
    return { added: fresh.length, skipped: rows.length - fresh.length }
  }

  /** "Filtreyi dene": seçilen alanın kurallarıyla, kaydetmeden ve saymadan. */
  async test(text: string, area: ModerationAreaGroup) {
    const result = await this.moderation.evaluate(moderationAreaGroups[area][0] as ModerationArea, text)
    if (!result) return { blocked: false, reason: null, term: null }
    let term: string | null = null
    if (result.termId) {
      const [row] = await this.db
        .select({ term: bannedTerm.term, label: bannedTerm.label })
        .from(bannedTerm)
        .where(eq(bannedTerm.id, result.termId))
      term = row ? (row.label ?? row.term) : null
    }
    return { blocked: true, reason: result.reason, term }
  }

  // --- Yardımcılar --------------------------------------------------------------------------------------------

  /** Aynı sadeleştirilmiş kelime (silinmişler dahil — benzersiz) varsa 409. */
  private async assertNew(term: string, exceptId?: string) {
    const [row] = await this.db.select({ id: bannedTerm.id }).from(bannedTerm).where(eq(bannedTerm.term, term))
    if (row && row.id !== exceptId) {
      throw new AppException(HttpStatus.CONFLICT, ErrorCode.TERM_EXISTS, "Bu kelime zaten listede.")
    }
  }

  /** Kelime var mı (yoksa 404). */
  private async mustTerm(id: string) {
    const [row] = await this.db
      .select()
      .from(bannedTerm)
      .where(and(eq(bannedTerm.id, id), isNull(bannedTerm.deletedAt)))
    if (!row) throw this.notFound()
    return row
  }

  /** 404. */
  private notFound() {
    return new AppException(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND, "Kayıt bulunamadı.")
  }

  /** Denetim kaydı. */
  private async audit(admin: SessionUser, action: string, entity: string, entityId: string, diff: object) {
    await this.db
      .insert(auditLog)
      .values({ actorId: admin.id, action, entity, entityId, diff: diff as Record<string, unknown> })
  }
}
