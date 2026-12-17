"use client"

import { Pause, Play, RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Dosyalar `packages/hero-video`'dan üretilir (`pnpm web:video`, `web:start`, `web:end`). Adres bir yıl önbellekte
 * kaldığı için (next.config.ts) video değişince sürüm numarası artırılmalı.
 */
const ASSET = "/hero/home-journey-v1"
const EMPTY_IMAGE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="

/** Bir turun süresi (köpek, sonra kedi) — `packages/hero-video/src/theme.ts › VIDEO.seconds`. */
const ROUND_SECONDS = 17
/** Sahne metinleri ve görünür oldukları saniyeler; anlar `packages/hero-video/src/timeline.ts › CUES` ile aynı. */
const CAPTIONS = [
  { key: "heroStepPhoto", from: 0.4, to: 3.1 },
  { key: "heroStepListing", from: 3.3, to: 6.2 },
  { key: "heroStepApproved", from: 6.5, to: 8.2 },
  { key: "heroStepMeet", from: 9, to: 11.4 },
  { key: "heroStepHome", from: 14.4, to: ROUND_SECONDS - 0.3 },
] as const
type CaptionKey = (typeof CAPTIONS)[number]["key"]

type Status = "idle" | "playing" | "paused" | "ended"

/** Videonun verilen anında gösterilecek metin; sahne aralarında yok, videonun sonunda son metin kalır. */
function captionAt(seconds: number, ended: boolean): CaptionKey | null {
  if (ended) return "heroStepHome"
  const t = seconds % ROUND_SECONDS
  return CAPTIONS.find(({ from, to }) => t >= from && t < to)?.key ?? null
}

/** Medya sorgusunu izler; sunucuda ve ilk çizimde `false` (hidrasyon uyuşsun). */
function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches,
    () => false
  )
}

/** Ziyaretçi veri tasarrufu istiyor mu (destekleyen tarayıcılarda). */
function savesData(): boolean {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
}

/** Sayfa tamamen yüklenip tarayıcı boşa çıkınca çağırır; temizleyen fonksiyon döndürür. */
function whenPageIsIdle(callback: () => void): () => void {
  let timer = 0
  const schedule = () => {
    timer = window.setTimeout(callback, 300)
  }
  if (document.readyState === "complete") schedule()
  else window.addEventListener("load", schedule, { once: true })
  return () => {
    window.removeEventListener("load", schedule)
    window.clearTimeout(timer)
  }
}

/**
 * Anasayfa görsel alanı: "Bir dostun yuva yolculuğu" videosu (sessiz; yalnız masaüstünde görünür). Önce küçük bir
 * görsel çizilir; video sayfa yüklendikten sonra ve alan ekrandayken iner, ekrandan çıkınca durur. "Hareketi azalt" ya
 * da veri tasarrufu açıksa kendiliğinden başlamaz, butonla oynatılabilir. Metinler videoya gömülü değil, üstünde HTML.
 */
export function HeroVideo() {
  const t = useTranslations("HomePage")
  const box = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const stoppedByUser = useRef(false)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [status, setStatus] = useState<Status>("idle")
  const [caption, setCaption] = useState<CaptionKey | null>(null)
  const desktop = useMediaQuery("(min-width: 1024px)")
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")

  // Kendiliğinden oynatma: alan görünürken başlat, görünmezken durdur. Kullanıcının durdurduğu video yeniden başlamaz.
  useEffect(() => {
    const element = box.current
    if (!element || !desktop || reducedMotion || savesData()) return
    let observer: IntersectionObserver | undefined
    const cancel = whenPageIsIdle(() => {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) video.current?.pause()
          else if (!video.current) setLoaded(true)
          else if (!stoppedByUser.current && !video.current.ended) void video.current.play().catch(() => {})
        },
        { threshold: 0.3 }
      )
      observer.observe(element)
    })
    return () => {
      cancel()
      observer?.disconnect()
    }
  }, [desktop, reducedMotion])

  // Video öğesi sayfaya eklenince oynat. Tarayıcı izin vermezse (ör. düşük güç modu) kapak ve "Oynat" butonu kalır.
  useEffect(() => {
    if (loaded) void video.current?.play().catch(() => {})
  }, [loaded])

  /** Tek buton: oynarken duraklatır, duruyorsa sürdürür, bittiyse baştan başlatır. */
  function toggle() {
    const element = video.current
    if (!element) return setLoaded(true)
    stoppedByUser.current = status === "playing"
    if (status === "playing") element.pause()
    else void element.play().catch(() => {})
  }

  const visibleCaption = status === "idle" ? (reducedMotion ? "heroStepHome" : null) : caption
  const action =
    status === "playing"
      ? { label: t("heroPause"), Icon: Pause }
      : status === "ended"
        ? { label: t("heroReplay"), Icon: RotateCcw }
        : { label: t("heroPlay"), Icon: Play }

  return (
    <div ref={box} className="relative hidden aspect-[8/7] overflow-hidden rounded-dialog lg:block">
      <p className="sr-only">{t("heroDescription")}</p>
      <div aria-hidden="true" className="absolute inset-0">
        {/* Yan kenarlar zemine karışır: gölgeler ve sahneye giren kişi kutunun kenarında kesilmiş görünmez. */}
        <div className="absolute inset-0 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
          {/* Mobilde alan gizli olduğu için görsel de inmez (boş 1 px). */}
          <picture>
            <source
              media="(min-width: 1024px) and (prefers-reduced-motion: reduce)"
              srcSet={`${ASSET}-end.webp`}
              type="image/webp"
            />
            <source media="(min-width: 1024px)" srcSet={`${ASSET}-start.webp`} type="image/webp" />
            <img src={EMPTY_IMAGE} alt="" width={1120} height={980} className="size-full object-cover" />
          </picture>
          {loaded && !failed && (
            <video
              ref={video}
              src={`${ASSET}.mp4`}
              muted
              playsInline
              disablePictureInPicture
              preload="auto"
              tabIndex={-1}
              className={cn("absolute inset-0 size-full object-cover", status === "idle" && "opacity-0")}
              onPlaying={() => setStatus("playing")}
              onPause={(event) => setStatus(event.currentTarget.ended ? "ended" : "paused")}
              onEnded={() => {
                setStatus("ended")
                setCaption(captionAt(0, true))
              }}
              onTimeUpdate={(event) =>
                setCaption(captionAt(event.currentTarget.currentTime, event.currentTarget.ended))
              }
              onError={() => setFailed(true)}
            />
          )}
        </div>
        {visibleCaption && (
          <span
            key={visibleCaption}
            className="absolute top-5 left-5 rounded-full bg-background px-4 py-2 font-extrabold text-primary shadow-sm animate-in fade-in slide-in-from-bottom-2 motion-reduce:animate-none"
          >
            {t(visibleCaption)}
          </span>
        )}
      </div>
      {desktop && !failed && (
        <Button
          variant="outline"
          size="icon"
          aria-label={action.label}
          title={action.label}
          onClick={toggle}
          className="absolute right-4 bottom-4 rounded-full"
        >
          <action.Icon aria-hidden="true" />
        </Button>
      )}
    </div>
  )
}
