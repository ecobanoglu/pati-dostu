import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { PhoneCheck } from "@/features/phone-check/phone-check"

/** Sekme başlığı; arama motorları bu sayfayı dizinlemez. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("GuestPhone")
  return { title: t("checkTitle"), robots: { index: false } }
}

/** QR kodu okutan telefonun açtığı doğrulama sayfası — /numara-dogrula#{anahtar} (statik; anahtar tarayıcıda okunur). */
export default function PhoneCheckPage() {
  return <PhoneCheck />
}
