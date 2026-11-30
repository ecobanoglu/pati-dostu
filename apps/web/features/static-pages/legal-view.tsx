import { ChevronDown, Info } from "lucide-react"
import type { Metadata } from "next"
import { getFormatter, getLocale, getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"

import { PageBand } from "@/components/layout/page-band"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { pageAlternates } from "@/lib/seo"

import { type LegalDoc, legalDocs, type LegalSlug, legalSlugs } from "./legal-content"
import { PrintButton } from "./print-button"

/** Adresteki slug geçerli bir yasal metin mi. */
function isLegalSlug(slug: string): slug is LegalSlug {
  return (legalSlugs as readonly string[]).includes(slug)
}

/** Sekme başlığı ve açıklaması: belgenin adı. Olmayan slug'da boş (sayfa 404 verir). */
export async function legalMetadata(slug: string): Promise<Metadata> {
  if (!isLegalSlug(slug)) return {}
  const doc = legalDocs[slug]
  return {
    title: doc.title,
    description: doc.subtitle,
    alternates: await pageAlternates({ pathname: "/legal/[slug]", params: { slug } }),
  }
}

/** İçindekiler bağlantıları (masaüstünde sol sütun, mobilde açılır kutu). */
function Toc({ doc }: { doc: LegalDoc }) {
  return (
    <ol className="grid border-l-2 border-border">
      {doc.sections.map((s) => (
        <li key={s.id}>
          <a
            href={`#${s.id}`}
            className="-ml-0.5 block border-l-2 border-transparent py-1.5 pl-3.5 text-sm font-bold text-heading hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
          >
            {s.title}
          </a>
        </li>
      ))}
    </ol>
  )
}

/**
 * Yasal metin şablonu (tasarım 06-genel-sayfalar/06, 12): mor şerit (Anasayfa / Yasal / belge), belge sekmeleri (KVKK,
 * Gizlilik, Çerez, Kullanım Şartları, Kurumsal Üyelik Şartları), son güncelleme · sürüm, "PDF olarak indir"
 * (yazdırma penceresi); masaüstünde solda içindekiler, sağda bölümler; mobilde içindekiler açılır kutuda. Taslak
 * uyarısı gösterilir; İngilizce sitede "yalnızca Türkçe" notu (metinler henüz Türkçe — karar). Adres okuduğu için
 * <Suspense> içinde.
 */
export async function LegalView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!isLegalSlug(slug)) notFound()
  const doc = legalDocs[slug]
  const [t, format, locale] = await Promise.all([getTranslations("StaticPages.legal"), getFormatter(), getLocale()])
  const updated = doc.updatedAt
    ? t("updated", { date: format.dateTime(new Date(`${doc.updatedAt}T12:00:00+03:00`), { dateStyle: "long" }) })
    : t("draft")

  return (
    <>
      <PageBand
        title={doc.title}
        subtitle={doc.subtitle}
        crumbs={[{ label: t("breadcrumb"), href: { pathname: "/legal/[slug]", params: { slug: "kvkk" } } }]}
      />
      <div className="mx-auto grid max-w-site gap-6 px-4 pt-6 pb-14 lg:px-6 lg:pt-8">
        <nav aria-label={t("tabsLabel")} className="print:hidden">
          <ul className="flex flex-wrap gap-2">
            {legalSlugs.map((s) => {
              const active = s === slug
              return (
                <li key={s}>
                  <Link
                    href={{ pathname: "/legal/[slug]", params: { slug: s } }}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-extrabold",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-heading hover:border-primary"
                    )}
                  >
                    {legalDocs[s].title}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="flex flex-wrap items-center gap-3 text-sm text-body">
          <span>
            {updated} · {t("version", { version: doc.version })}
          </span>
          <PrintButton label={t("print")} hint={t("printHint")} />
        </div>

        <p className="flex items-start gap-2 rounded-xl bg-warning-soft px-4 py-3 text-sm font-bold text-warning-text">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {t("draftNote")}
        </p>
        {locale !== "tr" && (
          <p lang={locale} className="rounded-xl bg-smoke-2 px-4 py-3 text-sm font-bold text-heading">
            {t("turkishOnly")}
          </p>
        )}

        <details className="group rounded-card border border-border lg:hidden print:hidden">
          <summary className="flex min-h-tap cursor-pointer list-none items-center justify-between px-4 font-extrabold text-heading [&::-webkit-details-marker]:hidden">
            {t("toc")}
            <ChevronDown aria-hidden="true" className="size-5 transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-4 pb-4">
            <Toc doc={doc} />
          </div>
        </details>

        <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12">
          <nav aria-label={t("toc")} className="max-lg:hidden print:hidden">
            <div className="sticky top-24">
              <Toc doc={doc} />
            </div>
          </nav>
          {/* Belge Türkçe: İngilizce sitede ekran okuyucu doğru dilde okusun diye lang="tr". */}
          <article lang="tr" className="grid max-w-3xl content-start gap-8">
            {doc.sections.map((section) => (
              <section key={section.id} id={section.id} className="grid scroll-mt-24 gap-3">
                <h2 className="text-h4 font-extrabold text-heading lg:text-h3">{section.title}</h2>
                {section.blocks.map((block, i) =>
                  typeof block === "string" ? (
                    <p key={i} className="leading-7 text-heading">
                      {block}
                    </p>
                  ) : (
                    <ul key={i} className="grid list-disc gap-1.5 pl-6 leading-7 text-heading marker:text-primary">
                      {block.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )
                )}
              </section>
            ))}
          </article>
        </div>
      </div>
    </>
  )
}
