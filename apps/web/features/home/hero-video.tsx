"use client"

import { useTranslations } from "next-intl"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Dosyalar `packages/hero-video`'dan üretilir (`pnpm web:video`, `web:start`, `web:end`). Adres bir yıl önbellekte
 * kaldığı için (next.config.ts) video değişince sürüm numarası artırılmalı.
 */
const ASSET = "/hero/home-journey-v3"
const EMPTY_IMAGE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="

/** Bir turun süresi (köpek, sonra kedi) — `packages/hero-video/src/theme.ts › VIDEO.seconds`. */
const ROUND_SECONDS = 17
/** İlk oynatma buradan başlar: kapak görseli de bu kare, böylece videoya geçiş fark edilmez (öncesi açılış geçişi). */
const FIRST_SECOND = 0.4
/**
 * Konuşma balonları: göründükleri saniyeler (`packages/hero-video/src/timeline.ts › CUES` ile aynı) ve kuyruğun ucunun
 * yeri — konuşanın başının hemen üstü, video alanının yüzdesi olarak. Kamera değişirse yerler de güncellenmeli.
 */
const CAPTIONS = [
  { key: "heroStepPhoto", from: 0.4, to: 3.1, x: 32, y: 34 },
  { key: "heroStepListing", from: 3.8, to: 6.2, x: 26, y: 37 },
  { key: "heroStepApproved", from: 6.6, to: 8.2, x: 26, y: 35 },
  { key: "heroStepMeet", from: 9.7, to: 11.4, x: 67, y: 28 },
  { key: "heroStepHome", from: 14.5, to: ROUND_SECONDS - 0.4, x: 29, y: 41 },
] as const
type Caption = (typeof CAPTIONS)[number]

/** Videonun verilen anında gösterilecek metin; sahne aralarında yok. */
function captionAt(seconds: number): Caption | null {
  const t = seconds % ROUND_SECONDS
  return CAPTIONS.find(({ from, to }) => t >= from && t < to) ?? null
}

/** Konuşma balonu: kuyruğunun ucu verilen noktada, o noktadan büyüyerek belirir. */
function SpeechBubble({ caption }: { caption: Caption }) {
  const t = useTranslations("HomePage")
  return (
    <div className="absolute" style={{ left: `${caption.x}%`, top: `${caption.y}%` }}>
      <div className="absolute bottom-2.5 left-0 -translate-x-1/2">
        <p className="relative origin-bottom animate-in rounded-2xl bg-background px-4 py-2.5 text-sm font-extrabold whitespace-nowrap text-primary drop-shadow-md duration-300 fade-in zoom-in-50 after:absolute after:-bottom-1.5 after:left-1/2 after:size-4 after:-translate-x-1/2 after:rotate-45 after:rounded-xs after:bg-background motion-reduce:animate-none xl:text-base">
          {t(caption.key)}
        </p>
      </div>
    </div>
  )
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
 * Anasayfa görsel alanı: "Bir dostun yuva yolculuğu" videosu (sessiz, sürekli döner; yalnız masaüstünde görünür). Önce
 * küçük bir görsel çizilir; video sayfa yüklendikten sonra ve alan ekrandayken iner, ekrandan çıkınca durur. "Hareketi
 * azalt" ya da veri tasarrufu açıksa kendiliğinden başlamaz. Konuşma balonları videoya gömülü değil, üstünde HTML.
 * Görünen oynatma düğmesi yok (karar); durdurulabilmesi için (WCAG 2.2.2) videoya tıklamak duraklatır / sürdürür ve
 * klavyeyle gelindiğinde aynı işi yapan düğme belirir.
 */
export function HeroVideo() {
  const t = useTranslations("HomePage")
  const box = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const stoppedByUser = useRef(false)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [caption, setCaption] = useState<Caption | null>(null)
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
          else if (!stoppedByUser.current) void video.current.play().catch(() => {})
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

  // Video öğesi sayfaya eklenince oynat. Tarayıcı izin vermezse (ör. düşük güç modu) kapak görseli kalır.
  useEffect(() => {
    const element = video.current
    if (!loaded || !element) return
    element.currentTime = FIRST_SECOND
    void element.play().catch(() => {})
  }, [loaded])

  /** Oynuyorsa duraklatır, duruyorsa sürdürür; kullanıcının durdurduğu video kendiliğinden başlamaz. */
  function toggle() {
    const element = video.current
    if (!element) return setLoaded(true)
    stoppedByUser.current = playing
    if (playing) element.pause()
    else void element.play().catch(() => {})
  }

  const visibleCaption = started ? caption : reducedMotion ? CAPTIONS[4] : null

  return (
    <div ref={box} className="relative hidden aspect-[8/7] overflow-hidden rounded-dialog lg:block">
      <p className="sr-only">{t("heroDescription")}</p>
      <div aria-hidden="true" className="absolute inset-0" onClick={toggle}>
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
              loop
              playsInline
              disablePictureInPicture
              preload="auto"
              tabIndex={-1}
              className={cn("absolute inset-0 size-full object-cover", !started && "opacity-0")}
              onPlaying={() => {
                setStarted(true)
                setPlaying(true)
              }}
              onPause={() => setPlaying(false)}
              onTimeUpdate={(event) => setCaption(captionAt(event.currentTarget.currentTime))}
              onError={() => setFailed(true)}
            />
          )}
        </div>
        {visibleCaption && <SpeechBubble key={visibleCaption.key} caption={visibleCaption} />}
      </div>
      {desktop && !failed && (
        <Button
          variant="outline"
          onClick={toggle}
          className="pointer-events-none absolute right-4 bottom-4 opacity-0 focus-visible:opacity-100"
        >
          {playing ? t("heroPause") : t("heroPlay")}
        </Button>
      )}
    </div>
  )
}
