import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { AuthShell } from "@/features/auth/auth-shell"
import { SignUpForm } from "@/features/auth/sign-up-form"
import { Link } from "@/i18n/navigation"
import { getCities } from "@/lib/dictionary"

/** Sekme başlığı; arama motorları kayıt sayfasını dizinlemez. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("SignUp")
  return { title: t("metaTitle"), robots: { index: false } }
}

/**
 * Şehir seçenekleri (yalnız kimlik + ad). Form bunu beklemeden çizilir ve söz gelince seçenekleri doldurur: yedek form
 * + gerçek form düzeninde, liste istek anında gelirse (önbellek boşken) kullanıcının o arada yazdıkları silinirdi.
 */
async function cityOptions() {
  const cities = await getCities()
  return cities.map(({ id, name }) => ({ id, name }))
}

/** Kayıt sayfası (tasarım: 10-kayit-ol, 27-mobil-kayit-ol). */
export default async function SignUpPage() {
  const t = await getTranslations("SignUp")
  return (
    <AuthShell
      panelTitle={t("panelTitle")}
      points={[t("point1"), t("point2"), t("point3")]}
      title={t("title")}
      intro={
        <>
          {t("haveAccount")}{" "}
          <Link href="/sign-in" className="font-bold text-primary underline underline-offset-2">
            {t("signInLink")}
          </Link>
        </>
      }
    >
      <SignUpForm cities={cityOptions()} />
    </AuthShell>
  )
}
