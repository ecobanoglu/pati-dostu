import { randomUUID } from "node:crypto"

import { HttpStatus, Injectable } from "@nestjs/common"
import { type Database, localize, post, postCategory } from "@pati-dostu/db"
import { and, asc, count, desc, eq, isNotNull, isNull, max, or, sql } from "drizzle-orm"

import { AppException, ErrorCode } from "../common/errors.js"
import { env } from "../config/env.js"
import { InjectDb } from "../database/database.module.js"
import { AdminPostsService, POST_MEDIA_PREFIX, unreviewedAgentDraft } from "../posts/admin-posts.service.js"
import { RateLimitService } from "../redis/rate-limit.service.js"
import { StorageService } from "../storage/storage.service.js"
import { type CommonsPhoto, CommonsService } from "./commons.service.js"
import type { AgentContext, AgentDraft, AgentDraftResult } from "./content-agent.dto.js"

/** Bu benzerliğin üstündeki başlık (pg_trgm) aynı konu sayılır. */
const SIMILAR_TITLE = 0.6

/**
 * İçerik ajanı: zamanlanmış bulut görevi günde birkaç kez blog / haber **taslağı** gönderir; yayın kararı her zaman
 * admin'indir. Ajan yayınlayamaz, düzenleyemez, silemez ve kullanıcı verisi göremez. Kurulum: docs/icerik-ajani.md.
 */
@Injectable()
export class ContentAgentService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly posts: AdminPostsService,
    private readonly commons: CommonsService,
    private readonly storage: StorageService,
    private readonly rateLimit: RateLimitService
  ) {}

  /** Konu seçimi için bilgiler: kategoriler (ne kadar işlendi), son yazılar, bekleyen taslak sayısı. */
  async context(): Promise<AgentContext> {
    const [categories, recent, [pending]] = await Promise.all([
      this.db
        .select({
          type: postCategory.type,
          slug: postCategory.slug,
          name: postCategory.name,
          posts: count(post.id),
          lastAt: max(post.createdAt),
        })
        .from(postCategory)
        .leftJoin(post, and(eq(post.categoryId, postCategory.id), isNull(post.deletedAt)))
        .where(isNull(postCategory.deletedAt))
        .groupBy(postCategory.id)
        .orderBy(asc(postCategory.type), asc(postCategory.sortOrder)),
      this.db
        .select({
          type: post.type,
          title: post.title,
          category: postCategory.slug,
          status: post.status,
          deletedAt: post.deletedAt,
          sourceUrl: post.sourceUrl,
          createdAt: post.createdAt,
        })
        .from(post)
        .leftJoin(postCategory, eq(postCategory.id, post.categoryId))
        .orderBy(desc(post.createdAt))
        .limit(300),
      this.db.select({ value: count() }).from(post).where(unreviewedAgentDraft),
    ])
    return {
      today: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date()),
      pendingDrafts: pending?.value ?? 0,
      categories: categories.map((c) => ({
        type: c.type,
        slug: c.slug,
        name: localize(c.name, "tr"),
        posts: c.posts,
        lastAt: c.lastAt?.toISOString() ?? null,
      })),
      recent: recent.map((r) => ({
        type: r.type,
        title: r.title,
        category: r.category,
        status: r.deletedAt ? "rejected" : r.status === "draft" ? "draft" : "published",
        sourceUrl: r.sourceUrl,
        createdAt: r.createdAt.toISOString(),
      })),
    }
  }

  /** Kapak adayları (Wikimedia Commons); daha önce kullanılan fotoğraflar çıkarılır. */
  async photos(query: string): Promise<CommonsPhoto[]> {
    const used = await this.db.select({ credit: post.coverCredit }).from(post).where(isNotNull(post.coverCredit))
    return this.commons.search(query, new Set(used.flatMap((u) => (u.credit ? [u.credit.file] : []))))
  }

  /** Taslağı kaydeder: kategori, tekrar ve günlük sınır denetiminden sonra kapak indirilir. */
  async createDraft(input: AgentDraft): Promise<AgentDraftResult> {
    const [category] = await this.db
      .select({ id: postCategory.id })
      .from(postCategory)
      .where(
        and(eq(postCategory.slug, input.category), eq(postCategory.type, input.type), isNull(postCategory.deletedAt))
      )
    if (!category) throw new AppException(HttpStatus.BAD_REQUEST, ErrorCode.CATEGORY_INVALID, "Kategori geçersiz.")

    // Silinenler de sayılır: admin'in istemediği konu yeniden gelmesin.
    const [duplicate] = await this.db
      .select({ title: post.title })
      .from(post)
      .where(
        or(
          sql`similarity(lower(${post.title}), lower(${input.title})) > ${SIMILAR_TITLE}`,
          input.sourceUrl ? eq(post.sourceUrl, input.sourceUrl) : undefined
        )
      )
      .limit(1)
    if (duplicate) {
      throw new AppException(HttpStatus.CONFLICT, ErrorCode.DRAFT_DUPLICATE, "Bu konuda yazı zaten var.", {
        title: duplicate.title,
      })
    }
    await this.rateLimit.consume("agentDraft", "content-agent")

    const photo = input.coverFile ? await this.commons.download(input.coverFile) : null
    const coverKey = photo ? `${POST_MEDIA_PREFIX}/${randomUUID()}.jpg` : null
    if (photo && coverKey) await this.storage.saveImage(coverKey, photo.body, "image/jpeg")
    const saved = await this.posts.createAgentDraft(
      {
        type: input.type,
        status: "draft",
        title: input.title,
        excerpt: input.excerpt,
        content: input.content,
        coverKey,
        categoryId: category.id,
        tags: input.tags,
        featured: false,
        country: input.country,
        sourceName: input.sourceName ?? null,
        sourceUrl: input.sourceUrl,
      },
      photo?.credit ?? null
    )
    return { id: saved.id, title: saved.title, slug: saved.slug, editUrl: `${env.WEB_URL}/admin/yazilar/${saved.id}` }
  }
}
