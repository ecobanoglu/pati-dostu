import "server-only"

import { cacheLife, cacheTag } from "next/cache"

import { API_URL } from "./api"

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
    cacheLife("seconds")
    return null
  }
}
