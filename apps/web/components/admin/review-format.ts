import type { ReviewFlag } from "@pati-dostu/validators"

/** İlan onayı işaretlerinin rozet tonu (İlan onayı kuyruğu ve Dashboard). */
export const FLAG_BADGE: Record<ReviewFlag, "neutral" | "danger" | "warning" | "soft"> = {
  new_user: "neutral",
  content: "danger",
  similar: "warning",
  organization: "neutral",
  resubmitted: "soft",
}

/** Bekleme süresi kısa biçimde ("40 dk", "9 sa", "3 gün"): çeviri anahtarı ve sayı. */
export function elapsed(from: string | null, now: number) {
  if (!from) return null
  const min = Math.max(0, Math.round((now - Date.parse(from)) / 60_000))
  if (min < 60) return { key: "elapsedMin" as const, n: min }
  const h = Math.round(min / 60)
  return h < 48 ? { key: "elapsedHour" as const, n: h } : { key: "elapsedDay" as const, n: Math.round(h / 24) }
}

/** Bireysel üyede "Zeynep D.", kurum hesabında tam ad (tasarım). */
export function shortName(owner: { name: string; role: string }): string {
  if (owner.role === "clinic" || owner.role === "shelter") return owner.name
  const [first, ...rest] = owner.name.trim().split(/\s+/)
  const last = rest.at(-1)
  return last ? `${first} ${last[0]}.` : (first ?? owner.name)
}
