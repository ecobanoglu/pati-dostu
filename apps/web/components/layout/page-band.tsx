import { getTranslations } from "next-intl/server"
import type { ComponentProps } from "react"

import { Link } from "@/i18n/navigation"

type Href = ComponentProps<typeof Link>["href"]

/**
 * Sayfa başı mor şeridi (tasarım 03-icerik, 06-genel-sayfalar): masaüstünde "Anasayfa / … / Sayfa" yol izi, h1 başlık
 * ve alt başlık; mobilde yalnız başlık (yol izi ve alt başlık gizli — tasarım). `crumbs`: Anasayfa ile sayfa arasındaki
 * ara halkalar (ör. yasal metinlerde "Yasal").
 */
export async function PageBand({
  title,
  subtitle,
  crumbs = [],
}: {
  title: string
  subtitle?: string
  crumbs?: Array<{ label: string; href: Href }>
}) {
  const t = await getTranslations("Common")
  return (
    <div className="bg-smoke">
      <div className="mx-auto max-w-site px-4 py-5 lg:px-6 lg:py-8">
        <nav aria-label={t("breadcrumb")} className="text-sm max-lg:hidden">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="font-bold text-primary">
                {t("home")}
              </Link>
            </li>
            {crumbs.map((c) => (
              <li key={c.label} className="flex items-center gap-2">
                <span aria-hidden="true">/</span>
                <Link href={c.href} className="font-bold text-primary">
                  {c.label}
                </Link>
              </li>
            ))}
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-heading">
              {title}
            </li>
          </ol>
        </nav>
        <h1 className="text-h2 font-extrabold text-heading lg:mt-2 lg:text-h1">{title}</h1>
        {subtitle && <p className="mt-1 text-body max-lg:hidden">{subtitle}</p>}
      </div>
    </div>
  )
}
