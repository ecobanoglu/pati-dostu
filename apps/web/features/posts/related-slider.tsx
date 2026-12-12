"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { useTranslations } from "next-intl"
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"

/** Kaydırmalı listedeki bir kartın kabı: mobilde ekranın çoğu, tablette 2, masaüstünde 3 kart sığar. */
export const RELATED_SLIDE = "grid w-[85%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-3rem)/3)]"

/**
 * Yazı sayfasının sonundaki benzer içerikler: kartları yaslayarak (scroll-snap) yatay kaydırılan şerit. Dokunmatikte
 * parmakla, masaüstünde başlığın yanındaki önceki / sonraki düğmeleriyle; kartlardaki bağlantılara Tab ile gelinince
 * tarayıcı kartı görünür alana getirir. Kartlar sunucuda çizilip `children` olarak (`<li className={RELATED_SLIDE}>`)
 * gelir. Tüm kartlar sığıyorsa düğmeler gizlenir.
 */
export function RelatedSlider({ title, children }: { title: string; children: ReactNode }) {
  const t = useTranslations("Posts")
  const listRef = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ atStart: true, atEnd: true })

  /** Şeridin başında / sonunda olup olmadığını günceller (düğmelerin etkinliği). */
  const update = useCallback(() => {
    const el = listRef.current
    if (!el) return
    setEdges({ atStart: el.scrollLeft <= 4, atEnd: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 })
  }, [])

  useEffect(() => {
    const el = listRef.current
    if (!el) return
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener("scroll", update, { passive: true })
    return () => {
      observer.disconnect()
      el.removeEventListener("scroll", update)
    }
  }, [update])

  /** Bir ekran boyu ileri / geri kaydırır; yaslama kartı hizalar. Azaltılmış harekette animasyonsuz. */
  const scroll = (direction: 1 | -1) => {
    const el = listRef.current
    if (!el) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" })
  }

  const fits = edges.atStart && edges.atEnd
  const button =
    "flex size-tap items-center justify-center rounded-full border border-border bg-background text-heading hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40"

  return (
    <section aria-labelledby="related-title" className="mt-10 border-t border-border pt-8">
      <div className="flex items-center justify-between gap-4">
        <h2 id="related-title" className="text-h3 font-extrabold text-heading">
          {title}
        </h2>
        <div className={cn("flex gap-2", fits && "hidden")}>
          <button type="button" className={button} onClick={() => scroll(-1)} disabled={edges.atStart}>
            <ChevronLeft aria-hidden="true" className="size-5" />
            <span className="sr-only">{t("relatedPrev")}</span>
          </button>
          <button type="button" className={button} onClick={() => scroll(1)} disabled={edges.atEnd}>
            <ChevronRight aria-hidden="true" className="size-5" />
            <span className="sr-only">{t("relatedNext")}</span>
          </button>
        </div>
      </div>
      <ul
        ref={listRef}
        className="-mx-4 mt-5 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-1 pb-3 [scrollbar-width:none] lg:-mx-1 lg:scroll-px-1 lg:gap-6 lg:px-1 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
    </section>
  )
}
