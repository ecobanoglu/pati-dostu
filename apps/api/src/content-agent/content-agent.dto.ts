import {
  countryCodes,
  POST_CONTENT_MAX,
  POST_EXCERPT_MAX,
  POST_TITLE_MIN,
  postPlainText,
  type PostNode,
  postTypes,
  postWordCount,
} from "@pati-dostu/validators"
import { createZodDto } from "nestjs-zod"
import { z } from "zod"

/** Taslakta en az kelime: rehber yazı daha uzun, haber özeti kısa olabilir. */
const MIN_WORDS = { blog: 350, news: 120 } as const

/**
 * POST /content-agent/drafts gövdesi. Editör taslağından sıkıdır: yazı admin'in önüne yayına hazır gelmeli. Hata
 * iletileri ajanın düzeltebilmesi için açıklayıcıdır (arayüzde gösterilmez).
 */
const agentDraftSchema = z
  .object({
    type: z.enum(postTypes),
    title: z.string().trim().min(POST_TITLE_MIN).max(110),
    excerpt: z.string().trim().min(50).max(POST_EXCERPT_MAX),
    /** Kategori adres parçası (GET /content-agent/context › categories). */
    category: z.string().trim().min(1).max(60),
    tags: z.array(z.string().trim().min(2).max(30)).min(2).max(6),
    /** Tiptap belgesi: paragraph, heading (2/3), bulletList, orderedList, blockquote, callout; görsel olmaz. */
    content: z
      .record(z.string(), z.unknown())
      .refine((d) => JSON.stringify(d).length <= POST_CONTENT_MAX, "content çok büyük"),
    /** Haberde zorunlu: ISO ülke kodu ve özgün haberin adı / adresi. */
    country: z.enum(countryCodes).nullish(),
    sourceName: z.string().trim().min(2).max(100).nullish(),
    sourceUrl: z
      .string()
      .trim()
      .max(500)
      .regex(/^https:\/\/\S+$/i, "https adresi olmalı")
      .nullish(),
    /** Wikimedia Commons dosya adı (GET /content-agent/photos › file). */
    coverFile: z.string().trim().min(5).max(250).nullish(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message })
    const words = postWordCount(v.content)
    if (words < MIN_WORDS[v.type]) issue("content", `en az ${MIN_WORDS[v.type]} kelime olmalı (${words})`)
    if (/\*\*|\]\(|(^|\s)#{2,6} /.test(postPlainText(v.content as PostNode))) {
      issue("content", "Markdown işareti var; kalın ve bağlantı için marks, başlık için heading kullanın")
    }
    if (v.type === "news") {
      for (const key of ["country", "sourceName", "sourceUrl"] as const) if (!v[key]) issue(key, "haberde zorunlu")
    }
  })
export type AgentDraft = z.infer<typeof agentDraftSchema>
export class AgentDraftDto extends createZodDto(agentDraftSchema) {}

export class AgentPhotosQueryDto extends createZodDto(z.object({ q: z.string().trim().min(2).max(100) })) {}

const agentContextSchema = z
  .object({
    /** İstanbul tarihi (YYYY-AA-GG). */
    today: z.string(),
    /** Admin'in henüz yayınlamadığı / silmediği ajan taslakları. */
    pendingDrafts: z.number().int(),
    categories: z.array(
      z.object({
        type: z.enum(postTypes),
        slug: z.string(),
        name: z.string(),
        /** Kategorideki yazı sayısı (taslaklar dahil) ve son yazının tarihi: en az işlenen kategori seçilsin. */
        posts: z.number().int(),
        lastAt: z.iso.datetime().nullable(),
      })
    ),
    /** Son 300 yazı (taslaklar ve admin'in sildikleri dahil): aynı konu yeniden önerilmesin. */
    recent: z.array(
      z.object({
        type: z.enum(postTypes),
        title: z.string(),
        category: z.string().nullable(),
        status: z.enum(["published", "draft", "rejected"]),
        sourceUrl: z.string().nullable(),
        createdAt: z.iso.datetime(),
      })
    ),
  })
  .meta({ id: "AgentContext" })
export type AgentContext = z.infer<typeof agentContextSchema>
export class AgentContextDto extends createZodDto(agentContextSchema) {}

const agentPhotosSchema = z
  .object({
    items: z.array(
      z.object({
        file: z.string(),
        previewUrl: z.string(),
        width: z.number().int(),
        height: z.number().int(),
        author: z.string(),
        license: z.string(),
      })
    ),
  })
  .meta({ id: "AgentPhotos" })
export class AgentPhotosDto extends createZodDto(agentPhotosSchema) {}

const agentDraftResultSchema = z
  .object({
    id: z.uuid(),
    title: z.string(),
    slug: z.string(),
    /** Admin'in taslağı açacağı adres. */
    editUrl: z.string(),
  })
  .meta({ id: "AgentDraftResult" })
export type AgentDraftResult = z.infer<typeof agentDraftResultSchema>
export class AgentDraftResultDto extends createZodDto(agentDraftResultSchema) {}
