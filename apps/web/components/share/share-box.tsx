"use client"

import { Check, Link2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { type ReactNode, useId, useState } from "react"

import { cn } from "@/lib/utils"

/** Paylaşım adresleri: Facebook metin kabul etmez, başlığı ve görseli sayfanın og: etiketlerinden alır. */
const TARGETS = {
  facebook: (_text: string, url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  x: (text: string, url: string) =>
    `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
  whatsapp: (text: string, url: string) => `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
} as const

/**
 * "Paylaş" kutusu (tasarım 03-icerik/02; blog, haber ve ilan detayı): Facebook, X, WhatsApp ve bağlantıyı kopyala.
 * `children`: altta ek eylem (ilanda "Instagram'da paylaş"). Adres tarayıcıdaki sayfa adresidir (çapa hariç);
 * paylaşım bağlantıları tıklanınca kurulur ki sunucu çiziminde site adresine ihtiyaç olmasın.
 */
export function ShareBox({ text, children }: { text: string; children?: ReactNode }) {
  const t = useTranslations("Share")
  const titleId = useId()
  const [copied, setCopied] = useState(false)

  /** Sayfa adresi (çapa olmadan). */
  const pageUrl = () => window.location.href.split("#")[0]!

  /** Adresi panoya kopyalar ve kısa süre "Kopyalandı" gösterir. */
  async function copy() {
    try {
      await navigator.clipboard.writeText(pageUrl())
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // Pano izni yoksa sessizce geç.
    }
  }

  const button =
    "inline-flex min-h-tap flex-auto items-center justify-center gap-2 rounded-xl border border-border px-3 text-sm font-extrabold text-heading hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
  return (
    <section aria-labelledby={titleId} className="grid gap-3 rounded-card border border-border p-5">
      <h2 id={titleId} className="text-lg font-extrabold text-heading">
        {t("title")}
      </h2>
      <div className="flex flex-wrap gap-2">
        {(["facebook", "x", "whatsapp"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => window.open(TARGETS[key](text, pageUrl()), "_blank", "noopener,noreferrer")}
            aria-label={t(`${key}Label`)}
            className={button}
          >
            {t(key)}
          </button>
        ))}
        <button type="button" onClick={copy} className={cn(button, "basis-full")}>
          {copied ? (
            <Check aria-hidden="true" className="size-4 text-success-text" />
          ) : (
            <Link2 aria-hidden="true" className="size-4" />
          )}
          {copied ? t("copied") : t("copyLink")}
        </button>
      </div>
      {children}
      <p role="status" className="sr-only">
        {copied ? t("copied") : ""}
      </p>
    </section>
  )
}
