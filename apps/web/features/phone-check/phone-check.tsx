"use client"

import { CircleCheck, ShieldCheck, TriangleAlert } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState, useSyncExternalStore } from "react"

import { Turnstile } from "@/components/form/turnstile"
import { Button } from "@/components/ui/button"
import { apiFetch } from "@/lib/api-browser"
import { useErrorMessage } from "@/lib/errors"

/** Adresin # bölümü değişince haber verir. */
function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange)
  return () => window.removeEventListener("hashchange", onChange)
}

/**
 * QR kodu okutan telefonun gördüğü ekran: Turnstile kendiliğinden çalışır, geçince doğrulama onaylanır ve bilgisayardaki
 * pencere kapanıp numara orada görünür. Anahtar adresin # bölümündedir. Numara bu ekranda gösterilmez.
 */
export function PhoneCheck() {
  const t = useTranslations("GuestPhone")
  const errorMessage = useErrorMessage()
  // Sunucuda # bölümü bilinmez (null): ilk çizimde bekleme metni.
  const token = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash.slice(1),
    () => null
  )
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  /** Kontrol yanıtıyla doğrulamayı onaylar. */
  async function confirm(captcha: string) {
    const { error: err } = await apiFetch("/phone-challenges/confirm", {
      method: "POST",
      body: JSON.stringify({ token, captcha }),
    })
    if (err) setError(err.code)
    else setDone(true)
  }

  const invalid = token !== null && !/^[\w-]{32}$/.test(token)
  const expired = invalid || error === "CHALLENGE_EXPIRED"
  const Icon = done ? CircleCheck : expired || error ? TriangleAlert : ShieldCheck
  return (
    <section className="mx-auto grid max-w-md justify-items-center gap-4 px-4 py-16 text-center">
      <Icon aria-hidden="true" className={done ? "size-14 text-success" : "size-14 text-primary"} />
      <h1 className="text-h2 text-heading">{done ? t("doneTitle") : t("checkTitle")}</h1>
      <div aria-live="polite" className="grid gap-4 text-body">
        {done ? (
          <p>{t("doneText")}</p>
        ) : expired ? (
          <p>{t("expiredText")}</p>
        ) : error ? (
          <p className="font-bold text-danger">{errorMessage(error)}</p>
        ) : (
          <p>{t("checkText")}</p>
        )}
      </div>
      {!done && !expired && error && (
        <Button
          variant="outline-primary"
          onClick={() => {
            setError(null)
            setAttempt((n) => n + 1)
          }}
        >
          {t("retry")}
        </Button>
      )}
      {token && !done && !expired && !error && (
        <Turnstile key={attempt} onVerify={confirm} onError={() => setError("CAPTCHA_FAILED")} />
      )}
    </section>
  )
}
