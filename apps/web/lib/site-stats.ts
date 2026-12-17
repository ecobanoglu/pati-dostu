import "server-only"

import { cacheLife, cacheTag } from "next/cache"

import { API_URL } from "./api"
import { API_ERROR_CACHE } from "./api-cache"

/** GET /site/stats yanıtı (apps/api › SiteStatsDto). */
export type SiteStats = { adopted: number; activeListings: number; verifiedOrganizations: number }

/**
 * Hakkımızda sayıları: yuvaya kavuşan dost, aktif ilan, doğrulanmış kurum. Saatlik önbellek (`site-stats` etiketi);
 * API'ye ulaşılamazsa null döner (sayfa sayı bandını gizler) ve kısa süre önbellekte kalır.
 */
export async function getSiteStats(): Promise<SiteStats | null> {
  "use cache"
  cacheTag("site-stats")
  try {
    const res = await fetch(`${API_URL}/api/v1/site/stats`)
    if (!res.ok) throw new Error(`site stats: ${res.status}`)
    cacheLife("hours")
    return (await res.json()) as SiteStats
  } catch {
    cacheLife(API_ERROR_CACHE)
    return null
  }
}

/** GET /site/sitemap yanıtı (apps/api › SiteMapDto). */
export type SiteMapData = {
  /** `species`: web, API'den önce yayına girerse yanıtta bulunmayabilir. */
  listings: Array<{ no: number; slug: string; species?: string | null; updatedAt: string }>
  listingCategories: Array<{ species: string; city: string | null; updatedAt: string }>
  /** Web, API'den önce yayına girerse yanıtta bulunmayabilir. */
  listingBreeds?: Array<{ species: string; breed: string; updatedAt: string }>
  forumCategories: Array<{ slug: string }>
  topics: Array<{ slug: string; category: string; updatedAt: string }>
  posts: Array<{ type: "blog" | "news"; slug: string; updatedAt: string }>
}

/**
 * Sitemap verisi: saatlik önbellek (`sitemap` etiketi). API'ye ulaşılamazsa null — sitemap yalnız sabit sayfalarla
 * üretilir ve kısa süre önbellekte kalır.
 */
export async function getSiteMapData(): Promise<SiteMapData | null> {
  "use cache"
  cacheTag("sitemap")
  try {
    const res = await fetch(`${API_URL}/api/v1/site/sitemap`)
    if (!res.ok) throw new Error(`sitemap: ${res.status}`)
    cacheLife("hours")
    return (await res.json()) as SiteMapData
  } catch {
    cacheLife(API_ERROR_CACHE)
    return null
  }
}
