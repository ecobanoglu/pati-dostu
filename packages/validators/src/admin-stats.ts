import { z } from "zod"

import { ValidationCode as C } from "./codes.js"

/** Dashboard ve Raporlar'da seçilebilecek en uzun aralık (gün). */
export const STATS_MAX_DAYS = 366
/** Ham ilan CSV'sinde en fazla satır. */
export const STATS_CSV_MAX = 10_000

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, C.RANGE_INVALID)

/** İki takvim günü arasındaki gün sayısı (iki uç dahil). */
export function rangeDays(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1
}

/** Aralık geçerli mi: `to` ≥ `from` ve en fazla {@link STATS_MAX_DAYS} gün. */
const validRange = (v: { from: string; to: string }) => {
  const days = rangeDays(v.from, v.to)
  return Number.isFinite(days) && days >= 1 && days <= STATS_MAX_DAYS
}

/**
 * Admin istatistik aralığı: Europe/Istanbul takvim günleri (`from` ve `to` dahil, YYYY-MM-DD). `to` ≥ `from`, en fazla
 * {@link STATS_MAX_DAYS} gün; aksi `RANGE_INVALID`.
 */
export const statsRangeSchema = z.object({ from: isoDate, to: isoDate }).refine(validRange, C.RANGE_INVALID)
export type StatsRange = z.infer<typeof statsRangeSchema>

/** Raporlar: aralık + sözlük adlarının dili. */
export const statsReportQuerySchema = z
  .object({ from: isoDate, to: isoDate, locale: z.enum(["tr", "en"]).default("tr") })
  .refine(validRange, C.RANGE_INVALID)
export type StatsReportQuery = z.infer<typeof statsReportQuerySchema>
