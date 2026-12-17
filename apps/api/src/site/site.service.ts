import { Injectable } from "@nestjs/common"
import {
  breed,
  city,
  type Database,
  forumCategory,
  forumTopic,
  listing,
  organization,
  post,
  species,
} from "@pati-dostu/db"
import { and, count, desc, eq, inArray, isNotNull, isNull, max, or, sql } from "drizzle-orm"

import { InjectDb } from "../database/database.module.js"
import type { SiteMap, SiteStats } from "./site.dto.js"

/** Sitemap için en fazla ilan / konu / yazı (tek sitemap dosyası 50.000 adresle sınırlı). */
const SITEMAP_LIMIT = 20_000

/** Herkese açık site bilgileri (Hakkımızda sayıları, sitemap). */
@Injectable()
export class SiteService {
  constructor(@InjectDb() private readonly db: Database) {}

  /** Yuvaya kavuşan dost, yayındaki ilan ve doğrulanmış kurum sayıları (silinmişler hariç). */
  async stats(): Promise<SiteStats> {
    const [[listings], [orgs]] = await Promise.all([
      this.db
        .select({
          adopted: sql<number>`(count(*) filter (where ${listing.status} = 'adopted'))::int`,
          active: sql<number>`(count(*) filter (where ${listing.status} = 'active'))::int`,
        })
        .from(listing)
        .where(isNull(listing.deletedAt)),
      this.db
        .select({ value: count() })
        .from(organization)
        .where(and(eq(organization.status, "approved"), isNull(organization.deletedAt))),
    ])
    return {
      adopted: listings?.adopted ?? 0,
      activeListings: listings?.active ?? 0,
      verifiedOrganizations: orgs?.value ?? 0,
    }
  }

  /**
   * Sitemap verisi (yalnız herkese açık ve gerçekten var olan sayfalar — yumuşak 404'ler listelenmez): yayındaki
   * ilanlar, yayında sahiplendirme / geçici yuva ilanı olan tür, ırk ve tür × şehir sayfaları, topluluk kategorileri ve konuları, yayındaki yazılar.
   */
  async sitemap(): Promise<SiteMap> {
    const activeListing = and(eq(listing.status, "active"), isNull(listing.deletedAt), isNotNull(listing.slug))
    const adoptionListing = and(
      eq(listing.status, "active"),
      isNull(listing.deletedAt),
      inArray(listing.type, ["adoption", "foster"])
    )
    const iso = (d: Date | string) => new Date(d).toISOString()
    const [listings, combos, breeds, categories, topics, posts] = await Promise.all([
      this.db
        .select({
          no: listing.listingNo,
          slug: listing.slug,
          species: species.slug,
          updatedAt: listing.updatedAt,
        })
        .from(listing)
        .leftJoin(species, eq(species.id, listing.speciesId))
        .where(activeListing)
        .orderBy(desc(listing.updatedAt))
        .limit(SITEMAP_LIMIT),
      this.db
        .select({ species: species.slug, city: city.slug, updatedAt: max(listing.updatedAt) })
        .from(listing)
        .innerJoin(species, eq(species.id, listing.speciesId))
        .innerJoin(city, eq(city.id, listing.cityId))
        .where(adoptionListing)
        .groupBy(species.slug, city.slug),
      this.db
        .select({ species: species.slug, breed: breed.slug, updatedAt: max(listing.updatedAt) })
        .from(listing)
        .innerJoin(species, eq(species.id, listing.speciesId))
        .innerJoin(breed, eq(breed.id, listing.breedId))
        .where(and(adoptionListing, eq(breed.active, true)))
        .groupBy(species.slug, breed.slug),
      this.db.select({ slug: forumCategory.slug }).from(forumCategory).where(isNull(forumCategory.deletedAt)),
      this.db
        .select({ slug: forumTopic.slug, category: forumCategory.slug, updatedAt: forumTopic.lastActivityAt })
        .from(forumTopic)
        .innerJoin(forumCategory, eq(forumCategory.id, forumTopic.categoryId))
        .where(and(eq(forumTopic.status, "published"), isNull(forumTopic.deletedAt)))
        .orderBy(desc(forumTopic.lastActivityAt))
        .limit(SITEMAP_LIMIT),
      this.db
        .select({ type: post.type, slug: post.slug, updatedAt: post.updatedAt })
        .from(post)
        .where(
          and(
            isNull(post.deletedAt),
            or(eq(post.status, "published"), and(eq(post.status, "scheduled"), sql`${post.publishedAt} <= now()`))
          )
        )
        .orderBy(desc(post.updatedAt))
        .limit(SITEMAP_LIMIT),
    ])
    // Tür sayfaları: türün şehirlerinden en yeni güncelleme.
    const bySpecies = new Map<string, string>()
    for (const c of combos) {
      const at = iso(c.updatedAt ?? new Date())
      const prev = bySpecies.get(c.species)
      if (!prev || at > prev) bySpecies.set(c.species, at)
    }
    return {
      listings: listings.flatMap((l) =>
        l.slug ? [{ no: l.no, slug: l.slug, species: l.species, updatedAt: iso(l.updatedAt) }] : []
      ),
      listingCategories: [
        ...[...bySpecies].map(([speciesSlug, updatedAt]) => ({ species: speciesSlug, city: null, updatedAt })),
        ...combos.map((c) => ({ species: c.species, city: c.city, updatedAt: iso(c.updatedAt ?? new Date()) })),
      ],
      listingBreeds: breeds.map((b) => ({ ...b, updatedAt: iso(b.updatedAt ?? new Date()) })),
      forumCategories: categories,
      topics: topics.map((t) => ({ slug: t.slug, category: t.category, updatedAt: iso(t.updatedAt) })),
      posts: posts.map((p) => ({ type: p.type, slug: p.slug, updatedAt: iso(p.updatedAt) })),
    }
  }
}
