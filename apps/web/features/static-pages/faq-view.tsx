import { ArrowRight, MessageCircle } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { PageBand } from "@/components/layout/page-band"
import { JsonLd } from "@/components/seo/json-ld"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { pageAlternates } from "@/lib/seo"

import { type FaqCategory, type FaqItem, FaqList } from "./faq-list"

/** Sorular ve konuları (sıra = sayfadaki sıra); metinler `StaticPages.faq.items.{id}`. */
const ITEMS: Array<{ id: string; category: FaqCategory }> = [
  { id: "free", category: "general" },
  { id: "who", category: "general" },
  { id: "notPublished", category: "listings" },
  { id: "sale", category: "listings" },
  { id: "foster", category: "listings" },
  { id: "adopted", category: "listings" },
  { id: "lost", category: "listings" },
  { id: "phone", category: "safety" },
  { id: "report", category: "safety" },
  { id: "safeAdoption", category: "safety" },
  { id: "safeRehoming", category: "safety" },
  { id: "join", category: "organization" },
  { id: "orgListings", category: "organization" },
  { id: "verify", category: "account" },
  { id: "password", category: "account" },
  { id: "delete", category: "account" },
]

/** Sekme başlığı ve açıklaması: "Sık sorulan sorular". */
export async function faqMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaticPages.faq")
  return { title: t("title"), description: t("subtitle"), alternates: await pageAlternates("/faq") }
}

/**
 * SSS (tasarım 06-genel-sayfalar/05, 11): mor şerit, arama + konu çipleri + açılır sorular (`FaqList`) ve "Cevabını
 * bulamadın mı?" kutusu (Topluluğa sor, İletişim). Sorular ve cevaplar dil dosyasında; aynı metinler FAQPage
 * yapılandırılmış verisi olarak da verilir (arama motorları ve yapay zekâ yanıtları için soru-cevap çiftleri).
 */
export async function FaqView() {
  const t = await getTranslations("StaticPages.faq")
  const items: FaqItem[] = ITEMS.map(({ id, category }) => ({
    id,
    category,
    question: t(`items.${id}.q` as "items.free.q"),
    answer: t(`items.${id}.a` as "items.free.a"),
  }))
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          })),
        }}
      />
      <PageBand title={t("title")} subtitle={t("subtitle")} />
      <div className="mx-auto grid max-w-3xl gap-6 px-4 pt-6 pb-14 lg:px-0 lg:pt-8">
        <FaqList items={items} />
        <section className="flex flex-col gap-4 rounded-card bg-smoke p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid gap-1">
            <h2 className="text-h4 font-extrabold text-heading">{t("ctaTitle")}</h2>
            <p className="text-body">{t("ctaText")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/community/ask" className={cn(buttonVariants({ variant: "outline" }), "gap-2")}>
              <MessageCircle aria-hidden="true" className="size-4" />
              {t("askCommunity")}
            </Link>
            <Link href="/contact" className={cn(buttonVariants(), "gap-2")}>
              <ArrowRight aria-hidden="true" className="size-4" />
              {t("contact")}
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}
