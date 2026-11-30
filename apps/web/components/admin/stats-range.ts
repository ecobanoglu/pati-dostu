import { rangeDays, statsRangeSchema } from "@pati-dostu/validators"

/** Hazır aralıklar ve adresteki karşılıkları (`?aralik=`). */
export const RANGE_PRESETS = { today: "bugun", "7d": "7", "14d": "14", "30d": "30", custom: "ozel" } as const
export type RangePreset = keyof typeof RANGE_PRESETS

/** Seçili aralık: hazır seçim + İstanbul takvim günleri (iki uç dahil). */
export type StatsRangeState = { preset: RangePreset; from: string; to: string; days: number }

type SearchParams = Record<string, string | string[] | undefined>

const DAY_MS = 86_400_000
/** Türkiye 2016'dan beri yaz saati uygulamıyor: İstanbul her zaman UTC+3. */
const OFFSET_MS = 3 * 3_600_000

/** İstanbul'da bugünün tarihi (YYYY-MM-DD). */
export function istanbulToday(now = Date.now()): string {
  return new Date(now + OFFSET_MS).toISOString().slice(0, 10)
}

/** Bir tarihe gün ekler (YYYY-MM-DD). */
function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

/** Hazır seçimin aralığı (bugünle biten). */
function presetRange(preset: Exclude<RangePreset, "custom">, today: string): StatsRangeState {
  const days = { today: 1, "7d": 7, "14d": 14, "30d": 30 }[preset]
  return { preset, from: addDays(today, 1 - days), to: today, days }
}

/**
 * Adresten aralık: `?aralik=bugun|7|14|30|ozel` (özelde `bas` ve `bit`, YYYY-MM-DD). Geçersiz ya da eksik değer
 * varsayılana döner (Dashboard 14 gün — tasarım).
 */
export function parseStatsRange(
  sp: SearchParams,
  fallback: Exclude<RangePreset, "custom"> = "14d",
  now = Date.now()
): StatsRangeState {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k])
  const today = istanbulToday(now)
  const raw = one("aralik")
  const preset = (Object.keys(RANGE_PRESETS) as RangePreset[]).find((k) => RANGE_PRESETS[k] === raw)
  if (preset === "custom") {
    const parsed = statsRangeSchema.safeParse({ from: one("bas"), to: one("bit") })
    if (parsed.success && parsed.data.to <= today) {
      return { preset, ...parsed.data, days: rangeDays(parsed.data.from, parsed.data.to) }
    }
    return presetRange(fallback, today)
  }
  return presetRange(preset ?? fallback, today)
}

/** Bağlantı sorgusu: hazır seçimde yalnız `aralik`, özelde `bas` ve `bit` de. */
export function rangeQuery(state: Pick<StatsRangeState, "preset" | "from" | "to">): Record<string, string> {
  return state.preset === "custom"
    ? { aralik: RANGE_PRESETS.custom, bas: state.from, bit: state.to }
    : { aralik: RANGE_PRESETS[state.preset] }
}

/** API sorgusu (`from`, `to`). */
export function rangeApiQuery(state: Pick<StatsRangeState, "from" | "to">): string {
  return new URLSearchParams({ from: state.from, to: state.to }).toString()
}
