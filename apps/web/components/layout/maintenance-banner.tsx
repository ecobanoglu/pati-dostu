import { Wrench } from "lucide-react"
import { getTranslations } from "next-intl/server"

/**
 * Planlı bakım bandı (tasarım 06-genel-sayfalar/02 "Planlı bakım varyantı"): `NEXT_PUBLIC_MAINTENANCE_WINDOW` doluysa
 * ("24 Kasım 03:00–04:00") her sayfanın en üstünde gösterilir; boşsa hiç çizilmez. Değer derleme sırasında okunur —
 * değiştirmek yeniden dağıtım gerektirir.
 */
export async function MaintenanceBanner() {
  const window = process.env.NEXT_PUBLIC_MAINTENANCE_WINDOW?.trim()
  if (!window) return null
  const t = await getTranslations("StaticPages")
  return (
    <div className="bg-warning-soft print:hidden">
      <p className="mx-auto flex max-w-site items-start gap-2 px-4 py-2.5 text-sm font-bold text-warning-text lg:px-6">
        <Wrench aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {t("maintenance", { window })}
      </p>
    </div>
  )
}
