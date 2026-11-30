import { z } from "zod"

import { ValidationCode as C } from "./codes.js"

/** Hazır kalıp kuralları (moderation_rule_kind). */
export const moderationRuleKinds = ["phone", "email", "url", "iban", "price", "duplicate"] as const
export type ModerationRuleKind = (typeof moderationRuleKinds)[number]

/**
 * Arayüzde seçilebilen alan grupları ve veritabanı alanları: "Konu" topluluk konusu + cevabı birlikte açar/kapatır,
 * "İlan" profil metnini de kapsar (API'de profil ilan kurallarını kullanır). İletişim formu henüz yok.
 */
export const moderationAreaGroups = {
  listing: ["listing"],
  comment: ["comment"],
  topic: ["topic", "reply"],
  message: ["message"],
} as const
export type ModerationAreaGroup = keyof typeof moderationAreaGroups
export const moderationAreaGroupList = Object.keys(moderationAreaGroups) as ModerationAreaGroup[]

/** Yasaklı kelime kategorileri ve eşleşme türleri. */
export const bannedTermCategories = ["insult", "sale", "other"] as const
export const termMatches = ["exact", "contains"] as const

/** Admin › İçerik filtreleri: yasaklı kelime listesinde sayfa boyu. */
export const BANNED_TERMS_PAGE_SIZE = 50
/** CSV içe aktarmada en fazla satır. */
export const BANNED_TERMS_IMPORT_MAX = 2000

/** PATCH /admin/moderation/rules/{id}: aç/kapat ve alanlar (gruplar). */
export const updateModerationRuleSchema = z
  .object({
    enabled: z.boolean().optional(),
    areas: z.array(z.enum(moderationAreaGroupList)).max(4).optional(),
  })
  .refine((v) => v.enabled !== undefined || v.areas !== undefined, { message: C.REQUIRED })

/** Yasaklı kelime / ifade: 2–60 karakter. */
const termText = z.string().trim().min(2, C.TERM_TOO_SHORT).max(60, C.TERM_TOO_LONG)

export const bannedTermSchema = z.object({
  term: termText,
  category: z.enum(bannedTermCategories),
  match: z.enum(termMatches),
})
export type BannedTermInput = z.infer<typeof bannedTermSchema>

/** POST /admin/moderation/terms/import: çözümlenmiş CSV satırları (geçersiz satırlar istemcide ayıklanır). */
export const importBannedTermsSchema = z.object({
  rows: z.array(bannedTermSchema).min(1).max(BANNED_TERMS_IMPORT_MAX),
})

/** GET /admin/moderation/terms: arama, kategori, sayfa. */
export const bannedTermsQuerySchema = z.object({
  q: z.string().trim().max(60).optional(),
  category: z.enum(bannedTermCategories).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
})
export type BannedTermsQuery = z.infer<typeof bannedTermsQuerySchema>

/** POST /admin/moderation/test ("Filtreyi dene"): metin ve hangi alanın kurallarıyla deneneceği. */
export const moderationTestSchema = z.object({
  text: z.string().trim().min(1, C.REQUIRED).max(5000),
  area: z.enum(moderationAreaGroupList),
})
