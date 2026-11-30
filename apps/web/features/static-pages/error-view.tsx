"use client"

import { Home } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect } from "react"

import { PdMark } from "@/components/brand/logo"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/**
 * Hata sayfası (tasarım 06-genel-sayfalar/02, 08): logo, "500", "Bir şeyler ters gitti", "Tekrar dene" (sayfayı
 * yeniden çizer), "Anasayfaya dön", iletişim adresi ve hata kodu (Next'in sunucu hata özeti `digest` — sunucu
 * kayıtlarında aynı kodla bulunur; ayrıntı kullanıcıya gösterilmez). Hata tarayıcı konsoluna da yazılır.
 */
export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("StaticPages.error")
  useEffect(() => {
    console.error(error)
  }, [error])
  const code = error.digest ? `PD-${error.digest.slice(0, 7).toUpperCase()}` : null

  return (
    <div className="mx-auto grid max-w-xl justify-items-center gap-4 px-4 pt-12 pb-16 text-center lg:pt-20">
      <PdMark className="size-24 lg:size-28" />
      <p className="text-[56px] leading-none font-extrabold text-primary lg:text-[72px]">{t("code")}</p>
      <h1 className="text-h3 font-extrabold text-heading lg:text-h2">{t("title")}</h1>
      <p className="leading-7 text-body">{t("text")}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className={buttonVariants()}>
          {t("retry")}
        </button>
        <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "gap-2")}>
          <Home aria-hidden="true" className="size-4" />
          {t("home")}
        </Link>
      </div>
      <p className="text-sm text-body">
        {t.rich("contact", {
          email: site.email,
          link: (chunks) => (
            <a href={`mailto:${site.email}`} className="font-bold text-primary underline">
              {chunks}
            </a>
          ),
        })}
        {code && (
          <>
            {" · "}
            {t("codeLabel")} <code className="rounded-md bg-smoke-2 px-1.5 py-0.5 font-mono text-heading">{code}</code>
          </>
        )}
      </p>
    </div>
  )
}
