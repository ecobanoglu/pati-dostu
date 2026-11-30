import { HttpStatus, Injectable } from "@nestjs/common"
import {
  auditLog,
  breed,
  city,
  type Database,
  district,
  forumCategory,
  forumTopic,
  listing,
  type LocalizedText,
  post,
  postCategory,
  rejectionReason,
  slugify,
  species,
} from "@pati-dostu/db"
import type { z } from "zod"
import type {
  createBreedSchema,
  createForumCategorySchema,
  createPostCategorySchema,
  createRejectionReasonSchema,
  createSpeciesSchema,
  LocalizedNameInput,
  updateBreedSchema,
  updateForumCategorySchema,
  updatePostCategorySchema,
  updateRejectionReasonSchema,
  updateSpeciesSchema,
} from "@pati-dostu/validators"
import { and, asc, eq, inArray, isNull, ne, sql } from "drizzle-orm"

import type { AuthSession } from "../auth/auth.js"
import { AppException, ErrorCode } from "../common/errors.js"
import { InjectDb } from "../database/database.module.js"

type SessionUser = AuthSession["user"]
type In<T extends z.ZodType> = z.infer<T>

/** "Melez / Bilinmiyor" (yeni türle birlikte eklenir; seed ile aynı). */
const MIXED_NAME: LocalizedText = { tr: "Melez / Bilinmiyor", en: "Mixed / Unknown" }
/** Konu ve topluluk kategorisi aynı adres parçasını paylaşır; bunlar kategori olamaz (web: /topluluk/soru-sor). */
const RESERVED_FORUM_SLUGS = ["soru-sor", "ask"]

/** Dile göre ad: boş İngilizce alanı saklanmaz (çevirisi yoksa Türkçe gösterilir). */
const toLocalized = (n: { tr: string; en?: string }): LocalizedText =>
  n.en?.trim() ? { tr: n.tr.trim(), en: n.en.trim() } : { tr: n.tr.trim() }

/** Türkçe alfabetik karşılaştırma. */
const trCompare = (a: string, b: string) => a.localeCompare(b, "tr")

// Alt sorgularda dış tablonun kimliği açıkça yazılır (Drizzle tek tablolu sorguda tablo adını atlayabilir).
const SPECIES_ID = sql.raw('"species"."id"')
const BREED_ID = sql.raw('"breed"."id"')
const FORUM_CATEGORY_ID = sql.raw('"forum_category"."id"')
const POST_CATEGORY_ID = sql.raw('"post_category"."id"')
const CITY_ID = sql.raw('"city"."id"')
const DISTRICT_ID = sql.raw('"district"."id"')

/**
 * Admin › Sözlük (5. aşama 8a): türler ve ırklar, topluluk ve blog/haber kategorileri, il/ilçe, ilan red gerekçeleri.
 * Kararlar: adres parçası (slug) oluşturulurken verilir (boşsa addan) ve sonra değişmez — bağlantılar ve süzgeç
 * adresleri kırılmasın; kullanılan kayıt silinemez (`DICTIONARY_IN_USE`) — ırk ve gerekçe pasife alınır; "Melez /
 * Bilinmiyor" sabittir; 81 il salt okunur, ilçe eklenir / adı düzeltilir / kullanılmıyorsa silinir. Her değişiklik
 * denetim kaydına yazılır.
 */
@Injectable()
export class AdminDictionaryService {
  constructor(@InjectDb() private readonly db: Database) {}

  // --- Türler ve ırklar -------------------------------------------------------------------------------------

  /** Türler (sırasıyla), ırk ve ilan sayılarıyla. */
  async species() {
    return this.db
      .select({
        id: species.id,
        slug: species.slug,
        name: species.name,
        icon: species.icon,
        sortOrder: species.sortOrder,
        breedCount: sql<number>`(select count(*)::int from breed b where b.species_id = ${SPECIES_ID} and b.deleted_at is null and not b.is_mixed)`,
        listingCount: sql<number>`(select count(*)::int from listing l where l.species_id = ${SPECIES_ID} and l.deleted_at is null)`,
      })
      .from(species)
      .where(isNull(species.deletedAt))
      .orderBy(asc(species.sortOrder), asc(species.createdAt))
  }

  /** Tür ekler (sonuna) ve "Melez / Bilinmiyor" ırkını oluşturur. */
  async createSpecies(admin: SessionUser, input: In<typeof createSpeciesSchema>) {
    const slug = await this.slug(input.slug, input.name, (s) => this.taken(species, eq(species.slug, s)))
    const [max] = await this.db.select({ v: sql<number>`coalesce(max(${species.sortOrder}), 0)::int` }).from(species)
    const id = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(species)
        .values({ name: toLocalized(input.name), slug, icon: input.icon ?? null, sortOrder: (max?.v ?? 0) + 1 })
        .returning({ id: species.id })
      await tx.insert(breed).values({ speciesId: row!.id, name: MIXED_NAME, slug: "melez", isMixed: true })
      return row!.id
    })
    await this.audit(admin, "dictionary.species.create", "species", id, { slug })
    return { id, slug }
  }

  /** Tür adı / ikonu. */
  async updateSpecies(admin: SessionUser, id: string, input: In<typeof updateSpeciesSchema>) {
    await this.must(species, id)
    await this.db
      .update(species)
      .set({
        ...(input.name ? { name: toLocalized(input.name) } : {}),
        ...(input.icon !== undefined ? { icon: input.icon } : {}),
      })
      .where(eq(species.id, id))
    await this.audit(admin, "dictionary.species.update", "species", id, input)
  }

  /** Türlerin sırası. */
  async orderSpecies(admin: SessionUser, ids: string[]) {
    await this.order(species, ids, isNull(species.deletedAt))
    await this.audit(admin, "dictionary.species.order", "species", ids[0]!, { ids })
  }

  /** Bir türün ırkları: "Melez / Bilinmiyor" başta, sonra sıra ve Türkçe ada göre; ilan sayılarıyla. */
  async breeds(speciesId: string) {
    await this.must(species, speciesId)
    const rows = await this.db
      .select({
        id: breed.id,
        slug: breed.slug,
        name: breed.name,
        size: breed.size,
        isMixed: breed.isMixed,
        active: breed.active,
        sortOrder: breed.sortOrder,
        listingCount: sql<number>`(select count(*)::int from listing l where l.breed_id = ${BREED_ID} and l.deleted_at is null)`,
      })
      .from(breed)
      .where(and(eq(breed.speciesId, speciesId), isNull(breed.deletedAt)))
    return rows.sort(
      (a, b) => Number(b.isMixed) - Number(a.isMixed) || a.sortOrder - b.sortOrder || trCompare(a.name.tr, b.name.tr)
    )
  }

  /** Irk ekler (sonuna). */
  async createBreed(admin: SessionUser, speciesId: string, input: In<typeof createBreedSchema>) {
    await this.must(species, speciesId)
    const slug = await this.slug(input.slug, input.name, (s) =>
      this.taken(breed, and(eq(breed.speciesId, speciesId), eq(breed.slug, s)))
    )
    const [max] = await this.db
      .select({ v: sql<number>`coalesce(max(${breed.sortOrder}), 0)::int` })
      .from(breed)
      .where(eq(breed.speciesId, speciesId))
    const [row] = await this.db
      .insert(breed)
      .values({
        speciesId,
        name: toLocalized(input.name),
        slug,
        size: input.size ?? null,
        sortOrder: (max?.v ?? 0) + 1,
      })
      .returning({ id: breed.id })
    await this.audit(admin, "dictionary.breed.create", "breed", row!.id, { speciesId, slug })
    return { id: row!.id, slug }
  }

  /** Irk adı / boyutu / aktifliği ("Melez" sabit). */
  async updateBreed(admin: SessionUser, id: string, input: In<typeof updateBreedSchema>) {
    const row = await this.must(breed, id)
    if (row.isMixed) throw this.mixedFixed()
    await this.db
      .update(breed)
      .set({
        ...(input.name ? { name: toLocalized(input.name) } : {}),
        ...(input.size !== undefined ? { size: input.size } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
      })
      .where(eq(breed.id, id))
    await this.audit(admin, "dictionary.breed.update", "breed", id, input)
  }

  /** Irkı siler (yumuşak) — ilanı yoksa; varsa pasife alınmalı. */
  async removeBreed(admin: SessionUser, id: string) {
    const row = await this.must(breed, id)
    if (row.isMixed) throw this.mixedFixed()
    await this.assertUnused(listing, and(eq(listing.breedId, id), isNull(listing.deletedAt)))
    await this.db.update(breed).set({ deletedAt: new Date() }).where(eq(breed.id, id))
    await this.audit(admin, "dictionary.breed.remove", "breed", id, {})
  }

  /** Irkların sırası ("Melez" hariç kimlikler). */
  async orderBreeds(admin: SessionUser, speciesId: string, ids: string[]) {
    await this.must(species, speciesId)
    await this.order(breed, ids, and(eq(breed.speciesId, speciesId), eq(breed.isMixed, false), isNull(breed.deletedAt)))
    await this.audit(admin, "dictionary.breed.order", "species", speciesId, { ids })
  }

  // --- Topluluk kategorileri ---------------------------------------------------------------------------------

  /** Topluluk kategorileri (sırasıyla), görünen konu sayılarıyla. */
  async forumCategories() {
    return this.db
      .select({
        id: forumCategory.id,
        slug: forumCategory.slug,
        name: forumCategory.name,
        description: forumCategory.description,
        sortOrder: forumCategory.sortOrder,
        count: sql<number>`(select count(*)::int from forum_topic t where t.category_id = ${FORUM_CATEGORY_ID} and t.deleted_at is null)`,
      })
      .from(forumCategory)
      .where(isNull(forumCategory.deletedAt))
      .orderBy(asc(forumCategory.sortOrder), asc(forumCategory.createdAt))
  }

  /** Topluluk kategorisi ekler; adres parçası bir konununkiyle ya da ayrılmış adla çakışamaz. */
  async createForumCategory(admin: SessionUser, input: In<typeof createForumCategorySchema>) {
    const slug = await this.slug(input.slug, input.name, async (s) => {
      if (RESERVED_FORUM_SLUGS.includes(s)) return true
      return (
        (await this.taken(forumCategory, eq(forumCategory.slug, s))) ||
        (await this.taken(forumTopic, eq(forumTopic.slug, s)))
      )
    })
    const [max] = await this.db
      .select({ v: sql<number>`coalesce(max(${forumCategory.sortOrder}), 0)::int` })
      .from(forumCategory)
    const [row] = await this.db
      .insert(forumCategory)
      .values({
        name: toLocalized(input.name),
        description: input.description?.tr ? toLocalized(input.description) : null,
        slug,
        sortOrder: (max?.v ?? 0) + 1,
      })
      .returning({ id: forumCategory.id })
    await this.audit(admin, "dictionary.forum_category.create", "forum_category", row!.id, { slug })
    return { id: row!.id, slug }
  }

  /** Topluluk kategorisinin adı / açıklaması. */
  async updateForumCategory(admin: SessionUser, id: string, input: In<typeof updateForumCategorySchema>) {
    await this.must(forumCategory, id)
    await this.db
      .update(forumCategory)
      .set({
        ...(input.name ? { name: toLocalized(input.name) } : {}),
        ...(input.description ? { description: input.description.tr ? toLocalized(input.description) : null } : {}),
      })
      .where(eq(forumCategory.id, id))
    await this.audit(admin, "dictionary.forum_category.update", "forum_category", id, input)
  }

  /** Topluluk kategorisini siler — içinde konu yoksa. */
  async removeForumCategory(admin: SessionUser, id: string) {
    await this.must(forumCategory, id)
    await this.assertUnused(forumTopic, and(eq(forumTopic.categoryId, id), isNull(forumTopic.deletedAt)))
    await this.db.update(forumCategory).set({ deletedAt: new Date() }).where(eq(forumCategory.id, id))
    await this.audit(admin, "dictionary.forum_category.remove", "forum_category", id, {})
  }

  /** Topluluk kategorilerinin sırası. */
  async orderForumCategories(admin: SessionUser, ids: string[]) {
    await this.order(forumCategory, ids, isNull(forumCategory.deletedAt))
    await this.audit(admin, "dictionary.forum_category.order", "forum_category", ids[0]!, { ids })
  }

  // --- Blog / haber kategorileri -----------------------------------------------------------------------------

  /** Blog ya da haber kategorileri (sırasıyla), yazı sayılarıyla. */
  async postCategories(type: "blog" | "news") {
    return this.db
      .select({
        id: postCategory.id,
        slug: postCategory.slug,
        name: postCategory.name,
        sortOrder: postCategory.sortOrder,
        count: sql<number>`(select count(*)::int from post p where p.category_id = ${POST_CATEGORY_ID} and p.deleted_at is null)`,
      })
      .from(postCategory)
      .where(and(eq(postCategory.type, type), isNull(postCategory.deletedAt)))
      .orderBy(asc(postCategory.sortOrder), asc(postCategory.createdAt))
  }

  /** Blog / haber kategorisi ekler. */
  async createPostCategory(admin: SessionUser, input: In<typeof createPostCategorySchema>) {
    const slug = await this.slug(input.slug, input.name, (s) => this.taken(postCategory, eq(postCategory.slug, s)))
    const [max] = await this.db
      .select({ v: sql<number>`coalesce(max(${postCategory.sortOrder}), 0)::int` })
      .from(postCategory)
      .where(eq(postCategory.type, input.type))
    const [row] = await this.db
      .insert(postCategory)
      .values({ type: input.type, name: toLocalized(input.name), slug, sortOrder: (max?.v ?? 0) + 1 })
      .returning({ id: postCategory.id })
    await this.audit(admin, "dictionary.post_category.create", "post_category", row!.id, { slug, type: input.type })
    return { id: row!.id, slug }
  }

  /** Blog / haber kategorisinin adı. */
  async updatePostCategory(admin: SessionUser, id: string, input: In<typeof updatePostCategorySchema>) {
    await this.must(postCategory, id)
    await this.db
      .update(postCategory)
      .set({ name: toLocalized(input.name) })
      .where(eq(postCategory.id, id))
    await this.audit(admin, "dictionary.post_category.update", "post_category", id, input)
  }

  /** Blog / haber kategorisini siler — yazısı yoksa. */
  async removePostCategory(admin: SessionUser, id: string) {
    await this.must(postCategory, id)
    await this.assertUnused(post, and(eq(post.categoryId, id), isNull(post.deletedAt)))
    await this.db.update(postCategory).set({ deletedAt: new Date() }).where(eq(postCategory.id, id))
    await this.audit(admin, "dictionary.post_category.remove", "post_category", id, {})
  }

  /** Bir türdeki (blog / haber) kategorilerin sırası. */
  async orderPostCategories(admin: SessionUser, type: "blog" | "news", ids: string[]) {
    await this.order(postCategory, ids, and(eq(postCategory.type, type), isNull(postCategory.deletedAt)))
    await this.audit(admin, "dictionary.post_category.order", "post_category", ids[0]!, { type, ids })
  }

  // --- İl / ilçe -------------------------------------------------------------------------------------------

  /** İller (plaka sırasıyla), ilçe sayılarıyla (salt okunur — karar). */
  async cities() {
    return this.db
      .select({
        id: city.id,
        slug: city.slug,
        name: city.name,
        plateCode: city.plateCode,
        districtCount: sql<number>`(select count(*)::int from district d where d.city_id = ${CITY_ID} and d.deleted_at is null)`,
      })
      .from(city)
      .where(isNull(city.deletedAt))
      .orderBy(asc(city.plateCode))
  }

  /** Bir ilin ilçeleri (Türkçe alfabetik), ilan sayılarıyla. */
  async districts(cityId: string) {
    await this.must(city, cityId)
    const rows = await this.db
      .select({
        id: district.id,
        slug: district.slug,
        name: district.name,
        listingCount: sql<number>`(select count(*)::int from listing l where l.district_id = ${DISTRICT_ID} and l.deleted_at is null)`,
      })
      .from(district)
      .where(and(eq(district.cityId, cityId), isNull(district.deletedAt)))
    return rows.sort((a, b) => trCompare(a.name, b.name))
  }

  /** İlçe ekler (adres parçası addan; aynı ilde aynı ad olamaz). */
  async createDistrict(admin: SessionUser, cityId: string, name: string) {
    await this.must(city, cityId)
    const base = slugify(name.trim())
    if (
      await this.taken(district, and(eq(district.cityId, cityId), eq(district.slug, base), isNull(district.deletedAt)))
    ) {
      throw new AppException(HttpStatus.CONFLICT, ErrorCode.SLUG_TAKEN, "Bu ilde aynı adlı ilçe var.")
    }
    const slug = await this.slug(undefined, { tr: name }, (s) =>
      this.taken(district, and(eq(district.cityId, cityId), eq(district.slug, s)))
    )
    const [row] = await this.db
      .insert(district)
      .values({ cityId, name: name.trim(), slug })
      .returning({ id: district.id })
    await this.audit(admin, "dictionary.district.create", "district", row!.id, { cityId, name })
    return { id: row!.id, slug }
  }

  /** İlçe adını düzeltir (adres parçası değişmez). */
  async renameDistrict(admin: SessionUser, id: string, name: string) {
    const row = await this.must(district, id)
    const clash = await this.taken(
      district,
      and(
        eq(district.cityId, row.cityId),
        eq(district.name, name.trim()),
        ne(district.id, id),
        isNull(district.deletedAt)
      )
    )
    if (clash) throw new AppException(HttpStatus.CONFLICT, ErrorCode.SLUG_TAKEN, "Bu ilde aynı adlı ilçe var.")
    await this.db.update(district).set({ name: name.trim() }).where(eq(district.id, id))
    await this.audit(admin, "dictionary.district.rename", "district", id, { from: row.name, to: name.trim() })
  }

  /** İlçeyi siler — ilanı yoksa. */
  async removeDistrict(admin: SessionUser, id: string) {
    await this.must(district, id)
    await this.assertUnused(listing, and(eq(listing.districtId, id), isNull(listing.deletedAt)))
    await this.db.update(district).set({ deletedAt: new Date() }).where(eq(district.id, id))
    await this.audit(admin, "dictionary.district.remove", "district", id, {})
  }

  // --- Red gerekçeleri ----------------------------------------------------------------------------------------

  /** İlan red gerekçeleri (pasifler dahil, sırasıyla). */
  async rejectionReasons() {
    return this.db
      .select({
        id: rejectionReason.id,
        slug: rejectionReason.slug,
        label: rejectionReason.label,
        active: rejectionReason.active,
        sortOrder: rejectionReason.sortOrder,
      })
      .from(rejectionReason)
      .where(isNull(rejectionReason.deletedAt))
      .orderBy(asc(rejectionReason.sortOrder), asc(rejectionReason.createdAt))
  }

  /** Red gerekçesi ekler (sonuna). */
  async createRejectionReason(admin: SessionUser, input: In<typeof createRejectionReasonSchema>) {
    const slug = await this.slug(input.slug, input.label, (s) =>
      this.taken(rejectionReason, eq(rejectionReason.slug, s))
    )
    const [max] = await this.db
      .select({ v: sql<number>`coalesce(max(${rejectionReason.sortOrder}), 0)::int` })
      .from(rejectionReason)
    const [row] = await this.db
      .insert(rejectionReason)
      .values({ label: toLocalized(input.label), slug, sortOrder: (max?.v ?? 0) + 1 })
      .returning({ id: rejectionReason.id })
    await this.audit(admin, "dictionary.rejection_reason.create", "rejection_reason", row!.id, { slug })
    return { id: row!.id, slug }
  }

  /** Red gerekçesinin metni / aktifliği (silinmez; pasif gerekçe seçilemez, eski kararlar etkilenmez). */
  async updateRejectionReason(admin: SessionUser, id: string, input: In<typeof updateRejectionReasonSchema>) {
    await this.must(rejectionReason, id)
    await this.db
      .update(rejectionReason)
      .set({
        ...(input.label ? { label: toLocalized(input.label) } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
      })
      .where(eq(rejectionReason.id, id))
    await this.audit(admin, "dictionary.rejection_reason.update", "rejection_reason", id, input)
  }

  /** Red gerekçelerinin sırası. */
  async orderRejectionReasons(admin: SessionUser, ids: string[]) {
    await this.order(rejectionReason, ids, isNull(rejectionReason.deletedAt))
    await this.audit(admin, "dictionary.rejection_reason.order", "rejection_reason", ids[0]!, { ids })
  }

  // --- Yardımcılar --------------------------------------------------------------------------------------------

  /**
   * Adres parçası: verilmişse o (alınmışsa 409 `SLUG_TAKEN`), verilmemişse Türkçe addan ("-2", "-3" ekleyerek boş
   * olanı bulur).
   */
  private async slug(
    given: string | undefined,
    name: LocalizedNameInput | { tr: string },
    isTaken: (slug: string) => Promise<boolean>
  ): Promise<string> {
    if (given) {
      if (await isTaken(given)) {
        throw new AppException(HttpStatus.CONFLICT, ErrorCode.SLUG_TAKEN, "Bu adres kullanılıyor.", { field: "slug" })
      }
      return given
    }
    const base = slugify(name.tr).slice(0, 60).replace(/-+$/, "") || "kayit"
    if (!(await isTaken(base))) return base
    for (let n = 2; ; n++) if (!(await isTaken(`${base}-${n}`))) return `${base}-${n}`
  }

  /** Koşula uyan satır var mı (silinmişler dahil — adres parçaları benzersiz kalsın). */
  private async taken(
    table:
      | typeof species
      | typeof breed
      | typeof forumCategory
      | typeof forumTopic
      | typeof postCategory
      | typeof district
      | typeof rejectionReason,
    where: ReturnType<typeof and>
  ): Promise<boolean> {
    const rows = await this.db.select({ id: table.id }).from(table).where(where).limit(1)
    return rows.length > 0
  }

  /** Kayıt var ve silinmemiş; yoksa 404. */
  private async must<
    T extends
      | typeof species
      | typeof breed
      | typeof forumCategory
      | typeof postCategory
      | typeof city
      | typeof district
      | typeof rejectionReason,
  >(table: T, id: string): Promise<T["$inferSelect"]> {
    const [row] = await this.db
      .select()
      .from(table as typeof species)
      .where(and(eq(table.id, id), isNull(table.deletedAt)))
    if (!row) throw new AppException(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND, "Kayıt bulunamadı.")
    return row as T["$inferSelect"]
  }

  /** Kullanımdaysa 409 `DICTIONARY_IN_USE`. */
  private async assertUnused(table: typeof listing | typeof forumTopic | typeof post, where: ReturnType<typeof and>) {
    const rows = await this.db.select({ id: table.id }).from(table).where(where).limit(1)
    if (rows.length > 0) {
      throw new AppException(HttpStatus.CONFLICT, ErrorCode.DICTIONARY_IN_USE, "Kayıt kullanımda; silinemez.")
    }
  }

  /**
   * Sıralama: verilen kimlikler `scope` içindeki kayıtların tamamı olmalı (eksik / fazla → 400); sırayla 1, 2, 3…
   * yazılır.
   */
  private async order(
    table: typeof species | typeof breed | typeof forumCategory | typeof postCategory | typeof rejectionReason,
    ids: string[],
    scope: ReturnType<typeof and>
  ) {
    const rows = await this.db
      .select({ id: table.id })
      .from(table as typeof species)
      .where(scope)
    const current = new Set(rows.map((r) => r.id))
    if (ids.length !== current.size || new Set(ids).size !== ids.length || ids.some((id) => !current.has(id))) {
      throw new AppException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_FAILED, "Sıra listesi eksik ya da hatalı.")
    }
    await this.db.transaction(async (tx) => {
      for (const [i, id] of ids.entries()) {
        await tx
          .update(table as typeof species)
          .set({ sortOrder: i + 1 })
          .where(and(eq(table.id, id), inArray(table.id, ids)))
      }
    })
  }

  /** "Melez / Bilinmiyor" değiştirilemez. */
  private mixedFixed() {
    return new AppException(HttpStatus.BAD_REQUEST, ErrorCode.MIXED_BREED_FIXED, "Melez / Bilinmiyor sabittir.")
  }

  /** Denetim kaydı. */
  private async audit(admin: SessionUser, action: string, entity: string, entityId: string, diff: object) {
    await this.db
      .insert(auditLog)
      .values({ actorId: admin.id, action, entity, entityId, diff: diff as Record<string, unknown> })
  }
}
