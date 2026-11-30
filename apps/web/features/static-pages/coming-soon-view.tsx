import { Building2, Stethoscope } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { PageBand } from "@/components/layout/page-band"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"

type Kind = "veterinarians" | "shelters"

/** Sekme başlığı ve açıklaması: "Veterinerler" / "Barınaklar". */
export async function comingSoonMetadata(kind: Kind): Promise<Metadata> {
  const t = await getTranslations("StaticPages.comingSoon")
  return { title: t(`${kind}.title`), description: t(`${kind}.subtitle`), robots: { index: false } }
}

/**
 * Veteriner ve barınak dizini (v1.1) yerine "Çok yakında" sayfası (karar, 6. aşama 1a): ne geleceğini anlatır,
 * kurumlara başvuru bağlantısı (?tur=klinik|barinak) ve bu sırada ilanlar / topluluk bağlantıları verir. Dizin
 * yapılana kadar arama motorlarına kapalı.
 */
export async function ComingSoonView({ kind }: { kind: Kind }) {
  const t = await getTranslations("StaticPages.comingSoon")
  const Icon = kind === "veterinarians" ? Stethoscope : Building2
  return (
    <>
      <PageBand title={t(`${kind}.title`)} subtitle={t(`${kind}.subtitle`)} />
      <div className="mx-auto max-w-site px-4 pt-8 pb-16 lg:px-6 lg:pt-12">
        <section className="mx-auto grid max-w-2xl justify-items-center gap-4 rounded-card border border-border bg-background px-6 py-10 text-center lg:py-14">
          <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-accent">
            <Icon className="size-8 text-primary" />
          </span>
          <span className="rounded-full bg-secondary px-3 py-1 text-sm font-extrabold text-secondary-foreground">
            {t("badge")}
          </span>
          <h2 className="text-h3 font-extrabold text-heading">{t(`${kind}.heading`)}</h2>
          <p className="max-w-prose leading-7 text-body">{t(`${kind}.text`)}</p>
          <Link
            href={{
              pathname: "/account/organization-application",
              query: { tur: kind === "veterinarians" ? "klinik" : "barinak" },
            }}
            className={buttonVariants()}
          >
            {t(`${kind}.cta`)}
          </Link>
          <p className="pt-2 text-sm text-body">{t("meanwhile")}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/listings" className={buttonVariants({ variant: "outline" })}>
              {t("browse")}
            </Link>
            <Link href="/community" className={buttonVariants({ variant: "outline" })}>
              {t("community")}
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}
