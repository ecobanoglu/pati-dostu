import {
  bannedTermCategories,
  bannedTermSchema,
  bannedTermsQuerySchema,
  importBannedTermsSchema,
  moderationAreaGroupList,
  moderationRuleKinds,
  moderationTestSchema,
  termMatches,
  updateModerationRuleSchema,
} from "@pati-dostu/validators"
import { createZodDto } from "nestjs-zod"
import { z } from "zod"

export class UpdateModerationRuleDto extends createZodDto(updateModerationRuleSchema) {}
export class BannedTermDto extends createZodDto(bannedTermSchema) {}
export class ImportBannedTermsDto extends createZodDto(importBannedTermsSchema) {}
export class BannedTermsQueryDto extends createZodDto(bannedTermsQuerySchema) {}
export class ModerationTestDto extends createZodDto(moderationTestSchema) {}
export class ModerationIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}

const overviewSchema = z
  .object({
    rules: z.array(
      z.object({
        id: z.uuid(),
        kind: z.enum(moderationRuleKinds),
        enabled: z.boolean(),
        areas: z.array(z.enum(moderationAreaGroupList)),
        /** Son 7 günde bu kuralla engellenen içerik. */
        hits7d: z.number().int(),
      })
    ),
    /** Son 7 günde engellenen toplam içerik (kurallar + yasaklı kelimeler). */
    blocked7d: z.number().int(),
    /** Son 7 günde yasaklı kelimeyle engellenen. */
    termHits7d: z.number().int(),
  })
  .meta({ id: "ModerationOverview" })
export class ModerationOverviewDto extends createZodDto(overviewSchema) {}

const termPageSchema = z
  .object({
    items: z.array(
      z.object({
        id: z.uuid(),
        /** Sadeleştirilmiş hâli (eşleştirmede kullanılır). */
        term: z.string(),
        /** Admin'in yazdığı hâli. */
        label: z.string(),
        category: z.enum(bannedTermCategories),
        match: z.enum(termMatches),
      })
    ),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
    counts: z.object({ insult: z.number().int(), sale: z.number().int(), other: z.number().int() }),
  })
  .meta({ id: "BannedTermPage" })
export class BannedTermPageDto extends createZodDto(termPageSchema) {}

const createdSchema = z.object({ id: z.uuid() }).meta({ id: "BannedTermCreated" })
export class BannedTermCreatedDto extends createZodDto(createdSchema) {}

const importResultSchema = z
  .object({ added: z.number().int(), skipped: z.number().int() })
  .meta({ id: "BannedTermImportResult" })
export class ImportResultDto extends createZodDto(importResultSchema) {}

const testResultSchema = z
  .object({
    blocked: z.boolean(),
    /** Engellenme nedeni: phone, email, url, iban, price, banned_term. */
    reason: z.string().nullable(),
    /** Yasaklı kelimede eşleşen kelime. */
    term: z.string().nullable(),
  })
  .meta({ id: "ModerationTestResult" })
export class ModerationTestResultDto extends createZodDto(testResultSchema) {}
