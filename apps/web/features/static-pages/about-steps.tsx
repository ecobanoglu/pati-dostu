"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"

import { SpeechBubble } from "@/components/brand/speech-bubble"
import { cn } from "@/lib/utils"

/**
 * Adımlar ve sahneleri: hero videosunun kedi turundan kareler (`packages/hero-video › web:step1…4`; adreste sürüm var,
 * kare değişince artırılır) ve konuşma balonunun metni + yeri (anasayfadaki videoyla aynı).
 */
const STEPS = [
  { key: "post", bubble: "heroStepPhoto", x: 32, y: 34 },
  { key: "review", bubble: "heroStepApproved", x: 26, y: 35 },
  { key: "message", bubble: "heroStepMeet", x: 67, y: 28 },
  { key: "home", bubble: "heroStepHome", x: 29, y: 41 },
] as const

/** Tek adımın sahnesi: görsel ve üstünde konuşma balonu (balon süs; anlamı görselin alt metni taşır). */
function Scene({ index }: { index: number }) {
  const t = useTranslations()
  const step = STEPS[index]!
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- küçük, önceden üretilmiş WebP; dönüştürme gerekmez */}
      <img
        src={`/hero/about-step-${index + 1}-v1.webp`}
        alt={t(`StaticPages.about.steps.${step.key}.imageAlt`)}
        width={1120}
        height={980}
        loading="lazy"
        className="size-full object-cover"
      />
      <div aria-hidden="true">
        <SpeechBubble x={step.x} y={step.y}>
          {t(`HomePage.${step.bubble}`)}
        </SpeechBubble>
      </div>
    </>
  )
}

/**
 * "Nasıl çalışır?" adımları. Masaüstünde solda seçilebilen dört adım, sağda seçilen adımın sahnesi (kendiliğinden
 * ilerlemez; tempoyu ziyaretçi belirler). Adım metinleri her zaman görünür. Mobilde seçim yok: her kartta kendi sahnesi.
 */
export function AboutSteps() {
  const t = useTranslations("StaticPages.about")
  const [active, setActive] = useState(0)

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center">
      <ol className="grid gap-4 sm:max-lg:grid-cols-2">
        {STEPS.map(({ key }, i) => (
          <li
            key={key}
            className={cn(
              "relative overflow-hidden rounded-card border border-border bg-background transition-colors duration-200",
              active === i ? "lg:border-primary lg:bg-smoke" : "lg:hover:border-primary"
            )}
          >
            <div className="relative aspect-[8/7] bg-smoke lg:hidden">
              <Scene index={i} />
            </div>
            <div className="flex gap-4 p-5">
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-full bg-primary font-extrabold text-primary-foreground transition-colors duration-200",
                  active !== i && "lg:bg-smoke lg:text-primary"
                )}
              >
                {i + 1}
              </span>
              <div className="grid content-start gap-1">
                <h3 className="text-lg font-extrabold text-heading">
                  <span className="lg:hidden">{t(`steps.${key}.title`)}</span>
                  <button
                    type="button"
                    aria-pressed={active === i}
                    onClick={() => setActive(i)}
                    className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring max-lg:hidden"
                  >
                    {t(`steps.${key}.title`)}
                  </button>
                </h3>
                <p className="text-[15px] leading-6 text-body">{t(`steps.${key}.text`)}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="relative aspect-[8/7] overflow-hidden rounded-card bg-smoke max-lg:hidden">
        {STEPS.map(({ key }, i) => (
          <div
            key={key}
            aria-hidden={active !== i}
            className={cn(
              "absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none",
              active !== i && "opacity-0"
            )}
          >
            {/* Seçilince yeniden çizilir: balon her seferinde büyüyerek belirir. */}
            <Scene key={active === i ? "active" : "idle"} index={i} />
          </div>
        ))}
      </div>
    </div>
  )
}
