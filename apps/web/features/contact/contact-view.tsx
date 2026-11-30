import { ArrowRight } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { PageBand } from "@/components/layout/page-band"
import { Link } from "@/i18n/navigation"
import { getCurrentUser } from "@/lib/session"
import { site } from "@/lib/site"
import { pageAlternates } from "@/lib/seo"

import { ContactForm } from "./contact-form"

/** Sekme başlığı ve açıklaması: "İletişim". */
export async function contactMetadata(): Promise<Metadata> {
  const t = await getTranslations("Contact")
  return { title: t("title"), description: t("subtitle"), alternates: await pageAlternates("/contact") }
}

/** Giriş yapmış kullanıcının adı ve e-postası (yoksa boş); form beklemeden çizilir, bu söz gelince alanları doldurur. */
async function userDefaults(): Promise<{ name: string; email: string } | undefined> {
  const user = await getCurrentUser()
  return user ? { name: user.name, email: user.email } : undefined
}

/**
 * İletişim (tasarım 06-genel-sayfalar/04, 10): mor şerit; solda "Bize yazın" formu, sağda (mobilde formun altında)
 * "Diğer kanallar" (e-posta, sosyal medya, yanıt süresi), "Acil bir durum mu?" (yaralı hayvan → veterinere /
 * belediyeye) ve SSS bağlantısı. Sayfa statik; yalnız formdaki ad / e-posta ön doldurması oturuma bağlı.
 */
export async function ContactView() {
  const t = await getTranslations("Contact")
  return (
    <div className="bg-canvas">
      <PageBand title={t("title")} subtitle={t("subtitle")} />
      <div className="mx-auto grid max-w-site grid-cols-[minmax(0,1fr)] gap-5 px-4 pt-6 pb-14 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6 lg:px-6 lg:pt-8">
        <section aria-label={t("formTitle")} className="rounded-card border border-border bg-background p-5 lg:p-7">
          {/* Yedek form + gerçek form düzeni yazılanları sildiği için tek form; oturum bilgisi söz olarak gelir. */}
          <ContactForm defaults={userDefaults()} />
        </section>

        <aside className="grid content-start gap-4">
          <section
            aria-labelledby="channels-title"
            className="grid gap-2 rounded-card border border-border bg-background p-5"
          >
            <h2 id="channels-title" className="text-lg font-extrabold text-heading">
              {t("channelsTitle")}
            </h2>
            <a href={`mailto:${site.email}`} className="font-extrabold break-all text-primary underline">
              {site.email}
            </a>
            <p className="text-body">
              {t("social")} <b className="text-heading">{site.socialHandle}</b>
            </p>
            <p className="text-sm leading-6 text-body">{t("responseTime")}</p>
          </section>

          <section aria-labelledby="urgent-title" className="grid gap-1.5 rounded-card bg-danger-soft p-5">
            <h2 id="urgent-title" className="text-lg font-extrabold text-heading">
              {t("urgentTitle")}
            </h2>
            <p className="text-sm leading-6 text-heading">
              {t.rich("urgentText", {
                link: (chunks) => (
                  <Link href="/veterinarians" className="font-extrabold text-primary underline">
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          </section>

          <Link
            href="/faq"
            className="flex min-h-tap items-center justify-between gap-3 rounded-card border border-border bg-background px-5 py-4 font-extrabold text-heading hover:border-primary"
          >
            {t("faq")}
            <ArrowRight aria-hidden="true" className="size-5 text-primary" />
          </Link>
        </aside>
      </div>
    </div>
  )
}
