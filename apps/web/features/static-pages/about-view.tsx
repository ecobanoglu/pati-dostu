import { ArrowRight, Check, MessageCircle } from "lucide-react"
import type { Metadata } from "next"
import { getFormatter, getTranslations } from "next-intl/server"

import { PageBand } from "@/components/layout/page-band"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { getSiteStats } from "@/lib/site-stats"
import { cn } from "@/lib/utils"
import { pageAlternates } from "@/lib/seo"

const STEPS = ["post", "review", "message", "home"] as const
const VALUES = ["free", "welfare", "privacy", "together"] as const

/** Sayı bandı, üç sayının da en az bu kadar olmasıyla görünür ("0 yuvaya kavuşan dost" yazmasın — karar). */
const MIN_STAT = 10

/** Sekme başlığı ve açıklaması: "Hakkımızda". */
export async function aboutMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaticPages.about")
  return { title: t("title"), description: t("subtitle"), alternates: await pageAlternates("/about") }
}

/**
 * Hakkımızda (tasarım 06-genel-sayfalar/03, 09): mor şerit; projenin hikâyesi (kullanıcının metni) + hero videosundan bir kare; gerçek sayılar (yuvaya
 * kavuşan dost, aktif ilan, doğrulanmış kurum — saatlik önbellek; sayılar düşükken ya da API'ye ulaşılamazsa bant gizli); "Nasıl
 * çalışır?" 4 adım; "Değerlerimiz"; "Klinik veya barınak mısınız?" (Kurumsal başvuru, Bize yazın).
 */
export async function AboutView() {
  const [t, format, stats] = await Promise.all([getTranslations("StaticPages.about"), getFormatter(), getSiteStats()])
  const showStats = stats && Object.values(stats).every((value) => value >= MIN_STAT)
  return (
    <>
      <PageBand title={t("title")} subtitle={t("subtitle")} />
      <div className="mx-auto grid max-w-site gap-14 px-4 pt-6 pb-14 lg:gap-24 lg:px-6 lg:pt-8 lg:pb-20">
        <section className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10">
          <div className="grid gap-4">
            <h2 className="text-h3 leading-tight font-extrabold text-heading lg:text-h2">{t("heroTitle")}</h2>
            <p className="text-lg leading-8 text-heading">{t("heroText")}</p>
            <p className="leading-7 text-body">{t("story")}</p>
            <p className="leading-7 text-body">{t("team")}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- küçük, önceden üretilmiş WebP; dönüştürme gerekmez */}
          <img
            src="/hero/about-home-v1.webp"
            alt={t("imageAlt")}
            width={1120}
            height={980}
            className="aspect-[4/3] w-full rounded-card bg-smoke object-cover"
          />
        </section>

        {showStats && (
          <section aria-label={t("statsLabel")} className="rounded-card bg-primary px-6 py-7 text-primary-foreground">
            <dl className="grid gap-6 text-center sm:grid-cols-3">
              {[
                { value: stats.adopted, label: t("statAdopted") },
                { value: stats.activeListings, label: t("statActive") },
                { value: stats.verifiedOrganizations, label: t("statOrgs") },
              ].map((s) => (
                <div key={s.label} className="flex flex-col-reverse gap-1">
                  <dt className="text-primary-foreground/90">{s.label}</dt>
                  <dd className="text-h1 leading-none font-extrabold tabular-nums">{format.number(s.value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section aria-labelledby="how-title" className="grid gap-5">
          <h2 id="how-title" className="text-h3 font-extrabold text-heading">
            {t("howTitle")}
          </h2>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step} className="grid content-start gap-3 rounded-card border border-border bg-background p-5">
                <span
                  aria-hidden="true"
                  className="grid size-10 place-items-center rounded-full bg-primary font-extrabold text-primary-foreground"
                >
                  {i + 1}
                </span>
                <h3 className="text-lg font-extrabold text-heading">{t(`steps.${step}.title`)}</h3>
                <p className="text-[15px] leading-6 text-body">{t(`steps.${step}.text`)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="values-title" className="grid gap-5">
          <h2 id="values-title" className="text-h3 font-extrabold text-heading">
            {t("valuesTitle")}
          </h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((value) => (
              <li key={value} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground"
                >
                  <Check className="size-4" strokeWidth={3} />
                </span>
                <div className="grid content-start gap-1">
                  <h3 className="text-base font-extrabold text-heading lg:text-lg">{t(`values.${value}.title`)}</h3>
                  <p className="text-[15px] leading-6 text-body">{t(`values.${value}.text`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-4 rounded-card bg-smoke p-6 lg:flex-row lg:items-center lg:justify-between lg:p-8">
          <div className="grid gap-1">
            <h2 className="text-h4 font-extrabold text-heading lg:text-h3">{t("ctaTitle")}</h2>
            <p className="text-body">{t("ctaText")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/account/organization-application" className={cn(buttonVariants(), "gap-2")}>
              <ArrowRight aria-hidden="true" className="size-4" />
              {t("ctaApply")}
            </Link>
            <Link href="/contact" className={cn(buttonVariants({ variant: "outline" }), "gap-2")}>
              <MessageCircle aria-hidden="true" className="size-4" />
              {t("ctaContact")}
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}
