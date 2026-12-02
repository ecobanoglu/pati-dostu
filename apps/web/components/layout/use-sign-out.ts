"use client"

import { useLocale, useTranslations } from "next-intl"
import { useState, useTransition } from "react"

import type { Locale } from "@/i18n/routing"
import { authClient } from "@/lib/auth-client"
import { navigateAfterSessionChange } from "@/lib/session-navigation"

/**
 * Çıkış işlemi: API'de oturumu kapatır ve anasayfayı tam yükler (üst menü, favoriler, okunmamış sayıları sıfırlanır).
 * Hata olursa çevrilmiş mesajı `error` ile döndürür.
 */
export function useSignOut() {
  const t = useTranslations("UserMenu")
  const locale = useLocale() as Locale
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  /** Çıkışı başlatır; menüden veya butondan çağrılır. */
  function signOut() {
    setError(null)
    startTransition(async () => {
      const { error: apiError } = await authClient.signOut()
      if (apiError) {
        setError(t("signOutFailed"))
        return
      }
      navigateAfterSessionChange(locale)
    })
  }

  return { signOut, pending, error }
}
