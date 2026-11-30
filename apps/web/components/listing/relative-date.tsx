"use client"

import { useFormatter, useTranslations } from "next-intl"
import { useSyncExternalStore } from "react"

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
/** Bu süreden eski tarihler göreli değil, tarih olarak yazılır (7 gün — karar). */
const RELATIVE_LIMIT = 7 * DAY

/**
 * Göreli tarihlerin kendiliğinden yenilenme aralığı: 5 dakika (dakikada bir gereksiz yeniden çizim olur). "Şu an"
 * yine dakikaya yuvarlanır; kart başka bir nedenle yeniden çizilirse güncel dakikayı gösterir.
 */
const MINUTE_REPEAT = 5 * MINUTE

/** `MINUTE_REPEAT` aralığıyla "şu an"ı yeniler (tüm kartlar tek zamanlayıcıyı paylaşır). */
const minuteClock = (() => {
  let now = Math.floor(Date.now() / MINUTE) * MINUTE
  const listeners = new Set<() => void>()
  let timer: ReturnType<typeof setInterval> | null = null
  return {
    /** Abone ol; ilk abonede zamanlayıcıyı başlatır, son abone gidince durdurur. */
    subscribe(listener: () => void) {
      listeners.add(listener)
      if (!timer) {
        timer = setInterval(() => {
          now = Math.floor(Date.now() / MINUTE) * MINUTE
          for (const l of listeners) l()
        }, MINUTE_REPEAT)
      }
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && timer) {
          clearInterval(timer)
          timer = null
        }
      }
    },
    /** Tarayıcıdaki güncel dakika (aboneler arasında aynı değer — gereksiz yeniden çizim yok). */
    snapshot() {
      const current = Math.floor(Date.now() / MINUTE) * MINUTE
      if (current !== now) now = current
      return now
    },
  }
})()

/** Sunucuda "şu an" bilinmez (sayfa önbellekte olabilir): ilk çizimde tarih gösterilir. */
const serverSnapshot = () => null

/**
 * İlan kartındaki tarih: son 7 gün içindeyse göreli ("Az önce", "15 dk önce", "2 saat önce", "3 gün önce"), daha
 * eskiyse tarih (mobilde "15 Kas", geniş ekranda "15 Kasım 2026"). Sunucuda ve hidrasyonda tarih yazılır, tarayıcıda
 * hemen göreli süreye geçer ve 5 dakikada bir yenilenir — sunucu ile tarayıcı saatinin farkından hidrasyon hatası
 * çıkmaz. Tam tarih `title` ve `dateTime` ile her zaman erişilebilir.
 */
export function RelativeDate({ iso }: { iso: string }) {
  const t = useTranslations("Listing")
  const format = useFormatter()
  const now = useSyncExternalStore(minuteClock.subscribe, minuteClock.snapshot, serverSnapshot)
  const date = new Date(iso)
  const full = format.dateTime(date, { day: "numeric", month: "long", year: "numeric" })
  const diff = now === null ? null : Math.max(0, now - date.getTime())

  let relative: string | null = null
  if (diff !== null && diff < RELATIVE_LIMIT) {
    if (diff < MINUTE) relative = t("ago.now")
    else if (diff < HOUR) relative = t("ago.minutes", { n: Math.floor(diff / MINUTE) })
    else if (diff < DAY) relative = t("ago.hours", { n: Math.floor(diff / HOUR) })
    else relative = t("ago.days", { n: Math.floor(diff / DAY) })
  }

  return (
    <time dateTime={iso} title={full}>
      {relative ?? (
        <>
          <span className="sm:hidden">{format.dateTime(date, { day: "numeric", month: "short" })}</span>
          <span className="max-sm:hidden">{full}</span>
        </>
      )}
    </time>
  )
}
