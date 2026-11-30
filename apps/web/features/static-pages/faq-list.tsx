"use client"

import { ChevronDown, Search } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useId, useState } from "react"

import { Input } from "@/components/form/input"
import { cn } from "@/lib/utils"

export const faqCategories = ["general", "listings", "safety", "organization", "account"] as const
export type FaqCategory = (typeof faqCategories)[number]
export type FaqItem = { id: string; category: FaqCategory; question: string; answer: string }

/**
 * SSS listesi (tasarım 06-genel-sayfalar/05, 11): arama (soru ve cevapta, aktif dilin küçük harf kuralıyla), konu
 * çipleri (Tümü / Genel / İlanlar / Güvenlik / Kurumsal / Hesap; `aria-pressed`) ve açılır-kapanır sorular (yerel
 * `<details>` — klavye ve ekran okuyucuyla çalışır; ilk soru açık). Sonuç sayısı ekran okuyucuya duyurulur.
 */
export function FaqList({ items }: { items: FaqItem[] }) {
  const t = useTranslations("StaticPages.faq")
  const locale = useLocale()
  const searchId = useId()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<FaqCategory | null>(null)

  const needle = query.trim().toLocaleLowerCase(locale)
  const visible = items.filter(
    (item) =>
      (!category || item.category === category) &&
      (!needle || `${item.question} ${item.answer}`.toLocaleLowerCase(locale).includes(needle))
  )

  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <label htmlFor={searchId} className="text-sm font-extrabold text-heading">
          {t("searchLabel")}
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-body"
          />
          <Input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="pl-10"
            maxLength={100}
          />
        </div>
      </div>

      <div role="group" aria-label={t("categoriesLabel")} className="flex flex-wrap gap-2">
        {[null, ...faqCategories].map((c) => {
          const active = category === c
          return (
            <button
              key={c ?? "all"}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(c)}
              className={cn(
                "min-h-10 rounded-full border px-4 text-sm font-extrabold transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-heading hover:border-primary"
              )}
            >
              {c ? t(`categories.${c}`) : t("all")}
            </button>
          )
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        {t("results", { count: visible.length })}
      </p>

      {visible.length === 0 ? (
        <p className="rounded-card border border-dashed border-border px-6 py-10 text-center font-bold text-heading">
          {t("empty")}
        </p>
      ) : (
        <ul className="grid gap-3">
          {visible.map((item, i) => (
            <li key={item.id}>
              <details
                open={i === 0 && !needle && !category ? true : undefined}
                className="group rounded-card border border-border bg-background open:border-primary/40"
              >
                <summary
                  className={cn(
                    "flex min-h-tap cursor-pointer list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden",
                    "rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  )}
                >
                  <span className="shrink-0 rounded-full bg-accent px-2.5 py-0.5 text-xs font-extrabold text-primary">
                    {t(`categories.${item.category}`)}
                  </span>
                  <span className="flex-1 font-extrabold text-heading lg:text-lg">{item.question}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-5 shrink-0 text-heading transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  />
                </summary>
                <p className="px-5 pb-5 leading-7 text-heading">{item.answer}</p>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
