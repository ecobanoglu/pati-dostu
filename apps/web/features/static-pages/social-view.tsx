import { Ban, HeartHandshake, MapPinned, ShieldCheck } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { PageBand } from "@/components/layout/page-band"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { pageAlternates } from "@/lib/seo"

const PRINCIPLES = [
  { key: "noSale", icon: Ban },
  { key: "responsible", icon: HeartHandshake },
  { key: "lost", icon: MapPinned },
  { key: "safe", icon: ShieldCheck },
] as const
const HELP = ["foster", "share", "community", "organization"] as const

/** Sekme başlığı ve açıklaması: "Sosyal sorumluluk". */
export async function socialMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaticPages.social")
  return { title: t("title"), description: t("subtitle"), alternates: await pageAlternates("/social-responsibility") }
}

/**
 * Sosyal sorumluluk (tasarım yok — Hakkımızda düzeninde): gelir modeli olmadığı, ilkeler (satışa karşı, sorumlu
 * sahiplendirme, kayıplar için hızlı yardım, güvenli iletişim), "Siz de destek olabilirsiniz" ve ilan bağlantıları.
 */
export async function SocialView() {
  const t = await getTranslations("StaticPages.social")
  return (
    <>
      <PageBand title={t("title")} subtitle={t("subtitle")} />
      <div className="mx-auto grid max-w-site gap-10 px-4 pt-6 pb-14 lg:gap-12 lg:px-6 lg:pt-8">
        <section className="grid max-w-3xl gap-3">
          <h2 className="text-h3 leading-tight font-extrabold text-heading lg:text-h2">{t("introTitle")}</h2>
          <p className="text-lg leading-8 text-heading">{t("intro")}</p>
        </section>

        <section aria-labelledby="principles-title" className="grid gap-5">
          <h2 id="principles-title" className="text-h3 font-extrabold text-heading">
            {t("principlesTitle")}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {PRINCIPLES.map(({ key, icon: Icon }) => (
              <li key={key} className="flex gap-4 rounded-card border border-border bg-background p-5">
                <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-accent">
                  <Icon className="size-5 text-primary" />
                </span>
                <div className="grid gap-1">
                  <h3 className="text-lg font-extrabold text-heading">{t(`principles.${key}.title`)}</h3>
                  <p className="text-[15px] leading-6 text-body">{t(`principles.${key}.text`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="help-title" className="grid gap-5 rounded-card bg-smoke p-6 lg:p-8">
          <h2 id="help-title" className="text-h3 font-extrabold text-heading">
            {t("helpTitle")}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {HELP.map((key) => (
              <li key={key} className="flex gap-2 leading-7 text-heading">
                <span aria-hidden="true" className="mt-2.5 size-2 shrink-0 rounded-full bg-secondary" />
                {t(`help.${key}`)}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <Link href="/listings" className={buttonVariants()}>
              {t("browse")}
            </Link>
            <Link href="/post-listing" className={buttonVariants({ variant: "outline" })}>
              {t("post")}
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}
